const { emptyArray } = require("../constants");
const Subscription = require("../models/subscription");
const { setCache, deleteCache, getCache, deleteCacheByPattern } = require("../redis/cache");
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
        const payload = { name, description, monthCount:Number(monthCount), price:Number(price), createdBy:request.user._id };

        // Create in DB
        const subscription = await Subscription.create(payload);
        if(!subscription) throw new ApiError(400, "Failed to create subscription plan");

        // Delete old cache
        await deleteCache(`subscription*`);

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
        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { name:{ $regex:search, $options:"i" } } : {};

        // Build cache key
        const cacheKey = `subscriptions:page=${page}:limit=${limit}:search=${search || "none"}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving subscriptions from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Subscriptions have been fetched"));
        }         

        // Aggregation
        const aggregation = Subscription.aggregate([
            { $match:searchFilter },
            { $sort:{ createdAt:-1 } },
            { $project:{ name:1, description:1, monthCount:1, price:1 } },
        ]);

        // Execute query
        const subscriptions = await Subscription.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(subscriptions.docs.length <= 0) return response.status(200).json(new ApiResponse(200, emptyArray, "No subscriptions found"));

        // Set cache
        await setCache(cacheKey, subscriptions);

        // Response
        return response.status(200).json(new ApiResponse(200, subscriptions, "Subscriptions have been fetched"));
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

        // Delete old cache
        await deleteCacheByPattern(`subscription*`);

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

        // Delete old cache
        await deleteCacheByPattern(`subscription*`);        

        // Response
        return response.status(200).json(new ApiResponse(200, subscription, "Subscription plans has been deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createSubscription, fetchSubscriptions, updateSubscription, deleteSubscription };