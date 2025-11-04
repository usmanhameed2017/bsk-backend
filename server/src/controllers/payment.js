const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const User = require("../models/user");
const Stripe = require("stripe");
const paypal = require("@paypal/paypal-server-sdk");
const { getSubscriptionDates } = require("../utils/getSubscriptionDates");
const { isProduction } = require("../constants");

// Create stripe checkout session
const createStripeCheckoutSession = async (request, response) => {
    try 
    {
        // Get data from frontend
        const { uid, plan, amount } = request.body;

        // Sanitize data
        if(!uid) throw new ApiError(404, "Firebase ID is required");
        if(!plan) throw new ApiError(404, "Payment plan is required");
        if(!amount || amount <= 0) throw new ApiError(404, "Amount is required");

        // Validate user
        const user = await User.findOne({ uid:uid }).select("_id").lean();
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");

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
            metadata: { uid, plan },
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
            const { uid, plan } = session.metadata;

            // Get subscription dates
            const { startDate, endDate } = getSubscriptionDates(plan);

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

// Adjust paypal according to node environment
const env = isProduction 
? new paypal.core.LiveEnvironment(process.env.PAYPAL_CLIENT_ID,process.env.PAYPAL_CLIENT_SECRET)
: new paypal.core.SandboxEnvironment(process.env.PAYPAL_CLIENT_ID,process.env.PAYPAL_CLIENT_SECRET);
const client = new paypal.core.PayPalHttpClient(env);

// Create PayPal Order
const createPayPalOrder = async (request, response) => {
    try 
    {
        // Get data from frontend
        const { uid, plan, amount } = request.body;

        // Sanitize data
        if(!uid) throw new ApiError(404, "Firebase ID is required");
        if(!plan) throw new ApiError(404, "Payment plan is required");
        if(!amount || amount <= 0) throw new ApiError(404, "Amount is required");

        // Validate user
        const user = await User.findOne({ uid:uid }).select("_id").lean();
        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");

        // Build order request
        const orderRequest = new paypal.orders.OrdersCreateRequest();
        orderRequest.prefer("return=representation");
        orderRequest.requestBody({
            intent: "CAPTURE",
            purchase_units:[{
                amount:{
                    currency_code:"USD",
                    value:amount.toFixed(2),
                },
                description:`${plan} Plan`,
                custom_id:user._id.toString(),
                items:[{
                    name: `${plan} Plan`,
                    description: "BSK-TV Streaming Platform – Enjoy ad-free HD entertainment.",
                    quantity: "1",
                    unit_amount: {
                        currency_code: "USD",
                        value: amount.toFixed(2)
                    }
                }]
            }],
            application_context:{
                return_url:`${process.env.BACKEND_URL}/api/v1/payment/paypal/capture-order?uid=${uid}&plan=${plan}`,
                cancel_url:`${process.env.BACKEND_URL}/api/v1/payment/paypal/cancel`
            }
        });

        // Get order
        const order = await client.execute(orderRequest).result;
        
        // Respond with approval link
        const approvalLink = order.links.find(link => link.rel === "approve").href;
        return response.status(200).json(new ApiResponse(200, { approvalLink, orderId:order.id }, "PayPal order created"));        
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
        const { token, uid, plan } = request.query;

        // Token is the PayPal order id
        if(!token || !uid || !plan) throw new ApiError(400, "Missing required fields");
    
        // Capture order request
        const orderRequest = new paypal.orders.OrdersCaptureRequest(token);
        orderRequest.requestBody({});

        // Capture order
        const captureOrder = await client.execute(orderRequest).result;
    
        if(captureOrder.status === "COMPLETED") 
        {
            // Get subscription dates
            const { startDate, endDate } = getSubscriptionDates(plan);
    
            // Prepare payload
            const payload = { gateway:"paypal", subscriptionId:token, plan, startDate, endDate, isActive:true, status:"active" };
            await User.findOneAndUpdate({ uid }, { subscription:payload }, { new: true });
    
            // Response
            return response.status(200).json(new ApiResponse(200, null, "Payment captured & subscription activated"));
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

// PayPal cancel payment
const cancelPayPalPayment = async (request, response) => {
    throw new ApiError(400, "PayPal payment failed");
};

module.exports = { createStripeCheckoutSession, verifyStripePayment, cancelStripePayment, createPayPalOrder, capturePayPalOrder, cancelPayPalPayment };