const ApiError = require("../utils/ApiError");
const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_TOKEN } = process.env;
const axios = require("axios");

// Cloudflare service
class CloudFlareService 
{
    // Generate direct upload
    async generateDirectUploadURL()
    {
        try 
        {
            // Validate cloudflare credentials
            if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

            // Base url
            const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/direct_upload`;

            // Header configuration
            const headers = { Authorization:`Bearer ${CLOUDFLARE_TOKEN}` };

            // Get direct upload url
            const response = await axios.post(baseUrl, { maxDurationSeconds:7200 }, { headers:headers });
            if(!response?.data?.result) throw new ApiError(500, "Failed to generate direct url");
            
            // Response
            return response?.data?.result;            
        } 
        catch(error) 
        {
            console.log("Failed to get upload URL from cloudflare:", error.message);
            return null;
        }
    }

    // Delete from cloudflare
    async deleteFromCloudflare(fileId)
    {
        try 
        {
            // Validate cloudflare credentials
            if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

            // Base url
            const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/${fileId}`;      

            // Header configuration
            const headers = { Authorization:`Bearer ${CLOUDFLARE_TOKEN}` };

            // Delete file
            await axios.delete(baseUrl, { headers:headers });
            return true;        
        } 
        catch(error) 
        {
            console.log("Failed to delete file from cloudflare:", error.message);
            return false;
        }
    }
}

// Instance
const cloudflare = new CloudFlareService();

module.exports = { cloudflare };