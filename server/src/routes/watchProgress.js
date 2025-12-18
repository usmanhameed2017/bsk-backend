const { saveWatchProgress, fetchWatchProgress } = require("../controllers/watchProgress");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const watchProgressRouter = require("express").Router();

// Add watch progress
watchProgressRouter.route("/").patch(authentication("user"), authorization("user"), saveWatchProgress);

// Fetch watch progress
watchProgressRouter.route("/:videoId").get(authentication("user"), authorization("user"), fetchWatchProgress);

module.exports = watchProgressRouter;