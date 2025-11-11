const { createSubscription, fetchSubscriptions } = require("../controllers/subscription");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const subscriptionRouter = require("express").Router();

// Create subscription plan / Fetch subscription plans
subscriptionRouter.route("/")
.post(authentication("admin"), authorization("admin"), createSubscription)
.get(fetchSubscriptions);

module.exports = subscriptionRouter;