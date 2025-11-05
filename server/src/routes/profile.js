const { createProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory, 
removeFromWatchList, removeFromWatchHistory, fetchSingleProfile} = require("../controllers/profile");
const { authentication } = require("../middlewares/auth");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

profileRouter.route("/:profileId")
.get(authentication("user"), fetchSingleProfile) // Fetch single profile
.patch(authentication("user"), updateProfile)    // Update profile
.delete(deleteProfile);  // Delete profile

// Add to watch list and history
profileRouter.route("/:profileId/addToWatchList/:videoId").patch(authentication("user"), addToWatchList);
profileRouter.route("/:profileId/addToWatchHistory/:videoId").patch(authentication("user"), addToWatchHistory);

// Remove from watch list and history
profileRouter.route("/:profileId/removeFromWatchList/:videoId").patch(authentication("user"), removeFromWatchList);
profileRouter.route("/:profileId/removeFromWatchHistory/:videoId").patch(authentication("user"), removeFromWatchHistory);

module.exports = profileRouter;