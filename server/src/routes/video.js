const { createVideo } = require("../controllers/video");

// Router instance
const videoRouter = require("express").Router();

// Create video
videoRouter.route("/").post(createVideo);

module.exports = videoRouter;