import axios from "axios";
import api from "./axios";

// Cloudflare service
class CloudflareService
{
    // Get video direct upload url
    getVideoDirectUploadURL = async (file) => {
        // Get upload url
        const metadataPayload = { fileName:file.name, fileSize:file.size };
        const response = await api.post({ url: "/cloudflare/video/generate-upload-url", payload:metadataPayload, enableSuccessMessage:false });
        const { uploadURL, uid } = response.data;
        return { uploadURL, uid };
    };

    // Upload small sized video to cloudflare
    uploadVideo = async (file, uploadURL, onProgress = null) => {
        // Form data instance
        const formData = new FormData();
        formData.append("file", file);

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

    // Upload image to cloudflare
    uploadImage = async (file, uploadURL, onProgress = null) => {
        // Form data instance
        const formData = new FormData();
        formData.append("file", file);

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
        return { status:uploadResponse.status, id:uploadResponse.data?.result?.id || null,  result:uploadResponse.data?.result || null };
    };    
}

// Instance
export const cloudflare = new CloudflareService();