const { generateVideoDirectUploadURL, generateLiveStreamKey, generateImageDirectUploadURL } = require("../controllers/cloudflare");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const cloudflareRouter = require("express").Router();

// Generate Direct Upload URL For Video
cloudflareRouter.route("/video/generate-upload-url").post(authentication("admin"), authorization("admin"), generateVideoDirectUploadURL);

// Generate Live Stream RTMPS key
cloudflareRouter.route("/video/generate-live-key").post(authentication("admin"), authorization("admin"), generateLiveStreamKey);

// Generate Direct Upload URL For Image
cloudflareRouter.route("/image/generate-upload-url").get(authentication("admin"), authorization("admin"), generateImageDirectUploadURL);

module.exports = cloudflareRouter;