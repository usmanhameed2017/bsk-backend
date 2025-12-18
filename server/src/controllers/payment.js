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
            { $project:{ transactionId:0, metadata:0, date:0, updatedAt:0, __v:0, user:0 } }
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
        const { uid, subscriptionId } = request.params;
        if(!uid) throw new ApiError(400, "Firebase ID is required");
        if(!subscriptionId) throw new ApiError(400, "Subscription ID is required");
        if(!isValidObjectId(subscriptionId)) throw new ApiError(400, "Subscription ID is not a valid MongoDB ID");
        const deviceType = request.get("x-app-type");
        if(!deviceType) throw new ApiError(400, "Device type is missing");
        if(deviceType.toLowerCase() !== "web" && deviceType.toLowerCase() !== "mobile") throw new ApiError(400, "Unrecognized device type");

        // Validate user and subscription data through server
        const [user, subscription] = await Promise.all([
            User.findOne({ uid:uid }).select("_id").lean(),
            Subscription.findById(subscriptionId).lean()
        ]);
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");
        if(!subscription) throw new ApiError(404, `Subscription not found! Invalid subscription ID`);

        // Extract subscription info
        const { name, description, monthCount, price } = subscription;

        // Stripe instance
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

        // Create session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "payment",
            line_items: [{
                price_data: {
                    currency: "usd",
                    unit_amount: price * 100,
                    product_data: { 
                        name: `${name} Plan`,
                        description: description,
                        images: ["https://ik.imagekit.io/usman2017/bskTvLogo.png"],
                        metadata:{
                            brand: "BSK-TV",
                            category: "Streaming Subscription"
                        }
                    },
                },
                quantity: 1,
            }],
            metadata: { userId:String(user._id), plan:name, description, monthCount, amount:price, deviceType },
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
        const existing = await Payment.findOne({ transactionId: session.id });
        if(existing) return response.status(200).json(new ApiResponse(200, null, "Payment already processed"));

        // Check payment status
        if(session.payment_status === "paid") 
        {
            // Get metadata
            const { userId, plan, description, monthCount, amount, deviceType } = session.metadata;
            if(!isValidObjectId(userId)) throw new ApiError(400, "Invalid Mongodb ID inside metadata");

            // Get subscription dates
            const { startDate, endDate } = getSubscriptionDates(monthCount);

            // Payment payload
            const paymentPayload = { 
                user:userId, 
                gateway:"Stripe", 
                transactionId:session.id, 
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
                transactionId:session.id, 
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
                User.findByIdAndUpdate(userId, { subscription:subscriptionPayload }, { new:true }),
            ]);

            // Validate payment and user
            if(!payment) throw new ApiError(400, "Failed to add payment in DB")
            if(!user) throw new ApiError(400, "Failed to save subscription in DB");

            // Delete old cache
            await deleteCacheByPattern(`payments*`);
            await deleteCacheByPattern(`users*`);
            await deleteCacheByPattern(`user:${userId}*`);
            await deleteCacheByPattern(`user:${user.uid}*`);

            // Response for mobile
            if(deviceType.toLowerCase() === "mobile")
            {
                return response.status(200)
                .json(new ApiResponse(200, null, `Payment verified & your ${plan} subscription has been activated successfully`));
            }
            
            // Response for desktop/web
            return response.status(303).redirect(`${process.env.WEB_ORIGIN}/signup/create-profile`);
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
        const { uid, subscriptionId } = request.params;
        if(!uid) throw new ApiError(400, "Firebase ID is required");
        if(!subscriptionId) throw new ApiError(400, "Subscription ID is required");
        if(!isValidObjectId(subscriptionId)) throw new ApiError(400, "Subscription ID is not a valid MongoDB ID");
        const deviceType = request.get("x-app-type");
        if(!deviceType) throw new ApiError(400, "Device type is missing"); 
        if(deviceType.toLowerCase() !== "web" && deviceType.toLowerCase() !== "mobile") throw new ApiError(400, "Unrecognized device type");       

        // Validate user and subscription data through server
        const [user, subscription] = await Promise.all([
            User.findOne({ uid:uid }).select("_id").lean(),
            Subscription.findById(subscriptionId).lean()
        ]);
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");
        if(!subscription) throw new ApiError(404, `Subscription not found! Invalid subscription ID`);

        // Extract subscription info
        const { name, description, monthCount, price } = subscription;   

        // Create order request
        const orderRequest = new paypal.orders.OrdersCreateRequest();
        orderRequest.requestBody({
            intent: "CAPTURE",
            purchase_units: [{
                amount: {
                    currency_code: "USD",
                    value: Number(price).toFixed(2),
                },
                description: `${name} Plan`,
                custom_id: user._id.toString(),
            }],
            application_context: {
                brand_name: "BSK-TV",
                return_url: `${process.env.BACKEND_URL}/api/v1/payment/paypal/capture-order?userId=${user._id}&plan=${name}&description=${encodeURIComponent(description)}&monthCount=${monthCount}&amount=${price}&deviceType=${encodeURIComponent(deviceType)}`,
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
        const { token, userId, plan, description, monthCount, amount, deviceType } = request.query;
        if(!token || !userId || !plan) throw new ApiError(400, "Missing required fields");
        if(!isValidObjectId(userId)) throw new ApiError(400, "Invalid Mongodb ID inside query paramter");

        // Create capture request
        const captureRequest = new paypal.orders.OrdersCaptureRequest(token);
        captureRequest.requestBody({});

        // Execute capture request
        const capture = await paypalClient.execute(captureRequest);

        // Prevent dual payment
        const existing = await Payment.findOne({ transactionId: token });
        if(existing) return response.status(200).json(new ApiResponse(200, null, "Payment already processed"));        

        if(capture.result.status === "COMPLETED") 
        {
            // Get subscription dates
            const { startDate, endDate } = getSubscriptionDates(monthCount);

            // Payment payload
            const paymentPayload = { 
                user:userId, 
                gateway:"PayPal", 
                transactionId:token, 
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
                transactionId:token, 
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
                User.findByIdAndUpdate(userId, { subscription:subscriptionPayload }, { new:true }),
            ]);

            // Validate payment and user
            if(!payment) throw new ApiError(400, "Failed to add payment in DB")
            if(!user) throw new ApiError(400, "Failed to save subscription in DB");

            // Delete old cache
            await deleteCacheByPattern(`payments*`);
            await deleteCacheByPattern(`users*`);
            await deleteCacheByPattern(`user:${userId}*`);
            await deleteCacheByPattern(`user:${user.uid}*`);         

            // Response for mobile
            if(deviceType.toLowerCase() === "mobile")
            {
                return response.status(200)
                .json(new ApiResponse(200, null, `Payment verified & your ${plan} subscription has been activated successfully`));
            }

            // Response for desktop/web
            return response.status(303).redirect(`${process.env.WEB_ORIGIN}/signup/create-profile`);            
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