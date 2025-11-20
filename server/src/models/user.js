const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");

// Schema
const userSchema = new Schema({
    // Basic Account Info
    uid: { type: String, required: [true, "Firebase ID is required"], unique: [true, "Account already existed with this Firebase ID"] },
    email: { type: String, unique: [true, "This email is already taken"], lowercase: true, trim: true },
    contact: { type: String, minlength: [10, "Contact must be at least 10 digits"], maxlength: [15, "Contact cannot exceed 15 digits"] },

    // Multiple Profiles Associated With Main Account
    profiles: [{ type: Schema.Types.ObjectId, ref: "Profile" }],

    // Subscription / Plan
    subscription: {
        gateway: { type: String, enum:["Stripe", "PayPal"] },
        subscriptionId: { type: String },
        plan: { type: String, default: "Monthly" },
        description: { type: String, default:"-" },
        amount: { type: Number },
        startDate: { type:Date },
        endDate: { type: Date },
        isActive: { type: Boolean, default:false }, 
        status: { type: String, enum: ["inactive", "active", "canceled", "expired"], default: "inactive" },
        type: { type: String, required: [true, "Please specify subscription type"] }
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

// Inject plugin
userSchema.plugin(aggregatePaginate);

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

// Delete middleware to remove all linked profiles
userSchema.post("findOneAndDelete", async function (doc) {
    try 
    {
        if(doc?.profiles?.length > 0)
        {
            // To avoid circular dependancy
            const Profile = require("mongoose").model("Profile");
            await Profile.deleteMany({ _id: { $in: doc.profiles } });
        }
    } 
    catch (error) 
    {
        console.log("Failed to delete user profiles", error.message);
    }
});

// Model
const User = model("User", userSchema);

module.exports = User;