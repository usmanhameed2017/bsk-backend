const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");

// Schema
const eventSchema = new Schema({
    // Basic Info
    name: { type:String, required:[true, "Event name is required"], trim:true },
    description: { type:String, trim:true },
    price: { type:Number, required:[true, "Event price is required"] },
    startDate: { type:Date },
    isLive: { type:Boolean, default:false },
    thumbnailUrl: { type:String, default:"" },

    // Viewers - Watching (userId or profileId)
    members:[{ type: String }],

    // Event creator
    createdBy: { type:Schema.Types.ObjectId, ref:"Admin" }
}, { timestamps:true });

// Inject plugin
eventSchema.plugin(aggregatePaginate);

// Model
const Event = model("Event", eventSchema);

module.exports = Event;