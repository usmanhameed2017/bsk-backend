const { Schema, model } = require("mongoose");
const bcrypt = require("bcrypt");

// Schema
const profileSchema = new Schema({
    // Basic Profile Info
    avatar:{ type:String, default:"https://via.placeholder.com/150" },
    name:{ type: String, required:[true, "Profile name is required"], trim:true },
    passcode:{ type:String, required:[true, "Passcode is required"], trim:true },

    // Watchlist / Favorites
    watchlist:[{
        _id: false,
        videoId:{ type:Schema.Types.ObjectId, ref:"Video" },
        addedAt:{ type:Date, default:Date.now }
    }],

    // Watch History
    watchHistory:[{
        _id:false,
        videoId:{ type:Schema.Types.ObjectId, ref:"Video" },
        lastWatchedAt:{ type:Date, default:Date.now }
    }],

    // Preferences / Recommendations
    preferences:{
        genres:[{ type:String }],
        languages:[{ type:String }],
    },

    // Profile Filter
    isKid:{ type:Boolean, default:false },

    // Profile Recommendation Helper
    havePreferences:{ type:Boolean, default:false }
}, { timestamps:true });

// Hash passcode
profileSchema.pre("save", async function(next) {
    if(!this.isModified("passcode")) return next();
    try 
    {
        this.passcode = await bcrypt.hash(this.passcode, 10);
        return next();
    } 
    catch(error) 
    {
        console.log("Failed to hash passcode before saving", error.message);
        return next();
    }
});

// Match passcode
profileSchema.methods.matchPasscode = async function(passcode) {
    if(!passcode) return false;
    try 
    {
       return await bcrypt.compare(passcode, this.passcode); 
    } 
    catch (error) 
    {
        console.log("Failed to compare passcode", error.message);
        return false;
    }
}

// Delete profile middleware
profileSchema.post("findOneAndDelete", async function (doc) {
    try 
    {
        // To avoid circular dependancy
        const User = require("mongoose").model("User");
        if(doc) await User.updateOne({ profiles: doc._id }, { $pull: { profiles: doc._id } });
    } 
    catch (error) 
    {
        console.log("Failed to update user profile", error.message);
    }
});

// Model
const Profile = model("Profile", profileSchema);

module.exports = Profile;