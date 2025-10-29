const { createProfile, updateProfile, deleteProfile } = require("../controllers/profile");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

profileRouter.route("/:profileId")
.patch(updateProfile)   // Update profile
.delete(deleteProfile); // Delete profile

module.exports = profileRouter;