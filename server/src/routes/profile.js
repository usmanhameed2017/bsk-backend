const { createProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory, 
removeFromWatchList, removeFromWatchHistory, fetchProfilePersonalizedData,fetchWatchHistory, 
fetchWatchList, fetchLikedVideos, savePreferences, fetchRecommendedVideos, 
resetPasscode} = require("../controllers/profile");
const { authentication } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");
const { verifySubscription } = require("../middlewares/subscription");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

// Fetch profile personalized data
profileRouter.route("/self/fetch").get(authentication("user"), fetchProfilePersonalizedData);

// Save preferences
profileRouter.route("/preferences/save").patch(authentication("user"), verifySubscription, savePreferences);

// Update profile / Delete profile
profileRouter.route("/:profileId")
.patch(authentication("user"), updateProfile) 
.delete(deleteProfile);

// Fetch watch list and history
profileRouter.route("/watchList/fetch").get(authentication("user"), verifySubscription, pagination, fetchWatchList);
profileRouter.route("/watchHistory/fetch").get(authentication("user"), verifySubscription, pagination, fetchWatchHistory);

// Add to watch list and history
profileRouter.route("/watchList/add/:videoId").patch(authentication("user"), verifySubscription, addToWatchList);
profileRouter.route("/watchHistory/add/:videoId").patch(authentication("user"), verifySubscription, addToWatchHistory);

// Remove from watch list and history
profileRouter.route("/watchList/remove/:videoId").patch(authentication("user"), verifySubscription, removeFromWatchList);
profileRouter.route("/watchHistory/remove/:videoId").patch(authentication("user"), verifySubscription, removeFromWatchHistory);

// Fetch liked videos
profileRouter.route("/likedVideos/fetch").get(authentication("user"), verifySubscription, pagination, fetchLikedVideos);

// Profile recommended videos
profileRouter.route("/recommended/fetch").get(authentication("user"), verifySubscription, pagination, fetchRecommendedVideos);

// Reset passcode
profileRouter.route("/:profileId/user/:uid/reset/passcode").patch(resetPasscode);

module.exports = profileRouter;