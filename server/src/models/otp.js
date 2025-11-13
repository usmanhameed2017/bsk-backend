const { Schema, model } = require("mongoose");

// Schema
const otpSchema = new Schema({
    code: { type:String, trim:true, unique:true, required:true },
    user: { type:Schema.Types.ObjectId, ref:"User", required:true },
    type: { type:String, trim:true, default:"email" },
    expiresAt: { type:Date, default:() => new Date(Date.now() + 1000 * 60 * 2), index: { expires:0 } }
}, { timestamps:true });

// Model
const Otp = model("Otp", otpSchema);

module.exports = Otp;