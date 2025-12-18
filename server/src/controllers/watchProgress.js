const Profile = require("../models/profile");
const Video = require("../models/video");
const WatchProgress = require("../models/watchProgress");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// Save watch progress
const saveWatchProgress = async (request, response) => {
    try 
    {
        const profileId = request.user?.profileId;

        // Get fields and validate
        const { videoId, currentTime, duration, progress } = request.body;
        if(!videoId) throw new ApiError(400, "Video ID is required");
        if(currentTime === undefined) throw new ApiError(400, "Video's current time is required");
        if(duration === undefined) throw new ApiError(400, "Video duration is required");
        if(progress === undefined) throw new ApiError(400, "Video progress is required");

        // Find profile and video
        const [profile, video] = await Promise.all([
            Profile.findById(profileId),
            Video.findById(videoId)
        ]);
        if(!profile) throw new ApiError(404, "Profile not found");
        if(!video) throw new ApiError(404, "Video not found");

        // Check existing watch progress
        const watchProgress = await WatchProgress.findOneAndUpdate(
            { profileId, videoId }, 
            { currentTime:Number(currentTime), duration:Number(duration), progress:Number(progress) },
            { new:true, upsert:true }
        ).select("currentTime duration progress");

        // Response
        return response.status(200).json(new ApiResponse(200, watchProgress, "Watch progress saved"));        
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch watch progress
const fetchWatchProgress = async (request, response) => {
    try 
    {
        const profileId = request.user?.profileId;
        const { videoId } = request.params;
        if(!videoId) throw new ApiError(400, "Video ID is required");

        // Get watch progress
        const watchProgress = await WatchProgress.findOne({ profileId, videoId }).select("currentTime duration progress");
        if(!watchProgress) throw new ApiError(404, "Watch progress not found");

        // Response
        return response.status(200).json(new ApiResponse(200, watchProgress, "Watch progress has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { saveWatchProgress, fetchWatchProgress };