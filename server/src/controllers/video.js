const { emptyArray } = require("../constants");
const Category = require("../models/category");
const Video = require("../models/video");
const { getCache, setCache, deleteCacheByPattern } = require("../redis/cache");
const { cloudflare } = require("../service/cloudflare");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { isValidObjectId, Types } = require("mongoose");

// Create video
const createVideo = async (request, response) => {
    // Get fields
    const { title, video } = request.body;

    // Validate video
    if(!video || !video?.uid) throw new ApiError(400, "Video is required");
    const videoId = video.uid;

    // Validate title
    if(!title)
    {
        await cloudflare.deleteVideo(videoId);
        throw new ApiError(400, "Video title is required");
    }

    try 
    {
        // Set video and thumbnail URLS
        request.body.video.url = `https://customer-${process.env.CUSTOMER_CODE}.cloudflarestream.com/${videoId}/manifest/video.m3u8`;
        request.body.video.thumbnailUrl = `https://customer-${process.env.CUSTOMER_CODE}.cloudflarestream.com/${videoId}/thumbnails/thumbnail.jpg?time=200s&height=270`;

        // Uploaded by logged-in admin
        request.body.uploadedBy = request.user?._id || null;

        // Insert into db
        const result = await Video.create(request.body);

        // Creation check with minimal data
        const payload = await Video.findById(result._id).select("-viewedBy -likedBy -dislikedBy -isPublished -isFeatured");
        if(!payload)
        {
            await cloudflare.deleteVideo(videoId);
            throw new ApiError(400, "Failed to create video");
        }

        // Delete old cache
        await deleteCacheByPattern("videos*");

        // Response
        return response.status(201).json(new ApiResponse(201, payload, "Video uploaded"));        
    } 
    catch(error) 
    {
        await cloudflare.deleteVideo(videoId);
        throw error;
    }
};

