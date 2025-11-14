const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");

// Payment Schema
const paymentSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    gateway: { type: String, enum: ["stripe", "paypal"], required: true },
    subscriptionId: { type: String, required: true },
    plan: { type: String, default: "Monthly" },
    description: { type: String, default:"-" },
    amount: { type: Number, required: true },
    currency: { type: String, default: "USD" },
    metadata: { type: Object },
    date: { type: Date, default: Date.now }
}, { timestamps: true });

// Inject plugin
paymentSchema.plugin(aggregatePaginate);

// Model
const Payment = model("Payment", paymentSchema);

module.exports = Payment;