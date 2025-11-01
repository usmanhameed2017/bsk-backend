const Profile = require("../models/profile");
const User = require("../models/user");
const Video = require("../models/video");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { isValidObjectId, Types } = require("mongoose");

// Create profile
const createProfile = async (request, response) => {
    try 
    {
        // Validate required fields
        const { uid, name, passcode, avatar } = request.body;
        if(!uid) throw new ApiError(400, "Firebase account ID is required");
        if(!name) throw new ApiError(400, "Profile name is required");
        if(!passcode) throw new ApiError(400, "Passcode is required");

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

// Fetch single profile
const fetchSingleProfile = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const profileId = new Types.ObjectId(String(request.params.profileId)) || null;
        if(!profileId) throw new ApiError(404, "Profile ID is missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");

        // Fetch
        const profiles = await Profile.aggregate([
            { $match:{ _id: profileId } },

            // Watch list
            {
                $lookup:{
                    from:"videos",
                    localField:"watchlist.videoId",
                    foreignField:"_id",
                    as:"watchlist",
                    pipeline:[
                        { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, isPublished:0, isFeatured:0, uploadedBy:0, updatedAt:0 } }
                    ]
                }
            },

            // Watch history
            {
                $lookup:{
                    from:"videos",
                    localField:"watchHistory.videoId",
                    foreignField:"_id",
                    as:"watchHistory",
                    pipeline:[
                        { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, isPublished:0, isFeatured:0, uploadedBy:0, updatedAt:0 } }
                    ]                    
                }
            },            
            { $project:{ passcode:0 } }
        ]);

        if(profiles.length <= 0) throw new ApiError(404, "Profile not found");

        // Response
        return response.status(200).json(new ApiResponse(200, profiles, "Profile data has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Update basic info
const updateProfile = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const profileId = request.params.profileId || null;
        if(!profileId) throw new ApiError(404, "Profile ID is missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");

        // Get name
        const { name } = request.body;
        if(!name) throw new ApiError(400, "Profile name is required");

        // Find profile
        const profile = await Profile.findById(profileId).select("avatar name isKid");
        if(!profile) throw new ApiError(404, "Profile not found");

        // Save
        Object.keys(request.body).forEach(key => {
            profile[key] = request.body[key];
        });
        await profile.save();

        // Response
        return response.status(200).json(new ApiResponse(200, profile, "Profile updated"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Delete profile
const deleteProfile = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const profileId = request.params.profileId || null;
        if(!profileId) throw new ApiError(404, "Profile ID is missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID"); 

        // Delete
        const profile = await Profile.findByIdAndDelete(profileId).select("avatar name isKid");
        if(!profile) throw new ApiError(404, "Profile not found");

        // Response
        return response.status(200).json(new ApiResponse(200, profile, "Profile deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Helper function for adding video to a profile array fields
const addVideoToProfileList = async (request, response, fieldName, successMessage) => {
    try 
    {
        // Sanitize Profile ID
        const profileId = request.user?.profileId || request.params.profileId || null;
        if(!profileId) throw new ApiError(404, "Profile ID is missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");
        
        // Sanitize Video ID
        const videoId = request.params.videoId || null;
        if(!videoId) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(videoId)) throw new ApiError(400, "Invalid mongodb ID");

        // Validate profile and video existence
        const [video, profile] = await Promise.all([
            Video.findById(videoId).select("title viewedBy").lean(),
            Profile.findById(profileId).select(fieldName)
        ]);
        if(!video) throw new ApiError(404, "Video not found");
        if(!profile) throw new ApiError(404, "Profile not found");        

        // Generate view if it goes to watch history and did not view before
        if(fieldName === "watchHistory") 
        {
            await Video.findOneAndUpdate(
                { _id:videoId, viewedBy:{ $ne:profileId } },
                { $addToSet:{ viewedBy:profileId }, $inc:{ viewsCount:1 } },
                { lean:true }
            );
        }

        // If already exists in watch list or history
        const isExist = profile[fieldName]?.some(item => String(item?.videoId) === String(videoId));
        if(isExist) throw new ApiError(400, `This video is already in your ${fieldName}`);

        // Add new video
        profile[fieldName]?.push({ videoId:videoId });
        await profile.save();

        // Prepare payload
        const payload = { fieldName, total:profile[fieldName]?.length || 0 };

        // Response
        return response.status(200).json(new ApiResponse(200, payload, successMessage));
    } 
    catch(error) 
    {
        throw error;
    }    
};

// Helper function for removing video from a profile array fields
const removeVideoFromProfileList = async (request, response, fieldName, successMessage) => {
    try 
    {
        // Sanitize Profile ID
        const profileId = request.user?.profileId || request.params.profileId || null;
        if (!profileId) throw new ApiError(404, "Profile ID is missing");
        if (!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");

        // Sanitize Video ID
        const videoId = request.params.videoId || null;
        if (!videoId) throw new ApiError(404, "Video ID is missing");
        if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid mongodb ID");

        // Validate profile and video existence
        const [video, profile] = await Promise.all([
            Video.findById(videoId).select("title").lean(),
            Profile.findById(profileId).select(fieldName)
        ]);
        if(!video) throw new ApiError(404, "Video not found");
        if(!profile) throw new ApiError(404, "Profile not found");

        // Remove video from list
        const updatedProfile = await Profile.findByIdAndUpdate(profileId, { $pull:{ [fieldName]:{ videoId:videoId } } }, 
        { new:true }).select(fieldName).lean();

        // Prepare payload
        const payload = { fieldName, total:updatedProfile[fieldName]?.length || 0 };

        // Response
        return response.status(200).json(new ApiResponse(200, payload, successMessage));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Add to watch list and history
const addToWatchList = (request, response) => addVideoToProfileList(request, response, "watchlist", "Video added to watchlist");
const addToWatchHistory = (request, response) => addVideoToProfileList(request, response, "watchHistory", "Video added to watch history");

// Remove from watch list and history
const removeFromWatchList = (request, response) => removeVideoFromProfileList(request, response, "watchlist", "Video removed from watchlist");
const removeFromWatchHistory = (request, response) => removeVideoFromProfileList(request, response, "watchHistory", "Video removed from watch history");

module.exports = { createProfile, fetchSingleProfile, updateProfile, deleteProfile, addToWatchList, addToWatchHistory, removeFromWatchList, removeFromWatchHistory };