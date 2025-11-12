const { generateVideoDirectUploadURL } = require("../controllers/cloudflare");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const cloudflareRouter = require("express").Router();

// Generate Direct Upload URL
cloudflareRouter.route("/video/generate-upload-url").post(authentication("admin"), authorization("admin"), generateVideoDirectUploadURL);

module.exports = cloudflareRouter;