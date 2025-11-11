import axios from "axios";
import api from "./axios";

// Cloudflare service
class CloudflareService
{
    // Get video direct upload url
    getVideoDirectUploadURL = async () => {
        // Get upload url
        const response = await api.get({ url:"/cloudflare/video/generate-upload-url" });
        const { uploadURL, uid } = response.data;
        return { uploadURL, uid };
    };

    // Upload to cloudflare
    uploadVideo = async (fileURL, uploadURL, onProgress = null) => {
        // Form data instance
        const formData = new FormData();
        formData.append("file", fileURL);

        // Upload to cloudflare
        const uploadResponse = await axios.post(uploadURL, formData, { 
            headers:{ "Content-Type": "multipart/form-data" },
            onUploadProgress:(progressEvent) => {
                if(onProgress) 
                {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    onProgress(percentCompleted);
                }
            }
        });
        return { status:uploadResponse.status }; 
    };
}

// Instance
export const cloudflare = new CloudflareService();