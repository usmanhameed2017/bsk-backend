const { isValidObjectId } = require("mongoose");
const Admin = require("../models/admin");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { deleteCacheByPattern, setCache, getCache } = require("../redis/cache");

// Create admin
const createAdmin = async (request, response) => {
    try 
    {
        // Validate fields
        const { username, password } = request.body;
        if(!username) throw new ApiError(400, "Username is required");
        if(!password) throw new ApiError(400, "Password is required");

        // Validate password length
        if(password.length < 6) throw new ApiError(400, "Password must be at least 6 characters long");

        // Create
        const admin = await Admin.create({ username, password });
        if(!admin) throw new ApiError(400, "Failed to create an admin");

        // Prepare payload
        const payload = { _id:admin._id, username:admin.username };

        // Delete old cache
        await deleteCacheByPattern("admins*");

        // Response
        return response.status(201).json(new ApiResponse(201, payload, "Admin has been created"));        
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch all admins
const fetchAllAdmins = async (request, response) => {
    try 
    {
        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { username:{ $regex:search, $options:"i" } } : {};

        // Build cache key
        const cacheKey = `admins:page=${page}:limit=${limit}:search=${search || "none"}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving admins from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Admins have been fetched"));
        }         


        // Aggregation
        const aggregation = Admin.aggregate([
            { $match:searchFilter },
            { $project:{ password:0 } },
            { $sort:{ createdAt:-1 } }
        ]);

        // Execute query
        const admins = await Admin.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(admins.docs.length <= 0) throw new ApiError(404, "Admin not found");

        // Set cache
        await setCache(cacheKey, admins);

        // Response
        return response.status(200).json(new ApiResponse(200, admins, "Admins have been fetched"));        
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch single admin
const fetchSingleAdmin = async (request, response) => {
    try 
    {
        // Validate ID
        const id = request.params.id || null;
        if(!id) throw new ApiError(404, "Admin ID is missing");
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");
        
        // Build cache key
        const cacheKey = `admin:${id}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving single admin from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Admin has been fetched"));
        }         

        // Fetch
        const admin = await Admin.findById(id).select("-password");
        if(!admin) throw new ApiError(404, "Admin not found");

        // Set cache
        await setCache(cacheKey, admin);

        // Response
        return response.status(200).json(new ApiResponse(200, admin, "Admin has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }    
};

// Update admin
const updateAdmin = async (request, response) => {
    try 
    {
        // Validate ID
        const id = request.params.id || null;
        if(!id) throw new ApiError(404, "Admin ID is missing");
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Get username
        const { username } = request.body;
        if(!username) throw new ApiError(400, "Username is required");

        // Validate password length
        if(request.body.password && request.body.password?.length < 6) throw new ApiError(400, "Password must be at least 6 characters long"); 

        // Find admin
        const admin = await Admin.findById(id);
        if(!admin) throw new ApiError(404, "Admin not found");

        // Update in db with save technique to hash password
        Object.keys(request.body).forEach(key => {
            admin[key] = request.body[key]; 
        });
        await admin.save();

        // Prepare payload
        const payload = { _id:admin._id, username:admin.username };

        // Delete old cache
        await deleteCacheByPattern("admins*");
        await deleteCacheByPattern(`admin:${id}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, payload, "Admin updated"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Delete admin
const deleteAdmin = async (request, response) => {
    try 
    {
        // Validate ID
        const id = request.params.id || null;
        if(!id) throw new ApiError(404, "Admin ID is missing");
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Delete in db
        const admin = await Admin.findByIdAndDelete(id).select("-password");
        if(!admin) throw new ApiError(404, "Admin not found");

        // Delete old cache
        await deleteCacheByPattern("admins*");
        await deleteCacheByPattern(`admin:${id}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, admin, "Admin deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createAdmin, fetchAllAdmins, fetchSingleAdmin, updateAdmin, deleteAdmin };