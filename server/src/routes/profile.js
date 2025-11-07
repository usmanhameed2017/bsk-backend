const { createProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory, 
removeFromWatchList, removeFromWatchHistory, fetchProfilePersonalizedData,
fetchWatchHistory, fetchWatchList} = require("../controllers/profile");
const { authentication } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

// Fetch profile personalized data
profileRouter.route("/self/fetch").get(authentication("user"), fetchProfilePersonalizedData);

// Update profile / Delete profile
profileRouter.route("/:profileId")
.patch(authentication("user"), updateProfile) 
.delete(deleteProfile);

// Fetch watch list and history
profileRouter.route("/watchList/fetch").get(authentication("user"), pagination, fetchWatchList);
profileRouter.route("/watchHistory/fetch").get(authentication("user"), pagination, fetchWatchHistory);

// Add to watch list and history
profileRouter.route("/watchList/add/:videoId").patch(authentication("user"), addToWatchList);
profileRouter.route("/watchHistory/add/:videoId").patch(authentication("user"), addToWatchHistory);

// Remove from watch list and history
profileRouter.route("/watchList/remove/:videoId").patch(authentication("user"), removeFromWatchList);
profileRouter.route("/watchHistory/remove/:videoId").patch(authentication("user"), removeFromWatchHistory);

module.exports = profileRouter;