const { createVideo, fetchAllVideos, fetchSingleVideo, updateVideo, deleteVideo, likeVideo, dislikeVideo } = require("../controllers/video");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");
const { verifySubscription } = require("../middlewares/subscription");

// Router instance
const videoRouter = require("express").Router();

// Create video / Fetch all videos 
videoRouter.route("/")
.post(authentication("admin"), authorization("admin"), createVideo)
.get(authentication("user"), authorization("user"), verifySubscription, pagination, fetchAllVideos);

// Fetch single video / Update video / Delete video
videoRouter.route("/:videoId")
.get(authentication("user"), authorization("user"), verifySubscription, fetchSingleVideo)
.patch(authentication("admin"), authorization("admin"), updateVideo)
.delete(authentication("admin"), authorization("admin"), deleteVideo);

// Like video
videoRouter.route("/:videoId/likeVideo/:profileId").patch(authentication("user"), authorization("user"), likeVideo);

// Dislike video
videoRouter.route("/:videoId/dislikeVideo/:profileId").patch(authentication("user"), authorization("user"), dislikeVideo);

// Fetch videos for admin
videoRouter.route("/admin/fetch").get(authentication("admin"), authorization("admin"), pagination, fetchAllVideos);

module.exports = videoRouter;