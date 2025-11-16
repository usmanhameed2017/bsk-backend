import { Schema, model } from "mongoose";

const liveInputSchema = new Schema(
{
    // UID
    uid:{ type:String, required:true, unique:true },

    // RTMPS
    rtmps:{ url:{ type:String, required:true }, streamKey:{ type:String, required:true }},

    // Playback
    playback:{ url:{ type:String, required:true }, streamKey:{ type:String, required:true } }
}, { timestamps: true });

const LiveInput = model("LiveInput", liveInputSchema);

export default LiveInput;