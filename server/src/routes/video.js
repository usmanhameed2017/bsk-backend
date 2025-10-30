const { createVideo, fetchAllVideos, fetchSingleVideo, updateVideo, deleteVideo } = require("../controllers/video");

// Router instance
const videoRouter = require("express").Router();

videoRouter.route("/")
.get(fetchAllVideos) // Fetch all videos
.post(createVideo);  // Create video

videoRouter.route("/:videoId")
.get(fetchSingleVideo) // Fetch single video
.patch(updateVideo)    // Update video
.delete(deleteVideo);  // Delete video

module.exports = videoRouter;