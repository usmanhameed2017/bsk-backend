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

    // Stream Info
    uid:{ type:String, required:true, unique:true },
    rtmps:{ url:{ type:String, required:true }, streamKey:{ type:String, required:true }},
    playback:{ url:{ type:String, required:true }, streamKey:{ type:String, required:true } },
    webRTC:{ publishUrl:{ type:String, required:true }, playUrl:{ type:String, required:true } },
    streamUrl:{ type:String, required:true },

    // Event creator
    createdBy: { type:Schema.Types.ObjectId, ref:"Admin" }
}, { timestamps:true });

// Inject plugin
eventSchema.plugin(aggregatePaginate);

// Model
const Event = model("Event", eventSchema);

module.exports = Event;