const { getSubscriptions, getCategories, getGenres } = require("../controllers/metadata");

// Router instance
const liveInputRouter = require("express").Router();

// Get subscription
liveInputRouter.route("/stream").get(getSubscriptions);

module.exports = liveInputRouter;