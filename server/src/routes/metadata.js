const { getSubscriptions } = require("../controllers/metadata");

// Router instance
const metadataRouter = require("express").Router();

// Generate Direct Upload URL
metadataRouter.route("/subscription").get(getSubscriptions);

module.exports = metadataRouter;