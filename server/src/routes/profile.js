const { createProfile, updateProfile, deleteProfile, addToWatchList } = require("../controllers/profile");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

profileRouter.route("/:profileId")
.patch(updateProfile)   // Update profile
.delete(deleteProfile); // Delete profile

// Add to watch list
profileRouter.route("/:videoId/:profileId/addToWatchList").patch(addToWatchList);

module.exports = profileRouter;