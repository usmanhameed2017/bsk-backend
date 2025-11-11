const { createSubscription, fetchSubscriptions, updateSubscription, deleteSubscription } = require("../controllers/subscription");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const subscriptionRouter = require("express").Router();

// Create subscription plan / Fetch subscription plans
subscriptionRouter.route("/")
.post(authentication("admin"), authorization("admin"), createSubscription)
.get(authentication("admin"), authorization("admin"), pagination, fetchSubscriptions);

// Update subscription / Delete subscription
subscriptionRouter.route("/:id")
.put(authentication("admin"), authorization("admin"), updateSubscription)
.delete(authentication("admin"), authorization("admin"), deleteSubscription);

module.exports = subscriptionRouter;