const { createStripeCheckoutSession, verifyStripePayment, cancelStripePayment } = require("../controllers/payment");

// Router instance
const paymentRouter = require("express").Router();

// Stripe payment
paymentRouter.route("/stripe/create-checkout-session").post(createStripeCheckoutSession);
paymentRouter.route("/stripe/success").get(verifyStripePayment);
paymentRouter.route("/stripe/cancel").get(cancelStripePayment);

module.exports = paymentRouter;