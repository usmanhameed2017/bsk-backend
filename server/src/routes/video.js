const { createVideo, fetchAllVideos, fetchSingleVideo, updateVideo, deleteVideo, likeVideo } = require("../controllers/video");

// Router instance
const videoRouter = require("express").Router();

videoRouter.route("/")
.get(fetchAllVideos) // Fetch all videos
.post(createVideo);  // Create video

videoRouter.route("/:videoId")
.get(fetchSingleVideo) // Fetch single video
.patch(updateVideo)    // Update video
.delete(deleteVideo);  // Delete video

// Like video
videoRouter.route("/:videoId/likeVideo/:profileId", likeVideo);

module.exports = videoRouter;