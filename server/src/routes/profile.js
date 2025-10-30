const { createProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory } = require("../controllers/profile");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

profileRouter.route("/:profileId")
.patch(updateProfile)   // Update profile
.delete(deleteProfile); // Delete profile

// Add to watch list
profileRouter.route("/:profileId/addToWatchList/:videoId").patch(addToWatchList);

// Add to watch hsitory
profileRouter.route("/:profileId/addToWatchHistory/:videoId").patch(addToWatchHistory);

module.exports = profileRouter;