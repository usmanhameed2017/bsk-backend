const { createProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory, 
removeFromWatchList, removeFromWatchHistory, fetchSingleProfile} = require("../controllers/profile");
const { userAuthentication, authorization } = require("../middlewares/auth");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

profileRouter.route("/:profileId")
.get(userAuthentication, authorization(["user"]), fetchSingleProfile) // Fetch single profile
.patch(userAuthentication, authorization(["user"]), updateProfile)    // Update profile
.delete(deleteProfile);  // Delete profile

// Add to watch list and history
profileRouter.route("/:profileId/addToWatchList/:videoId").patch(userAuthentication, authorization(["user"]), addToWatchList);
profileRouter.route("/:profileId/addToWatchHistory/:videoId").patch(userAuthentication, authorization(["user"]), addToWatchHistory);

// Remove from watch list and history
profileRouter.route("/:profileId/removeFromWatchList/:videoId").patch(userAuthentication, authorization(["user"]), removeFromWatchList);
profileRouter.route("/:profileId/removeFromWatchHistory/:videoId").patch(userAuthentication, authorization(["user"]), removeFromWatchHistory);

module.exports = profileRouter;