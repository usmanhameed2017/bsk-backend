// Backend URL
export const backendURL = import.meta.env.VITE_BACKEND_URL;

export const webLogo = import.meta.env.VITE_WEB_LOGO;

// Allowed image type
export const allowedImageTypes = ["image/png", "image/jpg", "image/jpeg", "image/webp", "image/gif"];

// Check if array have some data
export const isArrayHaveData = (arrayData) => {
    if(arrayData && Array.isArray(arrayData) && arrayData?.length > 0) return true;
    return false
};