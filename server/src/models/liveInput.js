const { Schema, model } = require("mongoose");

const liveInputSchema = new Schema({
    // UID
    uid:{ type:String, required:true, unique:true },

    // RTMPS
    rtmps:{ url:{ type:String, required:true }, streamKey:{ type:String, required:true }},

    // Playback
    playback:{ url:{ type:String, required:true }, streamKey:{ type:String, required:true } },

    // WebRTC
    webRTC:{ publishUrl:{ type:String, required:true }, playUrl:{ type:String, required:true } },
    
    // Stream url
    streamUrl:{ type:String, required:true }
}, { timestamps: true });

// Model
const LiveInput = model("LiveInput", liveInputSchema);

module.exports = LiveInput;