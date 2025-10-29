const Profile = require("../models/profile");
const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// Create profile
const createProfile = async (request, response) => {
    const { uid, name, passcode, avatar = {} } = request.body;
    if(!uid) throw new ApiError(400, "Firebase account ID is required");
    if(!name) throw new ApiError(400, "Profile name is required");
    if(!passcode) throw new ApiError(400, "Passcode is required");

    try 
    {
        // Find user associated with the firebase ID
        const user = await User.findOne({ uid:uid }).select("_id profiles");
        if(!user) throw new ApiError(404, "Account not found associated with the provided firebase ID");

        // Check total profiles
        if(user.profiles.length >= 4) throw new ApiError(400, "Cannot create more than 4 profiles within single account");

        // Create
        const profile = await Profile.create({ name, passcode, avatar });

        // Prepare payload with relevant info
        const payload = await Profile.findById(profile._id).select("avatar name").lean();
        if(!payload) throw new ApiError(400, "Failed to create profile");

        // Push profile to user's profile
        user.profiles.push(profile._id);
        await user.save();

        // Response
        return response.status(201).json(new ApiResponse(201, payload, "Profile created"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createProfile };