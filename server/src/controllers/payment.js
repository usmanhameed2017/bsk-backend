const { isValidObjectId } = require("mongoose");
const Subscription = require("../models/subscription");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const Stripe = require("stripe");
const User = require("../models/user");

// Create stripe checkout session
const createStripeCheckoutSession = async (request, response) => {
    try 
    {
        // Get data from frontend
        const { userId, plan, amount } = request.body;

        // Sanitize data
        if(!userId) throw new ApiError(404, "User ID is required");
        if(!isValidObjectId(userId)) throw new ApiError(400, "Invalid Mongodb ID");
        if(!plan) throw new ApiError(404, "Payment plan is required");
        if(!amount || amount <= 0) throw new ApiError(404, "Amount is required");

        // Validate user
        const user = await User.findById(userId).select("_id").lean();
        if(!user) throw new ApiError(404, "User not found! Invalid user ID");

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
            metadata: {
                userId,
                plan,
            },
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
        // Stripe instance
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const { session_id } = request.query;

        // Validate session ID
        if(!session_id) throw new ApiError(400, "Session ID is missing");
        
        // Get checkout session details
        const session = await stripe.checkout.sessions.retrieve(session_id);

        // Validate session
        if(!session) throw new ApiError(404, "Session not found");

        // Check payment status
        if(session.payment_status === "paid") 
        {
            // Get metadata
            const { userId, plan } = session.metadata;

            // Calculate start & end date
            const startDate = new Date();
            const endDate = new Date();
            endDate.setMonth(endDate.getMonth() + (plan === "Yearly" ? 12 : 1));

            // Prepare payload
            const payload = { gateway:"stripe", subscriptionId:session.id, plan, startDate, endDate, isActive:true, status:"active" };

            // Check if user is already a subscriber
            const isExist = await Subscription.findOne({ userId:userId }).select("userId");
            if(isExist)
            {
                // Renew subscription
                const subscription = await Subscription.findOneAndUpdate({ userId }, payload, { new:true });
                if(!subscription) throw new ApiError(400, "Subscription renewal failed in DB");
                return response.status(200).json(new ApiResponse(200, null, "Payment verified & subscription renewed"));              
            }
            else
            {
                // Create subscription in DB
                const subscription = await Subscription.create({ ...payload, userId });
                if(!subscription) throw new ApiError(400, "Failed to create subscription in DB");
                return response.status(200).json(new ApiResponse(200, null, "Payment verified & subscription activated"));
            }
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

module.exports = { createStripeCheckoutSession, verifyStripePayment, cancelStripePayment };