const { isValidObjectId } = require("mongoose");
const { emptyArray } = require("../constants");
const Genre = require("../models/genre");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { getCache, deleteCacheByPattern, setCache } = require("../redis/cache");

// Create genre
const createGenre = async (request, response) => {
    try 
    {
        // Get and validate field value
        const { name } = request.body;
        if(!name) throw new ApiError(400, "Genre name is required");

        // Prepare payload
        const payload = { name, createdBy:request.user._id };

        // Create in DB
        const genre = await Genre.create(payload);
        if(!genre) throw new ApiError(400, "Failed to create genre");

        // Delete old cache
        await deleteCacheByPattern("genres*");

        // Response
        return response.status(201).json(new ApiResponse(201, genre, "Genre has been created"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch genre
const fetchGenres = async (request, response) => {
    try 
    {
        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { name:{ $regex:search, $options:"i" } } : {};

        // Build cache key
        const cacheKey = `genres:page=${page}:limit=${limit}:search=${search || "none"}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving genres from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Genres have been fetched"));
        }                 

        // Aggregation
        const aggregation = Genre.aggregate([
            { $match:searchFilter },
            {
                $lookup:{
                    from:"admins",
                    localField:"createdBy",
                    foreignField:"_id",
                    as:"createdBy",
                    pipeline:[
                        { $project:{ username:1 } }
                    ]
                }
            },
            { $unwind:"$createdBy" },
            {
                $addFields:{
                    createdBy:"$createdBy.username"
                }
            },
            { $sort:{ createdAt:-1 } },
            { $project:{ name:1, createdBy:1, createdAt:1 } }
        ]);

        // Execute query
        const genres = await Genre.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(!genres.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No genres found"));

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

// Update genre plan
const updateGenre = async (request, response) => {
    try 
    {
        // SAnitize ID
        const id = request.params.id;
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Get and validate field values
        const { name } = request.body;
        if(!name) throw new ApiError(400, "Genre name is required");

        // Prepare payload
        const payload = { name };

        // Update
        const genre = await Genre.findByIdAndUpdate(id, payload, { new:true }).select("name createdBy").lean();
        if(!genre) throw new ApiError(404, "Genre not found");

        // Delete old cache
        await deleteCacheByPattern("genres*");
        await deleteCacheByPattern(`genre:${id}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, genre, "Genre has been updated"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Delete genre plan
const deleteGenre = async (request, response) => {
    try 
    {
        // Sanitize ID
        const id = request.params.id;
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Delete
        const genre = await Genre.findByIdAndDelete(id).select("name createdBy").lean();
        if(!genre) throw new ApiError(404, "Genre not found");

        // Delete old cache
        await deleteCacheByPattern("genres*");
        await deleteCacheByPattern(`genre:${id}*`);        

        // Response
        return response.status(200).json(new ApiResponse(200, genre, "Genre has been deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createGenre, fetchGenres, updateGenre, deleteGenre };