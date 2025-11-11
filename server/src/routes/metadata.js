const { getSubscriptions, getCategories, getGenres } = require("../controllers/metadata");

// Router instance
const metadataRouter = require("express").Router();

// Get subscription
metadataRouter.route("/subscription").get(getSubscriptions);

// Get categories
metadataRouter.route("/category").get(getCategories);

// Get genres
metadataRouter.route("/genre").get(getGenres);

module.exports = metadataRouter;