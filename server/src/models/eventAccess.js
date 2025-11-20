const { Schema, model } = require("mongoose");

// Schema
const eventAccessSchema = new Schema({
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },

    // For loggin and security later on
    deviceId: { type: String },
    ip: { type: String }
}, { timestamps: true });

// Index for faster lookups
eventAccessSchema.index({ eventId: 1, userId: 1 }, { unique: true });

// Model
const EventAccess = model("EventAccess", eventAccessSchema);

module.exports = EventAccess;