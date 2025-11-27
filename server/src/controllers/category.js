const { isValidObjectId } = require("mongoose");
const { emptyArray } = require("../constants");
const Category = require("../models/category");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { deleteCacheByPattern, getCache, setCache } = require("../redis/cache");

// Create category plan
const createCategory = async (request, response) => {
    try 
    {
        // Get and validate field value
        const { name } = request.body;
        if(!name) throw new ApiError(400, "Category name is required");

        // Prepare payload
        const payload = { name, createdBy:request.user._id };

        // Create in DB
        const category = await Category.create(payload);
        const createCategory = await Category.findById(category._id).populate("createdBy", "username").lean();
        if(!createCategory) throw new ApiError(400, "Failed to create category");

        // Delete old cache
        await deleteCacheByPattern("categories*");

        // Response
        return response.status(201).json(new ApiResponse(201, { ...createCategory, createdBy:createCategory?.createdBy?.username }, "Category has been created"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch category plan
const fetchCategories = async (request, response) => {
    try 
    {
        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { name:{ $regex:search, $options:"i" } } : {};

        // Build cache key
        const cacheKey = `categories:page=${page}:limit=${limit}:search=${search || "none"}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving categories from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Categories have been fetched"));
        }                 

        // Aggregation
        const aggregation = Category.aggregate([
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
        const categories = await Category.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(!categories.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No categories found"));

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

// Update category plan
const updateCategory = async (request, response) => {
    try 
    {
        // Get ID
        const id = request.params.id;
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Get and validate field values
        const { name } = request.body;
        if(!name) throw new ApiError(400, "Category name is required");

        // Prepare payload
        const payload = { name };

        // Update
        const category = await Category.findByIdAndUpdate(id, payload, { new:true }).select("name createdBy").lean();
        if(!category) throw new ApiError(404, "Category not found");

        // Delete old cache
        await deleteCacheByPattern(`categories*`);
        await deleteCacheByPattern(`category:${id}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, category, "Category has been updated"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Delete category plan
const deleteCategory = async (request, response) => {
    try 
    {
        // Get ID
        const id = request.params.id;
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Delete
        const category = await Category.findByIdAndDelete(id).select("name createdBy").lean();
        if(!category) throw new ApiError(404, "Category not found");

        // Delete old cache
        await deleteCacheByPattern(`categories*`);
        await deleteCacheByPattern(`category:${id}*`);        

        // Response
        return response.status(200).json(new ApiResponse(200, category, "Category has been deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createCategory, fetchCategories, updateCategory, deleteCategory };