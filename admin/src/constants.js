// Backend URL
export const backendURL = import.meta.env.VITE_BACKEND_URL;

// Web logo
export const webLogo = import.meta.env.VITE_WEB_LOGO;

// Cloudflare customer code
export const customerCode = import.meta.env.VITE_CUSTOMER_CODE;

// Allowed image type
export const allowedImageTypes = ["image/png", "image/jpg", "image/jpeg", "image/webp", "image/gif"];

// Check if array have some data
export const isArrayHaveData = (arrayData) => {
    if(arrayData && Array.isArray(arrayData) && arrayData?.length > 0) return true;
    return false
};

// Video categories
export const categories = ["Movie", "TV-Show", "Documentary", "Short-Film"];

// Video genres
export const genres = ["Action", "Comedy", "Drama", "Romance", "Thriller", "Crime", "Horror", "Sci-Fi", "Animation", "Adventure", "Fantasy", "Mystery"];

// Month counts
export const monthCounts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

// Video age ratings
export const ageRatings = ["G", "PG", "PG-13", "R", "18+"];