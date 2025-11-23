const ApiError = require("../utils/ApiError");
const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_TOKEN } = process.env;
const axios = require("axios");

// Cloudflare service
class CloudFlareService 
{
    // Generate direct upload
    async generateVideoDirectUploadURL(fileName, fileSize)
    {
        try 
        {
            // Validate env configuration
            if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

            // Cloudflare Tus endpoint
            const baseURL = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream?direct_user=true`;

            // Metadata must be base64 encoded
            const metadata = `name ${Buffer.from(fileName).toString("base64")},creator ${Buffer.from("Usman Hameed").toString("base64")}`;

            // Header configuration
            const headers = {
                Authorization: `Bearer ${CLOUDFLARE_TOKEN}`,
                "Tus-Resumable": "1.0.0",
                "Upload-Length": fileSize,
                "Upload-Metadata": metadata,
            };

            // Initiate Tus upload session
            const response = await axios.post(baseURL, null, { headers:headers, validateStatus:null });

            // Validate tus upload session creation
            if(response.status !== 201 || !response.headers.location) throw new ApiError(500, "Failed to initiate Tus upload session");

            // Response
            return { uploadURL:response.headers["location"], uid:response.headers["stream-media-id"] };         
        } 
        catch(error) 
        {
            console.log("Failed to get upload URL from cloudflare:", error.message);
            return null;
        }
    }

    // Delete video from cloudflare
    async deleteVideo(videoId)
    {
        try 
        {
            // Validate env configuration
            if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

            // Base url
            const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/${videoId}`;      

            // Header configuration
            const headers = { Authorization:`Bearer ${CLOUDFLARE_TOKEN}` };

            // Delete video
            if(videoId) await axios.delete(baseUrl, { headers:headers });
            return true;        
        } 
        catch(error) 
        {
            console.log("Failed to delete video from cloudflare:", error.message);
            return false;
        }
    }

    // Generate RTMPS live stream key
    async generateLiveStreamKey() 
    {
        try 
        {
            // Base url
            const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/live_inputs`;

            // Headers configuration
            const headers = { 'Authorization': `Bearer ${CLOUDFLARE_TOKEN}`, 'Content-Type': 'application/json' };

            // Get live inputs
            const response = await axios.post(baseUrl, null, { headers:headers });
            return response.data.result;
        } 
        catch(error) 
        {
            console.error('Error creating live input:', error.message);
        }
    }

    // Delete live input from cloudflare
    async deleteLiveInput(liveInputId)
    {
        try 
        {
            // Validate env configuration
            if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

            // Base url
            const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/live_inputs/${liveInputId}`;      

            // Header configuration
            const headers = { Authorization:`Bearer ${CLOUDFLARE_TOKEN}` };

            // Delete live input
            if(liveInputId) await axios.delete(baseUrl, { headers:headers });
            return true;        
        } 
        catch(error) 
        {
            console.log("Failed to delete live input from cloudflare:", error.message);
            return false;
        }
    }    

    // Generate Cloudflare Image Direct Upload URL
    async generateImageDirectUploadURL()
    {
        try 
        {
            // Validate env configuration
            if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

            // Base url
            const url = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/images/v2/direct_upload`;

            // Header configuration
            const headers = { Authorization: `Bearer ${CLOUDFLARE_TOKEN}` };

            // Get direct upload url
            const response = await axios.post(url, null, { headers });

            // Validate
            if(!response.data?.success) throw new ApiError(500, "Failed to generate image upload URL");

            // Return payload
            return { uploadURL:response.data.result.uploadURL, id:response.data.result.id };
        } 
        catch(error) 
        {
            console.log("Failed to generate image upload URL:", error.message);
            return null;
        }
    }

    // Delete image from cloudflare
    async deleteImage(imageId)
    {
        try 
        {
            // Validate env configuration
            if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

            // Base url
            const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/images/v1/${imageId}`;      

            // Header configuration
            const headers = { Authorization:`Bearer ${CLOUDFLARE_TOKEN}` };

            // Delete image
            if(imageId) await axios.delete(baseUrl, { headers:headers });
            return true;        
        } 
        catch(error) 
        {
            console.log("Failed to delete image from cloudflare:", error.message);
            return false;
        }
    }
}

// Instance
const cloudflare = new CloudFlareService();

module.exports = { cloudflare };