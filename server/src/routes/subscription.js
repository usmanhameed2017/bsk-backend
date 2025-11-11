const { createSubscription, fetchSubscriptions, updateSubscription } = require("../controllers/subscription");
const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const subscriptionRouter = require("express").Router();

// Create subscription plan / Fetch subscription plans
subscriptionRouter.route("/")
.post(authentication("admin"), authorization("admin"), createSubscription)
.get(fetchSubscriptions);

// Update subscription / Delete subscription
subscriptionRouter.route("/:id")
.put(authentication("admin"), authorization("admin"), updateSubscription);

module.exports = subscriptionRouter;