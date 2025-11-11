const { emptyArray } = require("../constants");
const Subscription = require("../models/subscription");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// Create subscription plan
const createSubscription = async (request, response) => {
    try 
    {
        // Get and validate field values
        const { name, description, monthCount = 1, price } = request.body;
        if(!name) throw new ApiError(400, "Subscription name is required");
        if(!price) throw new ApiError(400, "Subscription price is required");

        // Create in DB
        const subscription = await Subscription.create({ name, description, monthCount:Number(monthCount), price:Number(price) });
        if(!subscription) throw new ApiError(400, "Failed to create subscription plan");

        // Response
        return response.status(201).json(new ApiResponse(201, subscription, "Subscription plan has been created"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch subscription plan
const fetchSubscriptions = async (request, response) => {
    try 
    {
        // Fetch
        const subscriptions = await Subscription.find().select("name description monthCount price");
        if(!subscriptions.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No subscriptions avaialble"));

        // Response
        return response.status(200).json(new ApiResponse(200, subscriptions, "Subscription plans have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createSubscription, fetchSubscriptions };