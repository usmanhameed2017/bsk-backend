const User = require("../models/user");
const { deleteCacheByPattern } = require("../redis/cache");
const ApiError = require("../utils/ApiError");

// Check active subscription
const verifySubscription = async (request, response, next) => {
    try 
    {
        // Check role
        const role = request?.user?.role || null;
        if(!role) throw new ApiError(401, "Unauthorized access! Please login first");

        // Restrict admin from accessing paid content
        if(role === "admin") throw new ApiError(400, "Admin cannot access paid content directly from application");

        // Get user info from token
        const { accountId:uid, profileId, subscription } = request.user;
        if(!uid || !profileId) throw new ApiError(400, "UID or Profile ID is missing");
        if(!subscription || !subscription?.isActive) throw new ApiError(403, "No active subscription");

        // Check expiry
        const currentDate = new Date();
        if(new Date(subscription.endDate) < currentDate)
        {
            // Subscription expired
            const user = await User.updateOne({ uid:uid }, { 
                $set:{ 
                    "subscription.isActive":false, 
                    "subscription.status":"expired",
                    "subscription.type":"none"
                } 
            });

            // Delete old cache
            await deleteCacheByPattern("users*");
            await deleteCacheByPattern(`user:${user._id}*`);
            await deleteCacheByPattern(`user:${uid}*`);
            throw new ApiError(403, "Your subscription has been expired! Please renew");
        }

        // Allow access
        return next();
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { verifySubscription };