const { createVideo, fetchAllVideos, fetchSingleVideo, updateVideo, deleteVideo, likeVideo, dislikeVideo } = require("../controllers/video");
const { userAuthentication } = require("../middlewares/auth");
const { verifySubscription } = require("../middlewares/subscription");

// Router instance
const videoRouter = require("express").Router();

// Inject auth middleware
videoRouter.use(userAuthentication);

videoRouter.route("/")
.get(verifySubscription, fetchAllVideos) // Fetch all videos
.post(createVideo);  // Create video

videoRouter.route("/:videoId")
.get(fetchSingleVideo) // Fetch single video
.patch(updateVideo)    // Update video
.delete(deleteVideo);  // Delete video

// Like video
videoRouter.route("/:videoId/likeVideo/:profileId").patch(likeVideo);

// Dislike video
videoRouter.route("/:videoId/dislikeVideo/:profileId").patch(dislikeVideo);

module.exports = videoRouter;