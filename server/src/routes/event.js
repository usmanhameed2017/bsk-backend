const { createEvent, fetchAllEvents, updateEvent, fetchSingleEvent, deleteEvent, goLive, joinEvent, leaveEvent,
payForEventWithStripe, verifyStripePaymentForEvent, cancelStripePaymentForEvent, 
payForEventWithPaypal, verifyPaypalPaymentForEvent, cancelPaypalPaymentForEvent, } = require("../controllers/event");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const eventRouter = require("express").Router();

// Create event
eventRouter.route("/").post(authentication("admin"), authorization("admin"), createEvent);

// Fetch all events based on roles
eventRouter.route("/:role").get(pagination, fetchAllEvents);

// Fetch single event, Update event / Delete event
eventRouter.route("/:id")
.get(authentication("admin"), authorization("admin"), fetchSingleEvent)
.put(authentication("admin"), authorization("admin"), updateEvent)
.delete(authentication("admin"), authorization("admin"), deleteEvent);

// Go live / Join event / Leave event
eventRouter.route("/:id/go-live").patch(authentication("admin"), authorization("admin"), goLive);
eventRouter.route("/:id/join").patch(joinEvent);
eventRouter.route("/:id/leave").patch(leaveEvent);

/* =========================== PAYMENT GATEWAYS =========================== */
// Stripe
eventRouter.route("/:id/user/:uid/payment/stripe").get(payForEventWithStripe);
eventRouter.route("/payment/stripe/success").get(verifyStripePaymentForEvent);
eventRouter.route("/payment/stripe/cancel").get(cancelStripePaymentForEvent);

// PayPal
eventRouter.route("/:id/user/:uid/payment/paypal").get(payForEventWithPaypal);
eventRouter.route("/payment/paypal/success").get(verifyPaypalPaymentForEvent);
eventRouter.route("/payment/paypal/cancel").get(cancelPaypalPaymentForEvent);

module.exports = eventRouter;