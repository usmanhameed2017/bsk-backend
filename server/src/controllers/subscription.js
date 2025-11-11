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

        // Prepare payload
        const payload = { name, description, monthCount:Number(monthCount), price:Number(price) };

        // Create in DB
        const subscription = await Subscription.create(payload);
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

// Update subscription plan
const updateSubscription = async (request, response) => {
    try 
    {
        // Get ID
        const id = request.params.id;

        // Get and validate field values
        const { name, description, monthCount = 1, price } = request.body;
        if(!name) throw new ApiError(400, "Subscription name is required");
        if(!price) throw new ApiError(400, "Subscription price is required");

        // Prepare payload
        const payload = { name, description, monthCount:Number(monthCount), price:Number(price) };

        // Update
        const subscription = await Subscription.findByIdAndUpdate(id, payload, { new:true }).select("name description monthCount price").lean();
        if(!subscription) throw new ApiError(404, "Subscription not found");

        // Response
        return response.status(200).json(new ApiResponse(200, subscription, "Subscription plans has been updated"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Delete subscription plan
const deleteSubscription = async (request, response) => {
    try 
    {
        // Get ID
        const id = request.params.id;

        // Delete
        const subscription = await Subscription.findByIdAndDelete(id).select("name description monthCount price").lean();
        if(!subscription) throw new ApiError(404, "Subscription not found");

        // Response
        return response.status(200).json(new ApiResponse(200, subscription, "Subscription plans has been deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createSubscription, fetchSubscriptions, updateSubscription, deleteSubscription };