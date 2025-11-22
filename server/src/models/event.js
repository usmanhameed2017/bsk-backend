const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");

// Schema
const eventSchema = new Schema({
    // Basic Info
    name: { type:String, required:[true, "Event name is required"], unique:[true, "This event name has already exist. Please try different event name"], trim:true },
    description: { type:String, trim:true },
    price: { type:Number, required:[true, "Event price is required"] },
    startDate: { type:Date },
    isLive: { type:Boolean, default:false },
    thumbnailUrl: { 
        url: { type:String },
        id: { type:String }
    },

    // Viewers - Watching (userId or profileId)
    members:[{ type: String }],

    // Stream Info
    stream:{
        // Stream UID
        uid:{ type:String, required:true },

        // RTMPS
        rtmps:{ url:{ type:String, required:true }, streamKey:{ type:String, required:true }},

        // Playback
        playback:{ url:{ type:String, required:true }, streamKey:{ type:String, required:true } },

        // Web RTC
        webRTC:{ publishUrl:{ type:String, required:true }, playUrl:{ type:String, required:true } },

        // Stream URL
        streamUrl:{ type:String, required:true }
    },

    // Event creator
    createdBy: { type:Schema.Types.ObjectId, ref:"Admin" }
}, { timestamps:true });

// Inject plugin
eventSchema.plugin(aggregatePaginate);

// Model
const Event = model("Event", eventSchema);

module.exports = Event;