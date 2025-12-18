const { saveWatchProgress } = require("../controllers/watchProgress");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const watchProgressRouter = require("express").Router();

// Add watch progress
watchProgressRouter.route("/").patch(authentication("user"), authorization("user"), saveWatchProgress);

module.exports = watchProgressRouter;