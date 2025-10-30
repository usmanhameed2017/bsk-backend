const Video = require("../models/video");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { isValidObjectId } = require("mongoose");

// Create video
const createVideo = async (request, response) => {
    try 
    {
        // Sanitize required fields
        const { title, video } = request.body;
        if(!title) throw new ApiError(400, "Video title is required");
        if(!video?.url) throw new ApiError(400, "Video url is required");

        // Uploaded by logged-in admin
        request.body.uploadedBy = request.user?._id || null;

        // Insert to db
        const result = await Video.create(request.body);

        // Creation check with minimal data
        const payload = await Video.findById(result._id).select("-viewedBy -likedBy -dislikedBy -commentedBy");
        if(!payload) throw new ApiError(400, "Failed to create video");

        // Response
        return response.status(201).json(new ApiResponse(201, payload, "Video uploaded"));        
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createVideo };