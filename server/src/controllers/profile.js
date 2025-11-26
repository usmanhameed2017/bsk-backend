const { emptyArray } = require("../constants");
const Profile = require("../models/profile");
const User = require("../models/user");
const Video = require("../models/video");
const { deleteCacheByPattern, setCache, getCache } = require("../redis/cache");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { isValidObjectId, Types } = require("mongoose");

// Create profile
const createProfile = async (request, response) => {
    try 
    {
        // Validate required fields
        const { uid, name, passcode, avatar } = request.body;
        if(!uid) throw new ApiError(400, "Firebase account ID is required");
        if(!name) throw new ApiError(400, "Profile name is required");
        if(!passcode) throw new ApiError(400, "Passcode is required");
        if(passcode.length < 8) throw new ApiError(400, "Passcode must be at least 8 characters long");

        // Find user associated with the firebase ID
        const user = await User.findOne({ uid:uid }).select("_id profiles");
        if(!user) throw new ApiError(404, "Account not found associated with the provided firebase ID");

        // Check total profiles
        if(user.profiles.length >= 4) throw new ApiError(400, "Cannot create more than 4 profiles within single account");

        // Create
        const profile = await Profile.create({ name, passcode, avatar });

        // Prepare payload with relevant info
        const payload = await Profile.findById(profile._id).select("avatar name").lean();
        if(!payload) throw new ApiError(400, "Failed to create profile");

        // Push profile to user's profile
        user.profiles.push(profile._id);
        await user.save();

        // Delete old cache
        await deleteCacheByPattern(`users*`);
        await deleteCacheByPattern(`user:${user._id}*`);

        // Response
        return response.status(201).json(new ApiResponse(201, payload, "Profile created"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch single profile
const fetchProfilePersonalizedData = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const profileId = new Types.ObjectId(String(request.user?.profileId)) || null;
        if(!profileId) throw new ApiError(404, "Profile ID is missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");

        // Build cache key
        const cacheKey = `profile:${profileId}`;
        const cachedData = await getCache(cacheKey);   
        if(cachedData)
        {
            console.log("Serving profile personalized data from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Profile data has been fetched"));
        }         

        // Fetch
        const profile = await Profile.aggregate([
            { $match:{ _id: profileId } },           
            { $project:{ passcode:0, watchHistory:0, watchlist:0, createdAt:0, updatedAt:0 } }
        ]);

        // If not found
        if(!profile.length) throw new ApiError(404, "Profile not found");

        // Set cache
        await setCache(cacheKey, profile[0]);

        // Response
        return response.status(200).json(new ApiResponse(200, profile[0], "Profile data has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Save preferences
const savePreferences = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const profileId = request.user.profileId;
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");

        // Validate genres
        const { genres } = request.body;
        if(!genres || !Array.isArray(genres)) throw new ApiError(400, "Genres must be of array type");
        if(!genres.length) throw new ApiError(400, "Genres array is empty");
        if(genres.length > 5) throw new ApiError(400, "You can select up to 5 genres only");

        // Fetch profile
        const profile = await Profile.findById(profileId);
        if(!profile) throw new ApiError(404, "Profile not found");

        // Save preferences
        profile.preferences.genres = [...new Set([...profile.preferences.genres, ...genres])];
        if(profile.preferences.genres.length > 5) throw new ApiError(400, "You can select up to 5 genres only");
        profile.havePreferences = true;
        await profile.save();

        // Delete old cache
        await deleteCacheByPattern(`profile:${profileId}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, genres, "Genres add to preferences"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Update basic info
const updateProfile = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const profileId = request.params.profileId || null;
        if(!profileId) throw new ApiError(404, "Profile ID is missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");

        // Get name
        const { name } = request.body;
        if(!name) throw new ApiError(400, "Profile name is required");

        // Find profile
        const profile = await Profile.findById(profileId).select("avatar name isKid");
        if(!profile) throw new ApiError(404, "Profile not found");

        // Save
        Object.keys(request.body).forEach(key => {
            profile[key] = request.body[key];
        });
        await profile.save();

        // Delete old cache
        await deleteCacheByPattern(`profile:${profileId}*`);        

        // Response
        return response.status(200).json(new ApiResponse(200, profile, "Profile updated"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Delete profile
const deleteProfile = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const profileId = request.params.profileId || null;
        if(!profileId) throw new ApiError(404, "Profile ID is missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID"); 

        // Delete
        const profile = await Profile.findByIdAndDelete(profileId).select("avatar name isKid");
        if(!profile) throw new ApiError(404, "Profile not found");

        // Find user that hold this profile
        const user = await User.findOne({ profiles:profileId }).select("_id");

        // Delete old cache
        await deleteCacheByPattern(`users*`);
        await deleteCacheByPattern(`user:${user._id}*`);
        await deleteCacheByPattern(`profile:${profileId}*`);        

        // Response
        return response.status(200).json(new ApiResponse(200, profile, "Profile deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch watch list
const fetchWatchList = async (request, response) => {
    try 
    {
        const profileId = new Types.ObjectId(String(request.user?.profileId));
        const profile = await Profile.findById(profileId);
        if (!profile) throw new ApiError(404, "Profile not found");

        // Pagination options
        const { page, limit } = request.paginate;

        // Build cache key
        const cacheKey = `videos:watchlist:${profileId}:page=${page}:limit=${limit}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving watchlist videos from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Watchlist has been fetched"));
        }            

        // Sort history
        const sortedHistory = [...profile.watchlist].sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));

        // Extract video ids
        const videoIds = sortedHistory.map(item => new Types.ObjectId(String(item.videoId)));

        // Fetch all videos that match these IDs
        const aggregation = Video.aggregate([
            { $match: { _id: { $in: videoIds }, isPublished:true } },
            {
                $lookup:{
                    from:"categories",
                    localField:"category",
                    foreignField:"_id",
                    as:"category",
                }
            },
            { $unwind:"$category" },
            {
                $addFields:{
                    categoryId:"$category._id",
                    category:"$category.name",
                    hasLiked: { $in: [ profileId, "$likedBy" ] },
                    hasDisliked: {  $in: [ profileId, "$dislikedBy" ] },                  
                }
            },

            // Is in watch list
            {
                $lookup: {
                    from: "profiles",
                    let: { videoId: "$_id" },
                    pipeline: [
                        { $match: { _id: profileId } },
                        {
                            $project: {
                                isInWatchlist: { $in: ["$$videoId", "$watchlist.videoId"] }
                            }
                        }
                    ],
                    as: "profileWatch"
                }
            },
            { $addFields: { inWatchlist: { $arrayElemAt: ["$profileWatch.isInWatchlist", 0] } } },
            { $project: { profileWatch: 0 } },            
            {
                $addFields: {
                    sortIndex: {
                        $indexOfArray:[videoIds, "$_id"]
                    }
                }
            },
            { $sort: { sortIndex:1 } },
            { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, uploadedBy:0, createdAt:0, updatedAt:0, sortIndex:0, isPublished:0, isFeatured:0, __v:0 } },
        ]);

        // Execute query
        const watchlist = await Video.aggregatePaginate(aggregation, { page, limit });
        if(!watchlist.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "Your watch list is empty"));

        // Attach added at to each video
        watchlist.docs = watchlist.docs.map(video => {
            const matched = sortedHistory.find(item => String(item?.videoId) === String(video?._id));
            return { ...video, addedAt:matched ? matched.addedAt : null };
        });

        // Set cache
        await setCache(cacheKey, watchlist);

        // Response
        return response.status(200).json(new ApiResponse(200, watchlist, "Watchlist has been fetched"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// Fetch watch history
const fetchWatchHistory = async (request, response) => {
    try 
    {
        const profileId = new Types.ObjectId(String(request.user?.profileId));
        const profile = await Profile.findById(profileId);
        if (!profile) throw new ApiError(404, "Profile not found");

        // Pagination options
        const { page, limit } = request.paginate;

        // Build cache key
        const cacheKey = `videos:watch-history:${profileId}:page=${page}:limit=${limit}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving watch history videos from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Watch history has been fetched"));
        }         

        // Sort history
        const sortedHistory = [...profile.watchHistory].sort((a, b) => new Date(b.lastWatchedAt) - new Date(a.lastWatchedAt));

        // Extract video ids
        const videoIds = sortedHistory.map(item => new Types.ObjectId(String(item.videoId)));

        // Fetch all videos that match these IDs
        const aggregation = Video.aggregate([
            { $match: { _id: { $in: videoIds }, isPublished:true } },
            {
                $lookup:{
                    from:"categories",
                    localField:"category",
                    foreignField:"_id",
                    as:"category",
                }
            },
            { $unwind:"$category" },
            {
                $addFields:{
                    categoryId:"$category._id",
                    category:"$category.name",
                    hasLiked: { $in: [ profileId, "$likedBy" ] },
                    hasDisliked: {  $in: [ profileId, "$dislikedBy" ] },                  
                }
            },

            // Is in watch list
            {
                $lookup: {
                    from: "profiles",
                    let: { videoId: "$_id" },
                    pipeline: [
                        { $match: { _id: profileId } },
                        {
                            $project: {
                                isInWatchlist: { $in: ["$$videoId", "$watchlist.videoId"] }
                            }
                        }
                    ],
                    as: "profileWatch"
                }
            },
            { $addFields: { inWatchlist: { $arrayElemAt: ["$profileWatch.isInWatchlist", 0] } } },
            { $project: { profileWatch: 0 } },            
            {
                $addFields: {
                    sortIndex: {
                        $indexOfArray:[videoIds, "$_id"]
                    }
                }
            },
            { $sort: { sortIndex:1 } },
            { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, uploadedBy:0, createdAt:0, updatedAt:0, sortIndex:0, isPublished:0, isFeatured:0, __v:0 } },
        ]);

        // Execute query
        const watchHistory = await Video.aggregatePaginate(aggregation, { page, limit });
        if(!watchHistory.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "Your watch history is empty"));

        // Attach lastWatchedAt to each video
        watchHistory.docs = watchHistory.docs.map(video => {
            const matched = sortedHistory.find(item => String(item?.videoId) === String(video?._id));
            return { ...video, lastWatchedAt:matched ? matched.lastWatchedAt : null };
        });

        // Set cache
        await setCache(cacheKey, watchHistory);

        // Response
        return response.status(200).json(new ApiResponse(200, watchHistory, "Watch history has been fetched"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// Helper function for adding video to a profile array fields
const addVideoToProfileList = async (request, response, fieldName, successMessage) => {
    try 
    {
        // Sanitize Profile ID
        const profileId = request.user?.profileId || null;
        if(!profileId) throw new ApiError(401, "Unautorized: Please login first!");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");
        
        // Sanitize Video ID
        const videoId = request.params.videoId || null;
        if(!videoId) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(videoId)) throw new ApiError(400, "Invalid mongodb ID");

        // Validate profile and video existence
        const [video, profile] = await Promise.all([
            Video.findById(videoId).select("title viewedBy").lean(),
            Profile.findById(profileId).select(fieldName)
        ]);
        if(!video) throw new ApiError(404, "Video not found");
        if(!profile) throw new ApiError(404, "Profile not found");        

        // Generate view if it goes to watch history and did not view before
        if(fieldName === "watchHistory") 
        {
            await Video.findOneAndUpdate(
                { _id:videoId, viewedBy:{ $ne:profileId } },
                { $addToSet:{ viewedBy:profileId }, $inc:{ viewsCount:1 } },
                { lean:true }
            );

            await deleteCacheByPattern(`videos*`);
        }

        // Check if already exists
        const existingIndex = profile[fieldName]?.findIndex(item => String(item?.videoId) === String(videoId));
        if(existingIndex !== -1) 
        {
            if(fieldName === "watchHistory") 
            {
                // Remove old re-add (move to latest)
                profile[fieldName].splice(existingIndex, 1);
            } 
            else 
            {
                throw new ApiError(400, `This video is already in your ${fieldName}`);
            }
        }

        // Add new video
        profile[fieldName]?.push({ videoId:videoId });
        await profile.save();

        // Prepare payload
        const payload = { fieldName, total:profile[fieldName]?.length || 0 };

        // Delete old cache
        await deleteCacheByPattern(`profile:${profileId}*`);    

        // Response
        return response.status(200).json(new ApiResponse(200, payload, successMessage));
    } 
    catch(error) 
    {
        throw error;
    }    
};

// Helper function for removing video from a profile array fields
const removeVideoFromProfileList = async (request, response, fieldName, successMessage) => {
    try 
    {
        // Sanitize Profile ID
        const profileId = request.user?.profileId || null;
        if (!profileId) throw new ApiError(401, "Unautorized: Please login first!");
        if (!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");

        // Sanitize Video ID
        const videoId = request.params.videoId || null;
        if (!videoId) throw new ApiError(404, "Video ID is missing");
        if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid mongodb ID");

        // Validate profile and video existence
        const [video, profile] = await Promise.all([
            Video.findById(videoId).select("title").lean(),
            Profile.findById(profileId).select(fieldName)
        ]);
        if(!video) throw new ApiError(404, "Video not found");
        if(!profile) throw new ApiError(404, "Profile not found");

        // Remove video from list
        const updatedProfile = await Profile.findByIdAndUpdate(profileId, { $pull:{ [fieldName]:{ videoId:videoId } } }, 
        { new:true }).select(fieldName).lean();

        // Prepare payload
        const payload = { fieldName, total:updatedProfile[fieldName]?.length || 0 };

        // Delete old cache
        await deleteCacheByPattern(`profile:${profileId}*`);

        // Response
        return response.status(200).json(new ApiResponse(200, payload, successMessage));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Add to watch list and history
const addToWatchList = (request, response) => addVideoToProfileList(request, response, "watchlist", "Video added to watchlist");
const addToWatchHistory = (request, response) => addVideoToProfileList(request, response, "watchHistory", "Video added to watch history");

// Remove from watch list and history
const removeFromWatchList = (request, response) => removeVideoFromProfileList(request, response, "watchlist", "Video removed from watchlist");
const removeFromWatchHistory = (request, response) => removeVideoFromProfileList(request, response, "watchHistory", "Video removed from watch history");

// Fetch liked videos
const fetchLikedVideos = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const profileId = new Types.ObjectId(String(request.user?.profileId));
        if(!profileId) throw new ApiError(401, "Unautorized: Please login first!");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");
        
        // Pagination options
        const { page, limit } = request.paginate;

        // Build cache key
        const cacheKey = `videos:likedVideos:${profileId}:page=${page}:limit=${limit}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving liked videos from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Liked videos have been fetched"));
        }            

        // Aggregation
        const aggregation = Video.aggregate([
            { $match:{ likedBy:{ $in:[profileId] }, isPublished:true } },
            {
                $lookup:{
                    from:"categories",
                    localField:"category",
                    foreignField:"_id",
                    as:"category",
                }
            },
            { $unwind:"$category" },
            {
                $addFields:{
                    categoryId:"$category._id",
                    category:"$category.name",
                    hasLiked: { $in: [ profileId, "$likedBy" ] },
                    hasDisliked: {  $in: [ profileId, "$dislikedBy" ] },                  
                }
            },

            // Is in watch list
            {
                $lookup: {
                    from: "profiles",
                    let: { videoId: "$_id" },
                    pipeline: [
                        { $match: { _id: profileId } },
                        {
                            $project: {
                                isInWatchlist: { $in: ["$$videoId", "$watchlist.videoId"] }
                            }
                        }
                    ],
                    as: "profileWatch"
                }
            },
            { $addFields: { inWatchlist: { $arrayElemAt: ["$profileWatch.isInWatchlist", 0] } } },
            { $project: { profileWatch: 0 } },           
            { $sort:{ updatedAt:-1 } },
            { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, uploadedBy:0, createdAt:0, updatedAt:0, isPublished:0, isFeatured:0, __v:0 } }
        ]);

        // Execute query
        const likedVideos = await Video.aggregatePaginate(aggregation, { page, limit });

        // If nout found
        if(!likedVideos.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "Your liked video section is empty"));

        // Set cache
        await setCache(cacheKey, likedVideos);

        // Response
        return response.status(200).json(new ApiResponse(200, likedVideos, "Liked videos have been fetched"));
    } 
    catch(error)
    {
        throw error;
    }
};

