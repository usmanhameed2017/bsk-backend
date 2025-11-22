const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");

// Payment Schema
const paymentSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    gateway: { type: String, enum: ["Stripe", "PayPal"], required: true },
    transactionId: { type: String, required:true, unique:[true, "Payment has already been processed from this transaction ID"] },
    plan: { type: String, default: "none" },
    description: { type: String, default:"-" },
    amount: { type: Number, required: true },
    currency: { type: String, default: "USD" },
    metadata: { type: Object },
    subscriptionType: { type: String, required: [true, "Please specify subscription type"] }
}, { timestamps: true });

// Inject plugin
paymentSchema.plugin(aggregatePaginate);

// Model
const Payment = model("Payment", paymentSchema);

module.exports = Payment;