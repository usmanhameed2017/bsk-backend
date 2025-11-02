const User = require("../models/user");
const ApiError = require("../utils/ApiError");

// Check active subscription
const validateSubscription = async (request, response, next) => {
    try 
    {
        // Get account & profile ID from token
        const uid = request?.user?.accountId;
        const profileId = request?.user?.profileId;
        if(!uid || !profileId) throw new ApiError(401, "Unauthorized access! Please login first");

        // Extract subscription info from token
        const subscription = request?.user?.subscription || null;
        if(!subscription || !subscription?.isActive) throw new ApiError(403, "No active subscription");

        // Check expiry
        const currentDate = new Date();
        if (new Date(subscription.endDate) < currentDate)
        {
            // Subscription expired
            await User.findOneAndUpdate({ uid:uid }, { $set:{ "subscription.isActive":false, "subscription.status":"expired" } });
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