// Profile recommended videos
const fetchRecommendedVideos = async (request, response) => {
    try 
    {
        // Validate profile ID
        const profileId = new Types.ObjectId(String(request.user?.profileId));
        if(!profileId) throw new ApiError(401, "Unauthorized: Profile ID missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid MongoDB ID");

        // Pagination options
        const { page, limit } = request.paginate;
        
        // Build cache key
        const cacheKey = `videos:recommended:${profileId}:page=${page}:limit=${limit}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving recommended videos from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Recommended videos fetched successfully"));
        }         

        // Fetch profile
        const profile = await Profile.findById(profileId);
        if(!profile) throw new ApiError(404, "Profile not found");

        // Get watch history videos ids
        const videoIds = profile.watchHistory?.map(item => new Types.ObjectId(String(item.videoId)));

        // Fetch videos that either liked by me or in my watch history
        const videos = await Video.find({ $or:[{ likedBy:{ $in:[profileId] } }, { _id:{ $in:videoIds } }] }).select("genres");

        // Collect all preferred genres
        const preferredGenres = [...new Set(videos.flatMap(video => video.genres))];

        // Aggregation - Fetch recommended videos that share similar genres
        const aggregation = Video.aggregate([
            { 
                $match:{ $or:[
                    { genres:{ $in:profile.preferences.genres }, likedBy:{ $nin:[profileId] }, _id:{ $nin:videoIds }, isPublished:true }, 
                    { genres:{ $in:preferredGenres }, likedBy:{ $nin:[profileId] }, _id:{ $nin:videoIds }, isPublished:true }
                ]}
            },
            {
                $lookup:{
                    from:"categories",
                    localField:"category",
                    foreignField:"_id",
                    as:"category",
                }
            },
            { $unwind:"$category" },
            {
                $addFields:{
                    category:"$category.name"
                }
            },            
            {
                $addFields:{
                    randomOrder:{ $rand:{} }
                }
            },
            { $sort:{ randomOrder: 1 } },
            { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, randomOrder:0, isPublished:0, isFeatured:0, uploadedBy:0, createdAt:0, updatedAt:0, __v:0 } }
        ]);

        // Execute query
        const recommendedVideos = await Video.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(!recommendedVideos.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "Your recommended video section is empty"));  

        // Set cache
        await setCache(cacheKey, recommendedVideos);

        // Return response
        return response.status(200).json(new ApiResponse(200, recommendedVideos, "Recommended videos fetched successfully"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Reset passcode
const resetPasscode = async (request, response) => {
    try 
    {
        // Get IDs & Fields
        const { profileId, uid } = request.params;
        const { newPasscode, confirmPasscode } = request.body;

        // Validate
        if(!profileId) throw new ApiError(400, "Profile ID is missing");
        if(!uid) throw new ApiError(400, "Firebase ID is missing");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Profile ID is not a valid MongoDB ID");

        // Find and validate
        const [user, profile] = await Promise.all([
            User.findOne({ uid:uid }),
            Profile.findById(profileId)
        ]);
        if(!user) throw new ApiError(404, "User not found! Invalid Firebase ID");
        if(!profile) throw new ApiError(404, "Profile not found! Invalid Profile ID");

        // Check if profile is associated with the same user
        const isAssociated = user.profiles?.some(id => String(id) === String(profileId));
        if(!isAssociated) throw new ApiError(400, "Profile is not associated with this user");

        // Validate fields
        if(!newPasscode || !confirmPasscode) throw new ApiError(400, "New passcode and confirm passcode are required");
        if(newPasscode.length < 8) throw new ApiError(400, "Passcode must be at least 8 characters long");
        if(newPasscode !== confirmPasscode) throw new ApiError(400, "New passcode and confirm passcode must be identical");

        // Save passcode
        profile.passcode = newPasscode;
        await profile.save();

        // Response
        return response.status(200).json(new ApiResponse(200, null, "Passcode has been reset successfully"));
    } 
    catch(error) 
    {
        throw error;
    }
};

module.exports = { 
    createProfile, 
    fetchProfilePersonalizedData,
    savePreferences,
    updateProfile, 
    deleteProfile,
    fetchWatchList,
    fetchWatchHistory, 
    addToWatchList, 
    addToWatchHistory, 
    removeFromWatchList,
    removeFromWatchHistory,
    fetchLikedVideos,
    fetchRecommendedVideos,
    resetPasscode
};