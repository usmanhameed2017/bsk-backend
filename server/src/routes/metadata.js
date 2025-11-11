const { getSubscriptions, getCategories } = require("../controllers/metadata");

// Router instance
const metadataRouter = require("express").Router();

// Get subscription
metadataRouter.route("/subscription").get(getSubscriptions);

// Get categories
metadataRouter.route("/category").get(getCategories);

module.exports = metadataRouter;