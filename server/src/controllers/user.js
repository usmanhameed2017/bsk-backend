const { isValidObjectId } = require("mongoose");
const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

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
        if(users.docs.length <= 0) throw new ApiError(404, "Users not found");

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
        const user = await User.findById(id);
        if(!user) throw new ApiError(404, "User not found");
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
        const user = await User.findByIdAndDelete(id).select("email contact profiles");
        if(!user) throw new ApiError(404, "User not found");
        return response.status(200).json(new ApiResponse(200, user, "User deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createUser, fetchAllUser, fetchSingleUser, deleteUser };