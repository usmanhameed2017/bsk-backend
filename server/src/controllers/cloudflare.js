const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_TOKEN } = process.env;
const axios = require("axios");

// Generate Direct Upload URL
const generateDirectUploadURL = async (request, response) => {
    try 
    {
        // Validate cloudflare credentials
        if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

        console.log("Account ID:", CLOUDFLARE_ACCOUNT_ID);
        console.log("Token length:", CLOUDFLARE_TOKEN.length);

        // Base url
        const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/direct_upload`;

        // Header configuration
        const headers = { Authorization:`Bearer ${CLOUDFLARE_TOKEN}` };

        // Get direct upload url
        const res = await axios.post(baseUrl, { maxDurationSeconds:7200 }, { headers:headers });
        if(!res.data.result) throw new ApiError(500, "Failed to generate direct url");

        // Response
        return response.status(200).json(new ApiResponse(200, { uploadUrl:res.data.result.uploadURL }, "Direct URL has been generated"));
    } 
    catch(error) 
    {
        console.log("Failed to generate cloudflare direct uplaod url", error.message);
        throw error;
    }
};

module.exports = { generateDirectUploadURL };