// Fetch videos categorically
const fetchVideos = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const id = request.user?.profileId || request.user?._id;
        const profileObjectId = new Types.ObjectId(String(id));

        // Get category
        const category = request.params?.categoryName?.trim() || "All";

        // Pagination options
        const { page, limit, search } = request.paginate;

        // Build cache key
        const cacheKey = `videos:page=${page}:limit=${limit}:search=${search || "none"}:category=${category}`;
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Videos have been fetched"));
        } 

        // Category
        let categoryId = null;
        if(category !== "All")
        {
            const findCategory = await Category.findOne({ name: category });
            if(!findCategory)
            {
                return response.status(200).json(new ApiResponse(200, emptyArray, `No videos found in ${category}.`));
            }
            categoryId = findCategory._id;
        }

        // Search filter
        let searchFilter = {};

        // Add search if provided
        if(search)
        {
            searchFilter.title = { $regex: search, $options: "i" };
        }

        // Add category filter if not All
        if(category !== "All")
        {
            searchFilter.category = categoryId;
        }

        // Get role
        const role = request.user?.role || "user";
        if(role !== "admin") searchFilter.isPublished = true;

        // Set projection
        let projection = { viewedBy:0, likedBy:0, dislikedBy:0, uploadedBy:0, createdAt:0, updatedAt:0, __v:0 };
        if(role !== "admin")
        {
            projection.isPublished = 0;
            projection.isFeatured = 0;
        }

        // Aggregation
        const aggregation = Video.aggregate([
            { $match: searchFilter },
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
                    hasLiked: { $in: [ profileObjectId, "$likedBy" ] },
                    hasDisliked: {  $in: [ profileObjectId, "$dislikedBy" ] },                  
                }
            },

            // Is in watch list
            {
                $lookup: {
                    from: "profiles",
                    let: { videoId: "$_id" },
                    pipeline: [
                        { $match: { _id: profileObjectId } },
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
            { $sort:{ createdAt:-1 } },
            { $project:projection }
        ]);

        // Execute query
        const videos = await Video.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(videos.docs.length <= 0) 
        {
            return response.status(200).json(
                new ApiResponse(200, emptyArray, `No videos found in the ${category === 'all' ? 'library' : category}.`)
            );
        }

        // Set cache
        await setCache(cacheKey, videos);

        // Response
        return response.status(200).json(new ApiResponse(200, videos, "Videos have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};


// Add video to published
const addVideoToPublished = async (request, response) => {
    try 
    {
        // Sanitize Video ID
        const { videoId } = request.params;
        if(!videoId) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(videoId)) throw new ApiError(400, "Invalid mongodb ID");

        const { isPublished } = request.body;
        const video = await Video.findByIdAndUpdate(videoId, { isPublished }, { new:true });
        if(!video) throw new ApiError(404, "Video not found");

        // Message
        const message = video.isPublished ? "Video has been published" : "Video has removed from published";

        // Delete old cache
        await deleteCacheByPattern("videos*");    
        await deleteCacheByPattern(`video:${videoId}*`);       

        // Response
        return response.status(200).json(new ApiResponse(200, { _id:videoId, isPublished:video.isPublished }, message));
    }
    catch(error) 
    {
        throw error;
    }
};

// Add video to featured
const addVideoToFeatured = async (request, response) => {
    try 
    {
        // Sanitize Video ID
        const { videoId } = request.params;
        if(!videoId) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(videoId)) throw new ApiError(400, "Invalid mongodb ID");

        const { isFeatured } = request.body;
        const video = await Video.findByIdAndUpdate(videoId, { isFeatured }, { new:true });
        if(!video) throw new ApiError(404, "Video not found");

        // Message
        const message = video.isFeatured ? "Video has added to featured" : "Video has removed from featured";

        // Delete old cache
        await deleteCacheByPattern("videos*");    
        await deleteCacheByPattern(`video:${videoId}*`);           

        // Response
        return response.status(200).json(new ApiResponse(200, { _id:videoId, isFeatured:video.isFeatured }, message));
    }
    catch(error) 
    {
        throw error;
    }
};

// Fetch featured videos
const fetchFeaturedVideos = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const id = request.user?.profileId || request.user?._id;
        const profileObjectId = new Types.ObjectId(String(id));

        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { title:{ $regex:search, $options:"i" } } : {};

        // Build cache key
        const cacheKey = `videos:featured:page=${page}:limit=${limit}:search=${search || "none"}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving featured videos from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Featured videos have been fetched"));
        }         

        // Aggregation
        const aggregation = Video.aggregate([
            { $match:{ ...searchFilter, isPublished:true, isFeatured:true } },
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
                    hasLiked: { $in: [ profileObjectId, "$likedBy" ] },
                    hasDisliked: {  $in: [ profileObjectId, "$dislikedBy" ] },                  
                }
            },

            // Is in watch list
            {
                $lookup: {
                    from: "profiles",
                    let: { videoId: "$_id" },
                    pipeline: [
                        { $match: { _id: profileObjectId } },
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
            { $sort:{ createdAt:-1 } },
            { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, isPublished:0, isFeatured:0, uploadedBy:0, createdAt:0, updatedAt:0, __v:0} }
        ]);

        // Execute query
        const videos = await Video.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(videos.docs.length <= 0) return response.status(200).json(new ApiResponse(200, emptyArray, "Featured video section is currently empty"));
        
        // Set cache
        await setCache(cacheKey, videos);

        // Response
        return response.status(200).json(new ApiResponse(200, videos, "Featured videos have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch top-10 trending videos
const fetchTopTrendingVideos = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const id = request.user?.profileId || request.user?._id;
        const profileObjectId = new Types.ObjectId(String(id));

        // Fixed limit
        const page = 1;
        const limit = 10;

        // Extract search
        const { search } = request.paginate;

        // Search filter
        const searchFilter = search ? { title:{ $regex:search, $options:"i" } } : {};

        // Build cache key
        const cacheKey = `videos:top-trending:page=${page}:limit=${limit}:search=${search || "none"}`; 
        const cachedData = await getCache(cacheKey);
        if(cachedData)
        {
            console.log("Serving top-trending videos from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "Top trending videos have been fetched"));
        }           

        // Aggregation
        const aggregation = Video.aggregate([
            { $match:{ ...searchFilter, viewsCount:{ $gte:10 }, likesCount:{ $gte:10 }, isPublished:true } },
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
                    hasLiked: { $in: [ profileObjectId, "$likedBy" ] },
                    hasDisliked: {  $in: [ profileObjectId, "$dislikedBy" ] },                  
                }
            },

            // Is in watch list
            {
                $lookup: {
                    from: "profiles",
                    let: { videoId: "$_id" },
                    pipeline: [
                        { $match: { _id: profileObjectId } },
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
            { $sort:{ viewsCount:-1, likesCount:-1, createdAt:-1 } },
            { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, isPublished:0, isFeatured:0, uploadedBy:0, createdAt:0, updatedAt:0, __v:0} }
        ]);

        // Execute query
        const videos = await Video.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(videos.docs.length <= 0) return response.status(200).json(new ApiResponse(200, emptyArray, "Top trending video section is currently empty"));

        // Set cache
        await setCache(cacheKey, videos);

        // Response
        return response.status(200).json(new ApiResponse(200, videos, "Top trending videos have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch single video
const fetchSingleVideo = async (request, response) => {
    try 
    {
        // Sanitize profile ID
        const objectId = request.user?.profileId || request.user?._id;
        const profileObjectId = new Types.ObjectId(String(objectId));

        // Sanitize ID
        const id = new Types.ObjectId(String(request.params.videoId)) || null;
        if(!id) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Build cache key
        const cacheKey = `video:${id}`; 
        const cachedData = await getCache(cacheKey);   
        if(cachedData)
        {
            console.log("Serving single video from cache");
            return response.status(200).json(new ApiResponse(200, cachedData, "A video has been fetched"));
        }

        // Find video
        const video = await Video.aggregate([
            { $match:{ _id:id, isPublished:true } },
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
                    hasLiked: { $in: [ profileObjectId, "$likedBy" ] },
                    hasDisliked: {  $in: [ profileObjectId, "$dislikedBy" ] },                  
                }
            },

            // Is in watch list
            {
                $lookup: {
                    from: "profiles",
                    let: { videoId: "$_id" },
                    pipeline: [
                        { $match: { _id: profileObjectId } },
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
            { $project:{ viewedBy:0, likedBy:0, dislikedBy:0, isPublished:0, isFeatured:0, uploadedBy:0, createdAt:0, updatedAt:0, __v:0} }
        ]);

        // If not found
        if(!video.length) throw new ApiError(404, "Video not found");

        // Set cache
        await setCache(cacheKey, video);

        // Response
        return response.status(200).json(new ApiResponse(200, video, "A video has been fetched")); 
    } 
    catch(error) 
    {
        throw error;
    }
};

// Update video
const updateVideo = async (request, response) => {
    try 
    {
        // Sanitize ID
        const id = request.params.videoId || null;
        if(!id) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Sanitize required fields
        const { title } = request.body;
        if(!title) throw new ApiError(400, "Video title is required");

        // If new video uploaded
        if(request.body.video)
        {
            if(!request.body.video?.url) throw new ApiError(400, "Video url is required");
        }

        // Update video
        const result = await Video.findByIdAndUpdate(id, request.body, { new:true })
        .select("-viewedBy -likedBy -dislikedBy -isPublished -isFeatured").lean();
        if(!result) throw new ApiError(404, "Video not found");

        // Delete old cache
        await deleteCacheByPattern("videos*");    
        await deleteCacheByPattern(`video:${id}*`);       

        // Response
        return response.status(200).json(new ApiResponse(200, result, "Video details has been updated")); 
    } 
    catch(error) 
    {
        throw error;
    }
};

// Delete video
const deleteVideo = async (request, response) => {
    try 
    {
        // Sanitize ID
        const id = request.params.videoId || null;
        if(!id) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Find video
        const video = await Video.findById(id).select("-viewedBy -likedBy -dislikedBy -isPublished -isFeatured").lean();
        if(!video) throw new ApiError(404, "Video not found");

        // Delete video from cloudflare if exist
        if(video.video?.uid)
        {
            const isDeleted = await cloudflare.deleteVideo(video.video?.uid);
            if(!isDeleted) throw new ApiError(400, "Failed to delete file from cloudflare");
        }

        // Delete from DB
        await Video.findByIdAndDelete(id);

        // Delete old cache
        await deleteCacheByPattern("videos*");    
        await deleteCacheByPattern(`video:${id}*`);                

        // Response
        return response.status(200).json(new ApiResponse(200, video, "Video has been deleted")); 
    } 
    catch(error) 
    {
        throw error;
    }
};

// Like video
const likeVideo = async (request, response) => {
    try 
    {
        // Get IDs
        const profileId = request.user?.profileId || null;
        const videoId = request.params?.videoId || null;

        // Sanitize Profile ID
        if(!profileId) throw new ApiError(401, "Unauthorized: Please login first!");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");          

        // Sanitize Video ID
        if(!videoId) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(videoId)) throw new ApiError(400, "Invalid mongodb ID");            

        // Find video
        const video = await Video.findById(videoId);
        if(!video) throw new ApiError(404, "Video not found");

        // Check likes
        const hasLiked = video.likedBy.includes(profileId);
        const hasDisliked = video.dislikedBy.includes(profileId);

        // If disliked before then remove dislike
        if(hasDisliked) await Video.findByIdAndUpdate(videoId, { $pull:{ dislikedBy:profileId }, $inc:{ dislikesCount:-1 } }, { new:true });        

        // If already liked then remove like
        if(hasLiked) 
        {
            // Exclude like
            const result = await Video.findByIdAndUpdate(videoId, { $pull:{ likedBy:profileId }, $inc:{ likesCount:-1 }}, { new:true });
            const payload = { likesCount:result.likesCount, dislikesCount:result.dislikesCount };   

            // Delete old cache
            await deleteCacheByPattern("videos*");    
            await deleteCacheByPattern(`video:${videoId}*`);           

            // Response
            return response.status(200).json(new ApiResponse(200, payload, "Like removed"));
        }
        else
        {
            // Include like
            const result = await Video.findByIdAndUpdate(videoId, { $addToSet:{ likedBy:profileId }, $inc:{ likesCount:1 } }, { new:true });
            const payload = { likesCount:result.likesCount, dislikesCount:result.dislikesCount };

            // Delete old cache
            await deleteCacheByPattern("videos*");    
            await deleteCacheByPattern(`video:${videoId}*`);                 

            // Response
            return response.status(200).json(new ApiResponse(200, payload, "Video liked"));             
        }
    } 
    catch (error) 
    {
        throw error;
    }
};

// Dislike video
const dislikeVideo = async (request, response) => {
    try 
    {
        // Get IDs
        const profileId = request.user?.profileId || null;
        const videoId = request.params?.videoId || null;

        // Sanitize Profile ID
        if(!profileId) throw new ApiError(401, "Unauthorized: Please login first!");
        if(!isValidObjectId(profileId)) throw new ApiError(400, "Invalid mongodb ID");          

        // Sanitize Video ID
        if(!videoId) throw new ApiError(404, "Video ID is missing");
        if(!isValidObjectId(videoId)) throw new ApiError(400, "Invalid mongodb ID");        

        // Find video
        const video = await Video.findById(videoId);
        if(!video) throw new ApiError(404, "Video not found");

        // Check dislike
        const hasDisliked = video.dislikedBy.includes(profileId);
        const hasLiked = video.likedBy.includes(profileId);

        // If liked before then remove like
        if(hasLiked) await Video.findByIdAndUpdate(videoId, { $pull:{ likedBy:profileId }, $inc:{ likesCount:-1 } }, { new:true });        

        // If already disliked then remove dislike
        if(hasDisliked) 
        {
            // Exclude dislike
            const result = await Video.findByIdAndUpdate(videoId, { $pull:{ dislikedBy:profileId }, $inc:{ dislikesCount:-1 }}, { new:true });
            const payload = { likesCount:result.likesCount, dislikesCount:result.dislikesCount }; 
            
            // Delete old cache
            await deleteCacheByPattern("videos*");    
            await deleteCacheByPattern(`video:${videoId}*`); 
            
            // Response
            return response.status(200).json(new ApiResponse(200, payload, "Dislike removed"));
        }
        else
        {
            // Include dislike
            const result = await Video.findByIdAndUpdate(videoId, { $addToSet:{ dislikedBy:profileId }, $inc:{ dislikesCount:1 } }, { new:true });
            const payload = { likesCount:result.likesCount, dislikesCount:result.dislikesCount };

            // Delete old cache
            await deleteCacheByPattern("videos*");    
            await deleteCacheByPattern(`video:${videoId}*`);    
            
            // Response
            return response.status(200).json(new ApiResponse(200, payload, "Video disliked"));
        }
    } 
    catch (error) 
    {
        throw error;
    }
};

module.exports = { createVideo, fetchVideos, addVideoToFeatured, addVideoToPublished, fetchFeaturedVideos,
fetchTopTrendingVideos, fetchSingleVideo, updateVideo, deleteVideo, likeVideo, dislikeVideo };