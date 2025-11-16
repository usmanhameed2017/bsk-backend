const { fetchLiveStreamURL } = require("../controllers/liveInput");

// Router instance
const liveInputRouter = require("express").Router();

// Get subscription
liveInputRouter.route("/stream").get(fetchLiveStreamURL);

module.exports = liveInputRouter;