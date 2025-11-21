const { createEvent, fetchAllEvents, updateEvent, fetchSingleEvent, deleteEvent, goLive, joinEvent, leaveEvent,
payForEventWithStripe, verifyStripePaymentForEvent, cancelStripePaymentForEvent } = require("../controllers/event");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const eventRouter = require("express").Router();

// Create event / Fetch events
eventRouter.route("/")
.post(authentication("admin"), authorization("admin"), createEvent)
.get(authentication("admin"), authorization("admin"), pagination, fetchAllEvents);

// Fetch single event, Update event / Delete event
eventRouter.route("/:id")
.get(authentication("admin"), authorization("admin"), fetchSingleEvent)
.put(authentication("admin"), authorization("admin"), updateEvent)
.delete(authentication("admin"), authorization("admin"), deleteEvent);

// Go live / Join event / Leave event
eventRouter.route("/:id/go-live").patch(authentication("admin"), authorization("admin"), goLive);
eventRouter.route("/:id/join").patch(joinEvent);
eventRouter.route("/:id/leave").patch(leaveEvent);

/* ===================== PAYMENTS ===================== */
// Stripe
eventRouter.route("/:id/payment/stripe").post(payForEventWithStripe);
eventRouter.route("/payment/stripe/success").get(verifyStripePaymentForEvent);
eventRouter.route("/payment/stripe/cancel").get(cancelStripePaymentForEvent);

module.exports = eventRouter;