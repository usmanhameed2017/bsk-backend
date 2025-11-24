const { getVideoUploadURL, getLiveStreamKey, getImageUploadURL } = require("../controllers/cloudflare");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const cloudflareRouter = require("express").Router();

// Get Upload URL For Video
cloudflareRouter.route("/getUploadURL/video").post(authentication("admin"), authorization("admin"), getVideoUploadURL);

// Get Live Stream RTMPS key
cloudflareRouter.route("/video/generate-live-key").post(authentication("admin"), authorization("admin"), getLiveStreamKey);

// Get Upload URL For Image
cloudflareRouter.route("/getUploadURL/image").get(authentication("admin"), authorization("admin"), getImageUploadURL);

module.exports = cloudflareRouter;