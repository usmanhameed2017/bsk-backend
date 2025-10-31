const { createProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory, 
removeFromWatchList, removeFromWatchHistory} = require("../controllers/profile");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

profileRouter.route("/:profileId")
.patch(updateProfile)   // Update profile
.delete(deleteProfile); // Delete profile

// Add to watch list and history
profileRouter.route("/:profileId/addToWatchList/:videoId").patch(addToWatchList);
profileRouter.route("/:profileId/addToWatchHistory/:videoId").patch(addToWatchHistory);

// Remove from watch list and history
profileRouter.route("/:profileId/removeFromWatchList/:videoId").patch(removeFromWatchList);
profileRouter.route("/:profileId/removeFromWatchHistory/:videoId").patch(removeFromWatchHistory);

module.exports = profileRouter;