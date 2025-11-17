const { createVideo, fetchVideos, fetchSingleVideo, updateVideo, deleteVideo,
likeVideo, dislikeVideo, fetchFeaturedVideos, fetchTopTrendingVideos,
addVideoToFeatured, addVideoToPublished } = require("../controllers/video");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");
const { verifySubscription } = require("../middlewares/subscription");

// Router instance
const videoRouter = require("express").Router();

// Create video
videoRouter.route("/").post(authentication("admin"), authorization("admin"), createVideo);

// Fetch videos categorically
videoRouter.route("/category/:categoryName").get(authentication("user"), authorization("user"), verifySubscription, pagination, fetchVideos);

// Publish video
videoRouter.route("/published/add/:videoId").patch(authentication("admin"), authorization("admin"), addVideoToPublished);

// Add video to featured
videoRouter.route("/featured/add/:videoId").patch(authentication("admin"), authorization("admin"), addVideoToFeatured);

// Fetch featured videos
videoRouter.route("/featured/fetch").get(authentication("user"), authorization("user"), verifySubscription, pagination, fetchFeaturedVideos);

// Fetch top-10 trending videos
videoRouter.route("/top-trending/fetch").get(authentication("user"), authorization("user"), verifySubscription, pagination, fetchTopTrendingVideos);

// Fetch single video / Update video / Delete video
videoRouter.route("/:videoId")
.get(authentication("user"), authorization("user"), verifySubscription, fetchSingleVideo)
.patch(authentication("admin"), authorization("admin"), updateVideo)
.delete(authentication("admin"), authorization("admin"), deleteVideo);

// Like video
videoRouter.route("/like/:videoId").patch(authentication("user"), authorization("user"), likeVideo);

// Dislike video
videoRouter.route("/dislike/:videoId").patch(authentication("user"), authorization("user"), dislikeVideo);

// Fetch videos for admin
videoRouter.route("/admin/fetch").get(authentication("admin"), authorization("admin"), pagination, fetchVideos);

module.exports = videoRouter;