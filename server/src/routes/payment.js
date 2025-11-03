const { createStripeCheckoutSession, verifyStripePayment, cancelStripePayment, 
createPayPalOrder, capturePayPalOrder, cancelPayPalPayment } = require("../controllers/payment");

// Router instance
const paymentRouter = require("express").Router();

// Stripe payment
paymentRouter.route("/stripe").post(createStripeCheckoutSession);
paymentRouter.route("/stripe/success").get(verifyStripePayment);
paymentRouter.route("/stripe/cancel").get(cancelStripePayment);

// PayPal payment
paymentRouter.route("/paypal").post(createPayPalOrder);
paymentRouter.route("/paypal/capture-order").get(capturePayPalOrder);
paymentRouter.route("/paypal/cancel").get(cancelPayPalPayment);

module.exports = paymentRouter;