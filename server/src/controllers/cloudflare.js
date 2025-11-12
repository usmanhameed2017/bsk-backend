const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_TOKEN } = process.env;
const axios = require("axios");

const generateVideoDirectUploadURL = async (request, response) => {
    try 
    {
        // Validate env configuration
        if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

        // File size
        const fileSize = Number(request.body.fileSize);
        if (!fileSize || fileSize <= 0) throw new ApiError(400, "Invalid file size");

        // File name
        const fileName = request.body.fileName || "video.mp4";

        // Cloudflare Tus endpoint
        const baseURL = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream?direct_user=true`;

        // Metadata must be base64 encoded
        const metadata = `filename ${Buffer.from(fileName).toString("base64")}`;

        // Header configuration
        const headers = {
            Authorization: `Bearer ${CLOUDFLARE_TOKEN}`,
            "Tus-Resumable": "1.0.0",
            "Upload-Length": fileSize,
            "Upload-Metadata": metadata,
        };

        // Initiate Tus upload session
        const res = await axios.post(baseURL, null, { headers:headers, validateStatus:null });

        // Validate tus upload session creation
        if(res.status !== 201 || !res.headers.location) throw new ApiError(500, "Failed to initiate Tus upload session");
        
        // Prepare payload
        const payload = {
            uploadURL: res.headers["location"],
            uid: res.headers["stream-media-id"]
        };

        // Response
        return response.status(200).json(new ApiResponse(200, payload, "Tus upload URL generated"));
    } 
    catch (error) 
    {
        console.error(error.response?.data || error.message);
        throw new ApiError(500, error.message);
    }
};

module.exports = { generateVideoDirectUploadURL };