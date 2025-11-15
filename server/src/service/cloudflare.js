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
    async deleteVideo(fileId)
    {
        try 
        {
            // Validate env configuration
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

    // Generate RTMPS live stream key
    async generateLiveStreamKey(name) 
    {
        try 
        {
            // Validate env configuration
            if(!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_TOKEN) throw new ApiError(500, "Cloudflare credentials not configured");

            // Base url
            const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/live_inputs`;
            
            // Payload
            const payload = { meta: { name }, recording: "automatic" };

            // Header configuration
            const headers = { Authorization:`Bearer ${CLOUDFLARE_TOKEN}`, "Content-Type":"application/json" };

            const response = await axios.post(baseUrl, payload, { headers });
            if(response.status !== 200 || !response.data?.result) throw new ApiError(500, "Failed to create live stream");

            // Get live input data
            const liveInput = response.data.result;

            return { uid:liveInput.uid, streamKey:liveInput.stream_key.value, rtmpsURL:liveInput.rtmps.url };
        } 
        catch(error) 
        {
            console.log("Failed to generate live stream key:", error.message);
            return null;
        }
    }
}

// Instance
const cloudflare = new CloudFlareService();

module.exports = { cloudflare };