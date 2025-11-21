const { isValidObjectId } = require("mongoose");
const { emptyArray } = require("../constants");
const Event = require("../models/event");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { cloudflare } = require("../service/cloudflare");
const User = require("../models/user");
const Profile = require("../models/profile");
const EventAccess = require("../models/eventAccess");

// Create event
const createEvent = async (request, response) => {
    let streamData;
    try 
    {
        // Get fields
        const { name, description, price, startDate, thumbnailUrl = "" } = request.body;

        // Validate price
        if(!Number(price) || Number(price) <= 0) throw new ApiError(400, "Price cannot be negative");

        // Generate live stream key from Cloudflare
        streamData = await cloudflare.generateLiveStreamKey(name);
        if(!streamData) throw new ApiError(500, "Failed to generate live stream key");  

        // Prepare payload
        const payload = { 
            // Metadata
            name, 
            description, 
            price:Number(price), 
            startDate, 
            thumbnailUrl, 
            createdBy:request.user._id,

            // Stream fields
            stream:{
                uid: streamData.uid, 
                rtmps: streamData.rtmps, 
                playback: streamData.rtmpsPlayback,
                webRTC: {
                    publishUrl: streamData.webRTC.url,
                    playUrl: streamData.webRTCPlayback.url
                },
                streamUrl:`https://customer-${process.env.CUSTOMER_CODE}.cloudflarestream.com/${streamData.uid}/manifest/video.m3u8`                
            }     
        };

        // Create in DB
        const event = await Event.create(payload);
        if(!event)
        {
            await cloudflare.deleteLiveInput(streamData.uid);
            throw new ApiError(400, "Failed to create event");
        }

        // Response
        return response.status(201).json(new ApiResponse(201, event, "Event has been created"));
    } 
    catch(error) 
    {
        await cloudflare.deleteLiveInput(streamData?.uid);
        throw error;
    }
};

// Fetch events
const fetchAllEvents = async (request, response) => {
    try 
    {
        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { name:{ $regex:search, $options:"i" } } : {};         

        // Aggregation
        const aggregation = Event.aggregate([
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
        ]);

        // Execute query
        const events = await Event.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(!events.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No events found"));

        // Response
        return response.status(200).json(new ApiResponse(200, events, "Events have been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Fetch single event
const fetchSingleEvent = async (request, response) => {
    try 
    {
        // Sanitize ID
        const id = request.params.id;
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Fetch
        const event = await Event.findById(id).select("name description price startDate isLive thumbnailUrl createdBy").lean();
        if(!event) throw new ApiError(404, "Event not found");       

        // Response
        return response.status(200).json(new ApiResponse(200, event, "Event has been fetched"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Update event plan
const updateEvent = async (request, response) => {
    try 
    {
        // Sanitize ID
        const id = request.params.id;
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Get and validate field values
        const { name, description, price, startDate, thumbnailUrl = "" } = request.body;

        // Validate price
        if(!Number(price) || Number(price) <= 0) throw new ApiError(400, "Price cannot be negative");

        // Prepare payload
        const payload = { name, description, price:Number(price), startDate, thumbnailUrl };

        // Update
        const event = await Event.findByIdAndUpdate(id, payload, { new:true }).select("name description price startDate isLive thumbnailUrl createdBy").lean();
        if(!event) throw new ApiError(404, "Event not found");

        // Response
        return response.status(200).json(new ApiResponse(200, event, "Event has been updated"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Delete event plan
const deleteEvent = async (request, response) => {
    try 
    {
        // Sanitize ID
        const id = request.params.id;
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        // Find event
        const event = await Event.findById(id)
        if(!event) throw new ApiError(404, "Event not found");

        // Delete from cloudflare and db
        const [isDeleted, deletedEvent] = await Promise.all([
            event.stream.uid ? cloudflare.deleteLiveInput(event.stream.uid) : Promise.resolve(),
            Event.findByIdAndDelete(id).lean()
        ]);

        // Validate
        if(!isDeleted) throw new ApiError(500, "Failed to delete live input from cloudlfare");
        if(!deletedEvent) throw new ApiError(500, "Failed to delete event from database");

        // Response
        return response.status(200).json(new ApiResponse(200, event, "Event has been deleted"));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Go live
const goLive = async (request, response) => {
    try 
    {
        // Sanitize Event ID
        const { id } = request.params;
        if(!id) throw new ApiError(404, "Event ID is missing");
        if(!isValidObjectId(id)) throw new ApiError(400, "Invalid mongodb ID");

        const { isLive } = request.body;
        const event = await Event.findByIdAndUpdate(id, { isLive }, { new:true });
        if(!event) throw new ApiError(404, "Event not found");

        // Message
        const message = event.isLive ? "Event has been started" : "Event has ended";     

        // Response
        return response.status(200).json(new ApiResponse(200, { _id:id, isLive:event.isLive }, message));
    }
    catch(error) 
    {
        throw error;
    }
};

// Go live
const joinEvent = async (request, response) => {
    let memberId;
    try 
    {
        // Get IDs
        const { id:eventId } = request.params;
        const { uid = null, profileId = null } = request.body;

        // Sanitize event and user IDS
        if(!eventId) throw new ApiError(400, "Event ID is missing");
        if(!uid) throw new ApiError(400, "Firebase ID is missing");
        if(!isValidObjectId(eventId)) throw new ApiError(400, "Event ID is not a valid MongoDB ID");

        // Find event and user
        const [event, user] = await Promise.all([
            Event.findById(eventId),
            User.findOne({ uid })
        ]);
        if(!event) throw new ApiError(404, "Event not found! Invalid Event ID");
        if(!user) throw new ApiError(404, "User not found! Invalid Firebase ID");

        // Subscription based validation
        const { subscription } = user;
        if(!subscription.isActive) throw new ApiError(403, "No active subscription found"); 

        if(subscription.type === "global")
        {
            // Sanitize profile ID
            if(!profileId) throw new ApiError(400, "Profile ID is missing");
            if(!isValidObjectId(profileId)) throw new ApiError(400, "Profile ID is not a valid MongoDB ID");

            // Find profile
            const profile = await Profile.findById(profileId);
            if(!profile) throw new ApiError(404, "Profile not found");
            memberId = profileId;
        }
        else if(subscription.type === "event")
        {
            const access = await EventAccess.findOne({ eventId:eventId, userId:user._id });
            if(!access) throw new ApiError(403, "Access denied! Please purchase this event to continue");
            memberId = user._id;
        }
        else
        {
            throw new ApiError(403, "You do not have access to events. Please complete the payment first.");
        }

        // If event is not live
        if(!event.isLive) throw new ApiError(400, "The event is not live at the moment");         

        // Push member to event members array
        const join = await Event.findByIdAndUpdate(eventId, { $addToSet:{ members:memberId } });
        if(!join) throw new ApiError(500, "Failed to join event!");

        // Response
        return response.status(200).json(new ApiResponse(200, null, `You have joined to ${event.name}`));
    }
    catch(error) 
    {
        throw error;
    }
};

module.exports = { createEvent, fetchAllEvents, fetchSingleEvent, updateEvent, deleteEvent, goLive, joinEvent };