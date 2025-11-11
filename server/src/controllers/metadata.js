const { emptyArray } = require("../constants");
const Category = require("../models/category");
const Genre = require("../models/genre");
const Subscription = require("../models/subscription");
const ApiResponse = require("../utils/ApiResponse");

// Get subscription plan
const getSubscriptions = async (request, response) => {
    try 
    {
        // Fetch
        const subscriptions = await Subscription.find().select("name description monthCount price").lean();
        if(!subscriptions.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No subscriptions avaialble"));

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
        // Fetch
        const categories = await Category.find().select("name").lean();
        if(!categories.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No categories avaialble"));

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
        // Fetch
        const genres = await Genre.find().select("-_id name").lean();
        if(!genres.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No genres avaialble"));

        // Response
        return response.status(200).json(new ApiResponse(200, genres, "Genres have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { getSubscriptions, getCategories, getGenres };