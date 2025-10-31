const { createProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory, 
removeFromWatchList, removeFromWatchHistory, fetchSingleProfile} = require("../controllers/profile");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

profileRouter.route("/:profileId")
.get(authentication, authorization(["user"]), fetchSingleProfile) // Fetch single profile
.patch(authentication, authorization(["user"]), updateProfile)    // Update profile
.delete(deleteProfile);  // Delete profile

// Add to watch list and history
profileRouter.route("/:profileId/addToWatchList/:videoId").patch(addToWatchList);
profileRouter.route("/:profileId/addToWatchHistory/:videoId").patch(addToWatchHistory);

// Remove from watch list and history
profileRouter.route("/:profileId/removeFromWatchList/:videoId").patch(removeFromWatchList);
profileRouter.route("/:profileId/removeFromWatchHistory/:videoId").patch(removeFromWatchHistory);

module.exports = profileRouter;