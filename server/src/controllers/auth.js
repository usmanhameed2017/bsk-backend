const { isValidObjectId } = require("mongoose");
const Profile = require("../models/profile");
const User = require("../models/user");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const jwt = require("../service/jwt");
const { ACCESS_TOKEN_SECRET1, ACCESS_TOKEN_SECRET2 } = process.env;
const { cookieOptions } = require("../config");
const Admin = require("../models/admin");
const generateCode = require("../utils/generateCode");
const Otp = require("../models/otp");
const fs = require("fs");
const path = require("path");
const sendEmail = require("../service/mailer");
const { getAccessToken } = require("../utils/getAccessToken");
const { deleteCacheByPattern, setCache, getCache } = require("../redis/cache");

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

        // Delete old cache
        await deleteCacheByPattern("users*");

        // Response
        return response.status(201).json(new ApiResponse(201, payload, "User created"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// Verify email
const verifyEmail = async (request, response) => {
    try 
    {
        const { uid, email } = request.params;

        // Validate and update
        const user = await User.findOneAndUpdate({ uid:uid, email:email }, { $set:{ "isVerified.email":true } }, { new:true });
        if(!user) throw new ApiError(400, "Invalid firebase ID or email address");

        // Prepare payload
        const payload = { uid, email, isVerified:user.isVerified };

        // Delete old cache
        await deleteCacheByPattern("users*");
        await deleteCacheByPattern(`user:${user._id}*`);       

        // Response
        return response.status(200).json(new ApiResponse(200, payload, "Email has been verified"));
    } 
    catch(error) 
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

        // Delete old cache
        await deleteCacheByPattern("users*");
        
        // Response
        return response.status(201).json(new ApiResponse(201, payload, "User created"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// Verify phone
const verifyPhone = async (request, response) => {
    try 
    {
        const { uid, contact } = request.params;

        // Validate and update
        const user = await User.findOneAndUpdate({ uid:uid, contact:contact }, { $set:{ "isVerified.phone":true } }, { new:true });
        if(!user) throw new ApiError(400, "Invalid firebase ID or contact number");

        // Prepare payload
        const payload = { uid, contact, isVerified:user.isVerified };

        // Delete old cache
        await deleteCacheByPattern("users*");
        await deleteCacheByPattern(`user:${user._id}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, payload, "Phone number has been verified"));
    } 
    catch(error) 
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
        return response.status(200).json(new ApiResponse(200, user[0], "Account login successful"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// Fetch account personal details
const fetchAccountDetails = async (request, response) => {
    try 
    {
        // Validate Firebase ID
        const uid = request.params?.uid || null;
        if(!uid) throw new ApiError(404, "Firebase ID is missing");

        // Build cache key
        const cacheKey = `user:${uid}:details`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving user's account details from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "User personalized data has been fetched"));
        }         
        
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
            { $project:{ _id:0, lastLogin:0, devices:0, createdAt:0, updatedAt:0, __v:0,
            "subscription.gateway":0,  "subscription.subscriptionId":0 } }
        ]);

        // If not found
        if(!user?.length) throw new ApiError(404, "User not found! Invalid Firebase ID");

        // Set cache
        await setCache(cacheKey, user[0]);

        // Response
        return response.status(200).json(new ApiResponse(200, user[0], "User personalized data has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Profile login
const profileLogin = async (request, response) => {
    const { uid, profileId, name, passcode } = request.body;
    if(!uid) throw new ApiError(400, "Firebase ID is missing");
    if(!profileId) throw new ApiError(400, "Profile ID is missing");
    if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");
    if(!name) throw new ApiError(400, "Name is required");
    if(!passcode) throw new ApiError(400, "Passcode is required");

    try 
    {
        // Account check along with associated profile
        const user = await User.findOne({ uid:uid, profiles:{ $in:[profileId] } }).select("profiles subscription");
        if(!user) throw new ApiError(400, "Invalid account or profile ID");

        // Get profile
        const profile = await Profile.findById(profileId).select("avatar name preferences isKid passcode havePreferences");
        if(!profile) throw new ApiError(404, "Profile not found");

        // Profile name check
        if(profile.name?.trim()?.toLowerCase() !== name?.trim()?.toLowerCase()) throw new ApiError(400, "Incorrect profile name");

        // Match passcode
        const isMatched = await profile.matchPasscode(passcode);
        if(!isMatched) throw new ApiError(400, "Incorrect passcode");

        // Generate access token
        const accessToken = jwt.generateAccessToken({ accountId:uid, profileId:profileId, role:"user", subscription:user.subscription }, ACCESS_TOKEN_SECRET1);
        if(!accessToken) throw new ApiError(400, "Failed to generate access token");

        // Prepare payload
        const payload = {
            _id: profile._id,
            avatar: profile.avatar,
            name: profile.name,
            preferences: profile.preferences,
            isKid: profile.isKid,
            subscription: user.subscription,
            havePreferences: profile.havePreferences
        };

        // Response
        return response.status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .json(new ApiResponse(200, { user:payload, accessToken }, "Profile login successful"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Profile logout
const profileLogout = async (request, response) => {
    try 
    {
        // Get access token
        const accessToken = getAccessToken(request);
        if(!accessToken) throw new ApiError(400, "You are already logged out of this profile");  

        request.user = null;
        return response.status(200)
        .clearCookie("accessToken", cookieOptions)
        .json(new ApiResponse(200, null, "Logout successfully"));
    }
    catch (error) 
    {
        throw error;
    }
};

// Admin login
const adminLogin = async (request, response) => {
    try 
    {
        // Validate fields
        const { username, password } = request.body;
        if(!username) throw new ApiError(400, "Username is required");
        if(!password) throw new ApiError(400, "Password is required");
        
        // Find admin
        const admin = await Admin.findOne({ username });
        if(!admin) throw new ApiError(404, "No admin found associated with this username");

        // Match password
        const isMatched = await admin.matchPassword(password);
        if(!isMatched) throw new ApiError(400, "Incorrect password");

        // Generate access token
        const accessToken = jwt.generateAccessToken({ _id:admin._id, username:admin.username, role:admin.role }, ACCESS_TOKEN_SECRET2);
        if(!accessToken) throw new ApiError(400, "Failed to generate access token for admin");

        // Prepare payload
        const payload = { _id:admin._id, username:admin.username, role:admin.role };

        // Response
        return response.status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .json(new ApiResponse(200, { user:payload, accessToken }, "Admin login successful"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Admin logout
const adminLogout = async (request, response) => {
    try 
    {
        // Get access token
        const accessToken = getAccessToken(request);
        if(!accessToken) throw new ApiError(400, "You are already logged out of admin account");
        
        request.user = null;
        return response.status(200)
        .clearCookie("accessToken", cookieOptions)
        .json(new ApiResponse(200, null, "Logout successfully"));
    }
    catch (error) 
    {
        throw error;
    }    
};

// Verify Profile Authentication
const isAuthenticatedProfile = async (request, response) => {
    // Get access token
    const accessToken = getAccessToken(request);
    if(!accessToken) return response.status(200).json(new ApiResponse(200, null, "Not logged-in"));

    // Verify access token
    const user = jwt.verifyAccessToken(accessToken, ACCESS_TOKEN_SECRET1);
    if(!user) throw new ApiError(401, "Invalid or expired token");

    // Response
    return response.status(200).json(new ApiResponse(200, { user, accessToken }, "Authenticated"));
};

// Verify Admin Authentication
const isAuthenticatedAdmin = async (request, response) => {
    // Get access token
    const accessToken = getAccessToken(request);
    if(!accessToken) return response.status(200).json(new ApiResponse(200, null, "Not logged-in"));

    // Verify access token
    const user = jwt.verifyAccessToken(accessToken, ACCESS_TOKEN_SECRET2);
    if(!user) throw new ApiError(401, "Invalid or expired token");

    // Response
    return response.status(200).json(new ApiResponse(200, { user, accessToken }, "Authenticated"));
};

// Forgot Password
const forgotPassword = async (request, response) => {
    try 
    {
        // Validate email
        const { email } = request.body;
        if(!email) throw new ApiError(400, "Email is required");

        // Get user
        const user = await User.findOne({ email }).select("uid").lean();
        if(!user) throw new ApiError(404, "User not found associated with this email address");

        // Generate verification code & expiry time
        const { code } = generateCode();
        if(!code) throw new ApiError(500, "Failed to generate OTP code")

        // Save in DB
        const otp = await Otp.create({ code:code, user:user._id, type:"email" });
        if(!otp) throw new ApiError(404, "Failed to save reset code in db");

        // Get HTML template
        const html = fs.readFileSync(path.resolve(__dirname, "../../public/forgotPassword.html"), "utf-8");

        // Replace placeholders
        const filledHtml = html
        .replace('{{webLogo}}', process.env.WEB_LOGO)
        .replace('{{name}}', email || "User")
        .replace('{{resetCode}}', code);

        // Send email
        const result = await sendEmail(email, "Reset Your Password", filledHtml);
        if(!result) throw new ApiError(400, "Unable to send email"); 

        // Prepare payload
        const payload = { _id:user._id, uid:user.uid, email:email };

        // Response
        return response.status(200).json(new ApiResponse(200, payload, `We have sent you a reset code at your email ${email}`));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Verify otp for user password reset
const verifyOtpForUserPasswordReset = async (request, response) => {
    try 
    {
        // Get fields
        const { uid, code } = request.body;
        if(!uid) throw new ApiError(400, "Firebase ID is missing");
        if(!code) throw new ApiError(400, "Reset code is required");

        // Find and validate
        const otp = await Otp.findOne({ code:code }).populate("user");
        if(!otp) throw new ApiError(400, "Invalid or expired verification code");
        if(otp.user?.uid !== uid) throw new ApiError(400, "Firebase ID mismatch");

        // Delete otp
        await Otp.deleteOne({ _id:otp._id });

        // Response
        return response.status(200).json(new ApiResponse(200, { uid:uid }, "OTP verified"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { signupWithEmail, signupWithPhone, verifyEmail, verifyPhone, 
userLogin, fetchAccountDetails, profileLogin, profileLogout, adminLogin, adminLogout,
isAuthenticatedProfile, isAuthenticatedAdmin, forgotPassword, verifyOtpForUserPasswordReset };