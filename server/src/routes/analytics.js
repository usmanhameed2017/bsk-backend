const { fetchAnalytics } = require("../controllers/analytics");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const analyticsRouter = require("express").Router();

// Create genre / Fetch genre
analyticsRouter.route("/").get(authentication("admin"), authorization("admin"), fetchAnalytics);

module.exports = analyticsRouter;