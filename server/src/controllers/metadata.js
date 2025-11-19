const { emptyArray } = require("../constants");
const Category = require("../models/category");
const Genre = require("../models/genre");
const Subscription = require("../models/subscription");
const { getCache, setCache } = require("../redis/cache");
const ApiResponse = require("../utils/ApiResponse");

// Get subscription plan
const getSubscriptions = async (request, response) => {
    try 
    {
        // Build cache key
        const cacheKey = `subscriptions:metadata`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving subscriptions metadata from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Subscription plans have been fetched"));
        } 

        // Fetch
        const subscriptions = await Subscription.find().select("name description monthCount price").lean();
        if(!subscriptions.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No subscriptions avaialble"));

        // Set cache
        await setCache(cacheKey, subscriptions);

        // Response
        return response.status(200).json(new ApiResponse(200, subscriptions, "Subscription plans have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Get categories
const getCategories = async (request, response) => {
    try 
    {
        // Build cache key
        const cacheKey = `categories:metadata`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving categories metadata from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Categories have been fetched"));
        } 

        // Fetch
        const categories = await Category.find().select("name").lean();
        if(!categories.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No categories avaialble"));

        // Set cache
        await setCache(cacheKey, categories);       

        // Response
        return response.status(200).json(new ApiResponse(200, categories, "Categories have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Get genres
const getGenres = async (request, response) => {
    try 
    {
        // Build cache key
        const cacheKey = `genres:metadata`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving genres metadata from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Genres have been fetched"));
        } 

        // Fetch
        const genres = await Genre.find().select("-_id name").lean();
        if(!genres.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No genres avaialble"));

        // Set cache
        await setCache(cacheKey, genres);       

        // Response
        return response.status(200).json(new ApiResponse(200, genres, "Genres have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { getSubscriptions, getCategories, getGenres };