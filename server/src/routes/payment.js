const { createStripeCheckoutSession, verifyStripePayment, cancelStripePayment, 
createPayPalOrder, capturePayPalOrder, cancelPayPalPayment, fetchAllPayments } = require("../controllers/payment");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const paymentRouter = require("express").Router();

// Fetch all payments
paymentRouter.route("/").get(authentication("admin"), authorization("admin"), pagination, fetchAllPayments);

// Stripe payment
paymentRouter.route("/stripe/user/:uid/subscription/:subscriptionId").get(createStripeCheckoutSession);
paymentRouter.route("/stripe/success").get(verifyStripePayment);
paymentRouter.route("/stripe/cancel").get(cancelStripePayment);

// PayPal payment
paymentRouter.route("/paypal/user/:uid/subscription/:subscriptionId").get(createPayPalOrder);
paymentRouter.route("/paypal/capture-order").get(capturePayPalOrder);
paymentRouter.route("/paypal/cancel").get(cancelPayPalPayment);

module.exports = paymentRouter;