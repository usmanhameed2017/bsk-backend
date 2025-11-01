const { createVideo, fetchAllVideos, fetchSingleVideo, updateVideo, deleteVideo, likeVideo, dislikeVideo } = require("../controllers/video");
const { authentication } = require("../middlewares/auth");
const { validateSubscription } = require("../middlewares/payment");

// Router instance
const videoRouter = require("express").Router();

// Inject auth middleware
videoRouter.use(authentication);

videoRouter.route("/")
.get(validateSubscription, fetchAllVideos) // Fetch all videos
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