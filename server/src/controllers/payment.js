const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const User = require("../models/user");
const Stripe = require("stripe");
const paypal = require('@paypal/checkout-server-sdk');
const { getSubscriptionDates } = require("../utils/getSubscriptionDates");
const { isProduction, emptyArray } = require("../constants");
const Subscription = require("../models/subscription");
const Payment = require("../models/payment");
const { isValidObjectId } = require("mongoose");
const { deviceDetector } = require("../utils/deviceDetector");
const { getCache, setCache, deleteCacheByPattern } = require("../redis/cache");

// Fetch all payments
const fetchAllPayments = async (request, response) => {
        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { plan:{ $regex:search, $options:"i" } } : {};

        // Build cache key
        const cacheKey = `payments:page=${page}:limit=${limit}:search=${search || "none"}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving payments from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Payments have been fetched"));
        }                 

        // Aggregation
        const aggregation = Payment.aggregate([
            { $match:searchFilter },
            {
                $lookup:{
                    from:"users",
                    localField:"user",
                    foreignField:"_id",
                    as:"user",
                    pipeline:[
                        { $project:{ email:1, contact:1 } }
                    ]
                }
            },
            { $unwind:"$user" },
            {
                $addFields:{
                    userEmail:"$user.email",
                    userPhone:"$user.contact"
                }
            },
            { $sort:{ createdAt:-1 } },
            { $project:{ subscriptionId:0, metadata:0, date:0, updatedAt:0, __v:0, user:0 } }
        ]);

        // Execute query
        const payments = await Payment.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(!payments.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No payments found"));

        // Set cache
        await setCache(cacheKey, payments);

        // Response
        return response.status(200).json(new ApiResponse(200, payments, "Payments have been fetched"));
};

// Create stripe checkout session
const createStripeCheckoutSession = async (request, response) => {
    try 
    {
        // Get data from frontend
        const { uid, plan, description = "-", monthCount, amount } = request.body;

        // Sanitize data
        if(!uid) throw new ApiError(404, "Firebase ID is required");
        if(!plan) throw new ApiError(404, "Payment plan is required");
        if(!monthCount || monthCount <= 0) throw new ApiError(404, "Month count duration is required");
        if(!amount || amount <= 0) throw new ApiError(404, "Amount is required");

        // Validate user and subscription data through server
        const [user, subscription] = await Promise.all([
            User.findOne({ uid:uid }).select("_id").lean(),
            Subscription.findOne({ name:plan }).select("-_id name monthCount price").lean()
        ]);
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");
        if(!subscription) throw new ApiError(400, `Invalid subscription plan name. No subscription plan exists such as ${plan}`);
        if(Number(monthCount) !== Number(subscription.monthCount)) throw new ApiError(400, "Month count mismatch");
        if(Number(amount) !== Number(subscription.price)) throw new ApiError(400, "Amount mismatch");

        // Detect device type
        const { deviceType } = deviceDetector(request);

        // Stripe instance
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

        // Create session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "payment",
            line_items: [{
                price_data: {
                    currency: "usd",
                    unit_amount: amount * 100,
                    product_data: { 
                        name: `${plan} Plan`,
                        description: "BSK-TV Streaming Platform – Enjoy ad-free HD entertainment.",
                        images: ["https://ik.imagekit.io/usman2017/bskTvLogo.png?updatedAt=1762003295376"],
                        metadata:{
                            brand: "BSK-TV",
                            category: "Streaming Subscription"
                        }
                    },
                },
                quantity: 1,
            }],
            metadata: { _id:String(user._id), plan, description, monthCount, amount:amount, deviceType:deviceType },
            success_url: `${process.env.BACKEND_URL}/api/v1/payment/stripe/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.BACKEND_URL}/api/v1/payment/stripe/cancel`
        });

        // Validate
        if(!session) throw new ApiError(400, "Stripe session creation failed");

        // Response
        return response.status(200).json(new ApiResponse(200, session.url, "Checkout url generated"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// Verify Payment Success
const verifyStripePayment = async (request, response) => {
    try 
    {
        // Validate session ID
        const { session_id } = request.query;
        if(!session_id) throw new ApiError(400, "Session ID is missing");

        // Stripe instance
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

        // Get checkout session details
        const session = await stripe.checkout.sessions.retrieve(session_id);

        // Validate session
        if(!session || !session.id) throw new ApiError(404, "Session not found");

        // Prevent dual payment
        const existing = await Payment.findOne({ subscriptionId: session.id });
        if(existing) return response.status(200).json(new ApiResponse(200, null, "Payment already processed"));

        // Check payment status
        if(session.payment_status === "paid") 
        {
            // Get metadata
            const { _id, plan, description, monthCount, amount, deviceType } = session.metadata;
            if(!isValidObjectId(_id)) throw new ApiError(400, "Invalid Mongodb ID inside metadata");

            // Get subscription dates
            const { startDate, endDate } = getSubscriptionDates(monthCount);

            // Payment payload
            const paymentPayload = { 
                user:_id, 
                gateway:"Stripe", 
                subscriptionId:session.id, 
                plan, 
                description, 
                amount:Number(amount), 
                currency:"USD", 
                metadata:session.metadata,
                subscriptionType:"global"
            };

            // Subscription payload
            const subscriptionPayload = { 
                gateway:"Stripe", 
                subscriptionId:session.id, 
                plan, 
                description, 
                amount:Number(amount), 
                startDate, 
                endDate, 
                isActive:true, 
                status:"active",
                type:"global"
            };
            
            // Save parallel
            const [payment, user] = await Promise.all([
                Payment.create(paymentPayload),
                User.findByIdAndUpdate(_id, { subscription:subscriptionPayload }, { new:true }),
            ]);

            // Validate payment and user
            if(!payment) throw new ApiError(400, "Failed to add payment in DB")
            if(!user) throw new ApiError(400, "Failed to save subscription in DB");

            // Delete old cache
            await deleteCacheByPattern(`payments*`);

            // Response for mobile
            // if(deviceType === "mobile") return response.status(200).json(new ApiResponse(200, null, "Payment verified & subscription activated"));

            // Response
            return response.status(200).json(new ApiResponse(200, null, "Payment verified & subscription activated"));

            // Response for desktop/web
            // return response.status(303).redirect(process.env.WEB_ORIGIN);
        } 
        else 
        {
            throw new ApiError(400, "Payment not completed");
        }
    } 
    catch(error) 
    {
        throw error;
    }
};

// Stripe cancel payment
const cancelStripePayment = async (request, response) => {
    throw new ApiError(400, "Stripe payment failed");
};

// PayPal environment setup
const environment = isProduction
? new paypal.core.LiveEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET)
: new paypal.core.SandboxEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET);

// PayPal client
const paypalClient = new paypal.core.PayPalHttpClient(environment);

// Create PayPal Order
const createPayPalOrder = async (request, response) => {
    try 
    {
        // Get data from frontend
        const { uid, plan, description = "-", monthCount, amount } = request.body;

        // Sanitize data
        if(!uid) throw new ApiError(404, "Firebase ID is required");
        if(!plan) throw new ApiError(404, "Payment plan is required");
        if(!monthCount || monthCount <= 0) throw new ApiError(404, "Month count duration is required");
        if(!amount || amount <= 0) throw new ApiError(404, "Amount is required");

        // Validate user and subscription data through server
        const [user, subscription] = await Promise.all([
            User.findOne({ uid:uid }).select("_id").lean(),
            Subscription.findOne({ name:plan }).select("-_id name monthCount price").lean()
        ]);
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");
        if(!subscription) throw new ApiError(400, `Invalid subscription plan name. No subscription plan exists such as ${plan}`);
        if(Number(monthCount) !== Number(subscription.monthCount)) throw new ApiError(400, "Month count mismatch");
        if(Number(amount) !== Number(subscription.price)) throw new ApiError(400, "Amount mismatch");

        // Detect device type
        const { deviceType } = deviceDetector(request);        

        // Create order request
        const orderRequest = new paypal.orders.OrdersCreateRequest();
        orderRequest.requestBody({
            intent: "CAPTURE",
            purchase_units: [{
                amount: {
                    currency_code: "USD",
                    value: Number(amount).toFixed(2),
                },
                description: `${plan} Plan`,
                custom_id: user._id.toString(),
            }],
            application_context: {
                brand_name: "BSK-TV",
                return_url: `${process.env.BACKEND_URL}/api/v1/payment/paypal/capture-order?_id=${user._id}&plan=${plan}&description=${description}&monthCount=${monthCount}&amount=${amount}&deviceType=${deviceType}`,
                cancel_url: `${process.env.BACKEND_URL}/api/v1/payment/paypal/cancel`,
            },
        });

        // Execute order request
        const order = await paypalClient.execute(orderRequest);

        // Get approval link
        const approvalLink = order?.result?.links?.find(link => link?.rel === "approve")?.href;

        // Response
        return response.status(200).json(new ApiResponse(200, { approvalLink, orderId:order.result.id }, "PayPal order created"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Capture PayPal Order
const capturePayPalOrder = async (request, response) => {
    try 
    {
        // Get token from query string
        const { token, _id, plan, description, monthCount, amount, deviceType } = request.query;
        if(!token || !_id || !plan) throw new ApiError(400, "Missing required fields");
        if(!isValidObjectId(_id)) throw new ApiError(400, "Invalid Mongodb ID inside query paramter");

        // Create capture request
        const captureRequest = new paypal.orders.OrdersCaptureRequest(token);
        captureRequest.requestBody({});

        // Execute capture request
        const capture = await paypalClient.execute(captureRequest);

        // Prevent dual payment
        const existing = await Payment.findOne({ subscriptionId: token });
        if(existing) return response.status(200).json(new ApiResponse(200, null, "Payment already processed"));        

        if(capture.result.status === "COMPLETED") 
        {
            // Get subscription dates
            const { startDate, endDate } = getSubscriptionDates(monthCount);

            // Payment payload
            const paymentPayload = { 
                user:_id, 
                gateway:"PayPal", 
                subscriptionId:token, 
                plan, 
                description, 
                amount:Number(amount), 
                currency:"USD", 
                metadata:{},
                subscriptionType:"global"
            };

            // Subscription paylaod
            const subscriptionPayload = { 
                gateway:"PayPal", 
                subscriptionId:token, 
                plan, 
                description, 
                amount:Number(amount), 
                startDate, 
                endDate, 
                isActive:true, 
                status:"active",
                type:"global"
            };
            
            // Save parallel
            const [payment, user] = await Promise.all([
                Payment.create(paymentPayload),
                User.findByIdAndUpdate(_id, { subscription:subscriptionPayload }, { new:true }),
            ]);

            // Validate payment and user
            if(!payment) throw new ApiError(400, "Failed to add payment in DB")
            if(!user) throw new ApiError(400, "Failed to save subscription in DB");

            // Delete old cache
            await deleteCacheByPattern(`payments*`);            

            // Response for mobile
            // if(deviceType === "mobile") return response.status(200).json(new ApiResponse(200, null, "Payment captured & subscription activated"));

            // Response
            return response.status(200).json(new ApiResponse(200, null, "Payment captured & subscription activated"));

            // Response for desktop/web
            // return response.status(303).redirect(process.env.WEB_ORIGIN);            
        } 
        else 
        {
            throw new ApiError(400, "Payment not completed");
        }
    } 
    catch (error) 
    {
        throw error;
    }
};

// PayPal cancel payment
const cancelPayPalPayment = async (request, response) => {
    throw new ApiError(400, "PayPal payment failed");
};

module.exports = { fetchAllPayments, createStripeCheckoutSession, verifyStripePayment, cancelStripePayment, 
createPayPalOrder, capturePayPalOrder, cancelPayPalPayment };