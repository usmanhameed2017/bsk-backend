import axios from "axios";

// Upload to cloudflare
export const uploadToCloudflare = async (fileURL, uploadURL, onProgress = null) => {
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