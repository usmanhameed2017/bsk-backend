const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");

// Schema
const subscriptionSchema = new Schema({
    // Basic Info
    name: { type:String, required:true, trim:true, unique:[true, "This subscription plan name is already exist. Please try different subscription plan name"] },
    description: { type:String, trim:true, default:"-" },
    monthCount: { type:Number, required:true, default:1 },
    price: { type:Number, required:true },

    // Subscription creator
    createdBy: { type:Schema.Types.ObjectId, ref:"Admin" }
}, { timestamps: true });

// Inject plugin
subscriptionSchema.plugin(aggregatePaginate);

// Model
const Subscription = model("Subscription", subscriptionSchema);

module.exports = Subscription;