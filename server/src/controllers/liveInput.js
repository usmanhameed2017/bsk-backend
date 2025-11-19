const LiveInput = require("../models/liveInput");
const { getCache, setCache } = require("../redis/cache");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// Fetch live stream url
const fetchLiveStreamURL = async (request, response) => {
    try 
    {
        // Build cache key
        const cacheKey = `liveInputs`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving live inputs from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Stream url has been fetched"));
        } 

        // Fetch
        const liveInputs = await LiveInput.findOne({});
        if(!liveInputs) throw new ApiError(404, "No live streaming url found");

        // Set cache
        await setCache(cacheKey, liveInputs?.streamUrl);

        // Response
        return response.status(200).json(new ApiResponse(200, liveInputs?.streamUrl, "Stream url has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { fetchLiveStreamURL };