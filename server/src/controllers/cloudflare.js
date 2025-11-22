const LiveInput = require("../models/liveInput");
const { deleteCacheByPattern } = require("../redis/cache");
const { cloudflare } = require("../service/cloudflare");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// Generate direct tus resumable link
const generateVideoDirectUploadURL = async (request, response) => {
    try 
    {
        const fileName = request.body.fileName || "video.mp4";   
        const fileSize = Number(request.body.fileSize);
        if (!fileSize || fileSize <= 0) throw new ApiError(400, "Invalid file size");

        // Generate link
        const { uploadURL, uid } = await cloudflare.generateVideoDirectUploadURL(fileName, fileSize);
        if(!uploadURL) throw new ApiError(500, "Failed to generate upload URL");
        if(!uid) throw new ApiError(500, "Failed to generate video ID");

        // Response
        return response.status(200).json(new ApiResponse(200, { uploadURL, uid }, "Tus upload URL generated"));
    } 
    catch (error)
    {
        console.error(error.response?.data || error.message);
        throw new ApiError(500, error.message);
    }
};

// Generate live stream key for RTMPS
const generateLiveStreamKey = async (request, response) => {
    try 
    {
        const { title = "Live Stream" } = request.body;

        // Find live inputs
        const liveInputs = await LiveInput.findOne();
        if(liveInputs) return response.status(200).json(new ApiResponse(200, liveInputs, "Live stream key has been fetched"));

        // Generate live stream key from Cloudflare
        const liveData = await cloudflare.generateLiveStreamKey(title);
        if(!liveData) throw new ApiError(500, "Failed to generate live stream key");

        // Prepare payload
        const payload = { 
            uid: liveData.uid, 
            rtmps: liveData.rtmps, 
            playback: liveData.rtmpsPlayback,
            webRTC: {
                publishUrl: liveData.webRTC.url,
                playUrl: liveData.webRTCPlayback.url
            },
            streamUrl:`https://customer-${process.env.CUSTOMER_CODE}.cloudflarestream.com/${liveData.uid}/manifest/video.m3u8`
        };
        
        // Save in db
        await LiveInput.create(payload);

        // Delete old cache
        await deleteCacheByPattern("liveInputs*");

        // Response
        return response.status(200).json(new ApiResponse(200, liveData, "Live stream key generated"));
    } 
    catch(error) 
    {
        console.error(error.response?.data || error.message);
        throw new ApiError(500, error.message);
    }
};

// Generate direct upload url for image
const generateImageDirectUploadURL = async (request, response) => {
    try 
    {
        // Generate link
        const data = await cloudflare.generateImageDirectUploadURL();
        if(!data) throw new ApiError(500, "Failed to generate upload URL");

        const { uploadURL, id } = data;
        if(!uploadURL) throw new ApiError(500, "Upload URL missing");
        if(!id) throw new ApiError(500, "Image ID missing");

        // Response
        return response.status(200).json(new ApiResponse(200, { uploadURL, id }, "Image upload URL generated"));
    } 
    catch (error)
    {
        console.error(error.response?.data || error.message);
        throw new ApiError(500, error.message);
    }
};


module.exports = { generateVideoDirectUploadURL, generateLiveStreamKey, generateImageDirectUploadURL };