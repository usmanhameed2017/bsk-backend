const { isValidObjectId } = require("mongoose");
const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { deleteCacheByPattern, getCache, setCache } = require("../redis/cache");
const { emptyArray } = require("../constants");
const EventAccess = require("../models/eventAccess");

// Create user
const createUser = async (request, response) => {
    const { name, email, password } = request.body;
    if(!name?.trim()) throw new ApiError(400, "Name is required");
    if(!email?.trim()) throw new ApiError(400, "Email is required");
    if(!password?.trim()) throw new ApiError(400, "Password is required");

    try 
    {
        // Find user with email
        const isEmailExist = await User.getUser(email);
        if(isEmailExist) throw new ApiError(400, "This email is already taken");

        // Password validation
        if(password?.trim()?.length < 8) throw new ApiError(400, "Password must be at least 8 characters long");

        // Create in db
        const user = await User.create(request.body);
        if(!user) throw new ApiError(400, "Failed to create a user");

        // Exclude password
        const payload = user.toObject();
        delete payload.password;

        // Delete old cache
        await deleteCacheByPattern("users*");

        // Response
        return response.status(201).json(new ApiResponse(201, payload, "User created"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch all users
const fetchAllUser = async (request, response) => {   
    try 
    {
        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { $or:[{ name:{ $regex:search, $options:"i" } }, { email:{ $regex:search, $options:"i" } }]} : {};

        // Build cache key
        const cacheKey = `users:page=${page}:limit=${limit}:search=${search || "none"}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving users from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Users have been fetched"));
        }         

        // Aggregation
        const aggregation = User.aggregate([
            { $match:searchFilter },
            { 
                $addFields:{
                    totalProfiles:{ $size:"$profiles" }
                } 
            },
            { $project:{ profiles:0 } },
            { $sort:{ createdAt:-1 } }
        ]);

        // Execute query
        const users = await User.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(!users.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No user data available"));

        // Set cache
        await setCache(cacheKey, users);

        // Response
        return response.status(200).json(new ApiResponse(200, users, "Users have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch single user
const fetchSingleUser = async (request, response) => {
    const id = request.params.id || null;
    if(!id) throw new ApiError(404, "User ID is missing");
    if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");
    
    try 
    {
        // Build cache key
        const cacheKey = `user:${id}`;
        const cachedData = await getCache(cacheKey);   
        if(cachedData)
        {
            console.log("Serving single user from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "User fetched"));
        }        

        const user = await User.findById(id);
        if(!user) throw new ApiError(404, "User not found");

        // Set cache
        await setCache(cacheKey, user);

        // Response
        return response.status(200).json(new ApiResponse(200, user, "User fetched"));
    } 
    catch(error) 
    {
        throw error;
    }    
};

// Delete user
const deleteUser = async (request, response) => {
    const id = request.params.id || null;
    if(!id) throw new ApiError(404, "User ID is missing");
    if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

    try 
    {
        // Delete in db
        const user = await User.findByIdAndDelete(id).select("uid email contact profiles");
        if(!user) throw new ApiError(404, "User not found");

        // Delete old cache
        await deleteCacheByPattern("users*");
        await deleteCacheByPattern(`user:${id}*`);
        await deleteCacheByPattern(`user:${user.uid}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, user, "User deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Reset email
const resetEmail = async (request, response) => {
    try 
    {
        const { uid } = request.params;
        const { email } = request.body;
        if(!uid) throw new ApiError(400, "Firebase ID is missing"); 
        if(!email) throw new ApiError(400, "Email is required");    

        // Find user
        const user = await User.findOneAndUpdate({ uid:uid }, { email:email }, { new:true }).select("uid email").lean();
        if(!user) throw new ApiError(404, "User not found");

        // Delete old cache
        await deleteCacheByPattern("users*");
        await deleteCacheByPattern(`user:${user._id}*`);
        await deleteCacheByPattern(`user:${uid}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, user, "Email has been reset"));
    } 
    catch(error) 
    {
        throw error;
    }
};

const fetchMyEvents = async (request, response) => {
    try 
    {
        const { uid } = request.params;
        if(!uid) throw new ApiError(400, "Firebase ID is missing");

        // Find user
        const user = await User.findOne({ uid:uid }).select("uid").lean();
        if(!user) throw new ApiError(404, "User not found! Invalid Firebase ID");

        // Fetch events
        const myEvents = await EventAccess.aggregate([
            { $match:{ userId:user._id } },
            {
                $lookup:{
                    from:"events",
                    localField:"eventId",
                    foreignField:"_id",
                    as:"events",
                    pipeline:[
                        { $project:{ _id:0, name:1, description:1, price:1, isLive:1, thumbnail:1, startDate:1, streamUrl:"$stream.streamUrl" } }
                    ]
                }
            },
            { $unwind:"$events" },
            {
                $replaceRoot: { newRoot: "$events" }
            },           
        ]);

        // Response
        return response.status(200).json(new ApiResponse(200, myEvents, "Events has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createUser, fetchAllUser, fetchSingleUser, deleteUser, resetEmail, fetchMyEvents };