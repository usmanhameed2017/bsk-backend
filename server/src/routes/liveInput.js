const { fetchLiveStreamURL } = require("../controllers/liveInput");
const { authentication } = require("../middlewares/auth");

// Router instance
const liveInputRouter = require("express").Router();

// Get subscription
liveInputRouter.route("/stream").get(authentication("universal"), fetchLiveStreamURL);

module.exports = liveInputRouter;