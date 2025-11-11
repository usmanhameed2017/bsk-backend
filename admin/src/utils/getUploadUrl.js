import api from "../service/axios";

export const getUploadURL = async () => {
    // Get upload url
    const response = await api.get({ url:"/cloudflare/video/generate-upload-url" });
    const { uploadURL, uid } = response.data;
    return { uploadURL, uid };
};