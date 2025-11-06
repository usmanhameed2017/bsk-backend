const { createProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory, 
removeFromWatchList, removeFromWatchHistory, fetchSingleProfile} = require("../controllers/profile");
const { authentication } = require("../middlewares/auth");

// Router instance
const profileRouter = require("express").Router();

// Create profile
profileRouter.route("/").post(createProfile);

// Fetch single video / Update video / Delete video
profileRouter.route("/:profileId")
.get(authentication("user"), fetchSingleProfile)
.patch(authentication("user"), updateProfile) 
.delete(deleteProfile);

// Add to watch list and history
profileRouter.route("/addToWatchList/:videoId").patch(authentication("user"), addToWatchList);
profileRouter.route("/addToWatchHistory/:videoId").patch(authentication("user"), addToWatchHistory);

// Remove from watch list and history
profileRouter.route("/removeFromWatchList/:videoId").patch(authentication("user"), removeFromWatchList);
profileRouter.route("/removeFromWatchHistory/:videoId").patch(authentication("user"), removeFromWatchHistory);

module.exports = profileRouter;