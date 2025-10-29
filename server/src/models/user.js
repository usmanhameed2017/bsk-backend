const { Schema, model } = require("mongoose");

// Schema
const userSchema = new Schema({
    // Basic Account Info
    uid: { type: String, required: [true, "Firebase ID is required"], unique: [true, "Account already existed with this Firebase ID"] },
    email: { type: String, unique: [true, "This email is already taken"], lowercase: true, trim: true },
    contact: { type: String, minlength: [10, "Contact must be at least 10 digits"], maxlength: [15, "Contact cannot exceed 15 digits"] },

    // Multiple Profiles Associated With Main Account
    profiles: [{ 
        profileId: { type: Schema.Types.ObjectId, ref: "Profile" }
    }],

    // Subscription / Plan
    subscription: {
        plan: { type: String, enum: ["Free", "Standard", "Premium"], default: "Free" },
        startDate: { type: Date },
        endDate: { type: Date },
        isActive: { type: Boolean, default: false }
    },

    // Device & Login
    lastLogin: { type: Date, default: Date.now },
    devices: [{
        deviceId: { type: String },
        userAgent: { type: String },
        ip: { type: String },
        loginAt: { type: Date, default: Date.now },
    }],

    // Roles
    role: { type: String, enum: ["user", "admin"], default: "user" },

    // Verification Flags
    isVerified: { 
        email: { type: Boolean, default: false },
        phone: { type: Boolean, default: false }
    }
}, { timestamps: true });

// Get user by email
userSchema.static("getUser", async function(email) {
    try 
    {
        const user = await this.findOne({ email });
        if(!user) return null;
        return user;
    } 
    catch(error) 
    {
        console.log(error.message);
        return null;
    }
});

// Model
const User = model("User", userSchema);

module.exports = User;