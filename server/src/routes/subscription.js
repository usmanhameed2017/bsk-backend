const { authentication, authorization } = require("../middlewares/auth");

// Router instance
const subscriptionRouter = require("express").Router();

// Create subscription plan
subscriptionRouter.route("/").post(authentication("admin"), authorization("admin"));

module.exports = subscriptionRouter;