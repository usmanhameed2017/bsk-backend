const { createVideo, fetchAllVideos, fetchSingleVideo, updateVideo, deleteVideo,
likeVideo, dislikeVideo, fetchRecommendedVideos } = require("../controllers/video");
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
videoRouter.route("/:videoId/likeVideo").patch(authentication("user"), authorization("user"), likeVideo);

// Dislike video
videoRouter.route("/:videoId/dislikeVideo").patch(authentication("user"), authorization("user"), dislikeVideo);

// Profile recommended videos
videoRouter.route("/profile/recommended").get(authentication("user"), authorization("user"), verifySubscription, pagination, fetchRecommendedVideos);

// Fetch videos for admin
videoRouter.route("/admin/fetch").get(authentication("admin"), authorization("admin"), pagination, fetchAllVideos);

module.exports = videoRouter;