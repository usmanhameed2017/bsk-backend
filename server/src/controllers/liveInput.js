const LiveInput = require("../models/liveInput");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// Fetch live stream url
const fetchLiveStreamURL = async (request, response) => {
    try 
    {
        // Fetch
        const liveInputs = await LiveInput.findOne({});
        if(!liveInputs) throw new ApiError(404, "No live streaming url found");

        // Response
        return response.status(200).json(new ApiResponse(200, liveInputs?.streamUrl, "Stream url has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { fetchLiveStreamURL };