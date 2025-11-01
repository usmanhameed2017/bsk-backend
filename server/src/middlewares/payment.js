const User = require("../models/user");
const ApiError = require("../utils/ApiError");

// Check active subscription
const validateSubscription = async (request, response, next) => {
    try 
    {
        // Get uid from token
        const uid = request.user.accountId;
        if(!uid) throw new ApiError(401, "Unauthorized access");

        // Find user and check subscription
        const user = await User.findOne({ uid:uid }).select("subscription");
        if(!user) throw new ApiError(404, "User not found");

        // Extract subscription
        const subscription = user.subscription;
        if(!subscription || !subscription.isActive) throw new ApiError(403, "No active subscription");

        const currentDate = new Date();
        if(subscription.endDate < currentDate) 
        {
            // Subscription expired
            subscription.isActive = false;
            subscription.status = "expired";
            await user.save();
            throw new ApiError(403, "Your subscription expired, please renew");
        }

        // Allow access
        return next();
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { validateSubscription };