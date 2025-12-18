const { Schema, model } = require("mongoose");

// Schema
const watchProgressSchema = new Schema({
    // References
    profileId:{ type:Schema.Types.ObjectId, ref:"Profile" },
    videoId:{ type:Schema.Types.ObjectId, ref:"Video" },

    // Progress
    currentTime:{ type:Number, required:[true, "Current watch time is required"], default:0 },
    duration:{ type:Number, required:[true, "Video duration is required"] },
    progress:{ type:Number, required:[true, "Video progress is required"] }
}, { timestamps:true });

// Compound index
watchProgressSchema.index({ profileId:1, videoId:1 }, { unique:true });

// Model
const WatchProgress = model("WatchProgress", watchProgressSchema);

module.exports = WatchProgress;