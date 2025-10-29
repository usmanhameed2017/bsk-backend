const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// Signup with email
const signupWithEmail = async (request, response) => {
    const { uid, email } = request.body;
    if(!uid) throw new ApiError(400, "Firebase ID is missing");
    if(!email) throw new ApiError(400, "Email is required"); 

    try 
    {
        // Create user
        const user = await User.create({ uid:uid, email:email });
        if(!user) throw new ApiError(400, "Failed to create user");

        // Prepare payload with
        const payload = await User.findById(user._id).select("subscription role profiles isVerified createdAt");
        return response.status(201).json(new ApiResponse(201, payload, "User created"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// Signup with phone no
const signupWithPhone = async (request, response) => {
    const { uid, contact } = request.body;
    if(!uid) throw new ApiError(400, "Firebase ID is missing");
    if(!contact) throw new ApiError(400, "Contact no is required"); 

    try 
    {
        // Create user
        const user = await User.create({ uid:uid, contact:contact });
        if(!user) throw new ApiError(400, "Failed to create user");

        // Prepare payload with
        const payload = await User.findById(user._id).select("subscription role profiles isVerified createdAt");
        return response.status(201).json(new ApiResponse(201, payload, "User created"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// User login
const userLogin = async (request, response) => {
    const { uid } = request.body;
    if(!uid) throw new ApiError(400, "Firebase ID is missing");
    try 
    {
        // Find user
        const user = await User.aggregate([
            { $match:{ uid:uid } },
            {
                $lookup:{
                    from:"profiles",
                    localField:"profiles",
                    foreignField:"_id",
                    as:"profiles",
                    pipeline:[
                        { $project:{ name:1, avatar:1 } }
                    ]
                }
            },
            { $project:{ _id:0, subscription:1, role:1, profiles:1, isVerified:1 } }
        ]);

        // Validate user existence
        if(user.length <= 0) throw new ApiError(404, "User not found");
        return response.status(200).json(new ApiResponse(200, user[0], "User fetched"));
    } 
    catch (error) 
    {
        throw error;
    }
};

module.exports = { signupWithEmail, signupWithPhone, userLogin };