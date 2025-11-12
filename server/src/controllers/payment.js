const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const User = require("../models/user");
const Stripe = require("stripe");
const paypal = require('@paypal/checkout-server-sdk');
const { getSubscriptionDates } = require("../utils/getSubscriptionDates");
const { isProduction } = require("../constants");
const Subscription = require("../models/subscription");

// Create stripe checkout session
const createStripeCheckoutSession = async (request, response) => {
    try 
    {
        // Get data from frontend
        const { uid, plan, monthCount, amount } = request.body;

        // Sanitize data
        if(!uid) throw new ApiError(404, "Firebase ID is required");
        if(!plan) throw new ApiError(404, "Payment plan is required");
        if(!monthCount || monthCount <= 0) throw new ApiError(404, "Month count duration is required");
        if(!amount || amount <= 0) throw new ApiError(404, "Amount is required");

        // Validate user and subscription name
        const [user, subscriptions] = await Promise.all([
            User.findOne({ uid:uid }).select("_id").lean(),
            Subscription.find({}).select("-_id name").lean()
        ]);
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");
        const isValidSubscriptionName = subscriptions.some(sub => sub?.name === plan);
        if(!isValidSubscriptionName) throw new ApiError(400, `Invalid subscription plan name. No subscription plan exists such as ${plan}`);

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
            metadata: { uid, plan, monthCount },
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
        if(!session) throw new ApiError(404, "Session not found");

        // Check payment status
        if(session.payment_status === "paid") 
        {
            // Get metadata
            const { uid, plan, monthCount } = session.metadata;

            // Get subscription dates
            const { startDate, endDate } = getSubscriptionDates(monthCount);

            // Prepare payload
            const payload = { gateway:"stripe", subscriptionId:session.id, plan, startDate, endDate, isActive:true, status:"active" };
            
            // Create subscription
            const user = await User.findOneAndUpdate({ uid:uid }, { subscription:payload }, { new:true });
            if(!user) throw new ApiError(400, "Failed to create subscription in DB");
            return response.status(200).json(new ApiResponse(200, null, "Payment verified & subscription activated"));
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
        const { uid, plan, monthCount, amount } = request.body;

        // Sanitize data
        if(!uid) throw new ApiError(404, "Firebase ID is required");
        if(!plan) throw new ApiError(404, "Payment plan is required");
        if(!monthCount || monthCount <= 0) throw new ApiError(404, "Month count duration is required");
        if(!amount || amount <= 0) throw new ApiError(404, "Amount is required");

        // Validate user and subscription name
        const [user, subscriptions] = await Promise.all([
            User.findOne({ uid:uid }).select("_id").lean(),
            Subscription.find({}).select("-_id name").lean()
        ]);
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");
        const isValidSubscriptionName = subscriptions.some(sub => sub?.name === plan);
        if(!isValidSubscriptionName) throw new ApiError(400, `Invalid subscription plan name. No subscription plan exists such as ${plan}`);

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
                return_url: `${process.env.BACKEND_URL}/api/v1/payment/paypal/capture-order?uid=${uid}&plan=${plan}&monthCount=${monthCount}`,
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
        const { token, uid, plan, monthCount } = request.query;
        if(!token || !uid || !plan) throw new ApiError(400, "Missing required fields");

        // Create capture request
        const captureRequest = new paypal.orders.OrdersCaptureRequest(token);
        captureRequest.requestBody({});

        // Execute capture request
        const capture = await paypalClient.execute(captureRequest);

        if(capture.result.status === "COMPLETED") 
        {
            const { startDate, endDate } = getSubscriptionDates(monthCount);
            const payload = { gateway:"paypal", subscriptionId:token, plan, startDate, endDate, isActive:true, status:"active" };
            await User.findOneAndUpdate({ uid }, { subscription: payload }, { new: true });
            return response.status(200).json(new ApiResponse(200, null, "Payment captured & subscription activated"));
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

module.exports = { createStripeCheckoutSession, verifyStripePayment, cancelStripePayment, createPayPalOrder, capturePayPalOrder, cancelPayPalPayment };