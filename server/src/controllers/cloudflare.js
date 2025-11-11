const { cloudflare } = require("../service/cloudflare");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");


// Generate Direct Upload URL
const generateVideoDirectUploadURL = async (request, response) => {
    try 
    {
        // Get upload URL
        const result = await cloudflare.generateVideoDirectUploadURL();
        if(!result) throw new ApiError(400, "Failed to generate upload URL from cloudflare");

        // Response
        return response.status(200).json(new ApiResponse(200, result, "Direct URL has been generated"));
    }
    catch(error) 
    {
        throw error;
    }
};

module.exports = { generateVideoDirectUploadURL };