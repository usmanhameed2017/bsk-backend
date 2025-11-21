const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { isValidObjectId } = require("mongoose");
const { isProduction, emptyArray } = require("../constants");
const Event = require("../models/event");
const { cloudflare } = require("../service/cloudflare");
const User = require("../models/user");
const Profile = require("../models/profile");
const EventAccess = require("../models/eventAccess");
const Payment = require("../models/payment");
const Stripe = require("stripe");
const paypal = require('@paypal/checkout-server-sdk');
const { deviceDetector } = require("../utils/deviceDetector");
const { deleteCacheByPattern } = require("../redis/cache");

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

// Join event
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

// Leave event
const leaveEvent = async (request, response) => {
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
        
        // Who is leaving
        const { subscription } = user;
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
            memberId = user._id;
        }
        else
        {
            memberId = "";
        }

        // Remove member from event members array
        const leave = await Event.findByIdAndUpdate(eventId, { $pull:{ members:memberId } });
        if(!leave) throw new ApiError(500, "Failed to leave event!");

        // Response
        return response.status(200).json(new ApiResponse(200, null, `You have left ${event.name} event`));
    }
    catch(error) 
    {
        throw error;
    }
};

// Pay for event (Stripe)
const payForEventWithStripe = async (request, response) => {
    try 
    {
        // Sanitize Event ID
        const { id:eventId } = request.params;
        if(!eventId) throw new ApiError(404, "Event ID is missing");
        if(!isValidObjectId(eventId)) throw new ApiError(400, "Event ID is not a valid MongoDB ID");

        // Get data
        const { uid, eventName, description = "-", amount } = request.body;
        if(!uid) throw new ApiError(404, "Firebase ID is required");
        if(!eventName) throw new ApiError(400, "Event name is required");
        if(!amount || amount <= 0) throw new ApiError(404, "Amount is required");

        // Validate user and subscription data through server
        const [event, user] = await Promise.all([
            Event.findById(eventId).lean(),
            User.findOne({ uid:uid }).select("_id").lean(),
        ]);

        if(!user) throw new ApiError(404, "User not found! Invalid firebase ID");
        if(!event) throw new ApiError(404, "Event not found! Invalid Event ID");
        if(eventName !== event.name) throw new ApiError(400, "Event name mismatch");
        if(Number(amount) !== Number(event.price)) throw new ApiError(400, "Amount mismatch");

        // Detect device type
        const { deviceType } = deviceDetector(request);

        // Stripe instance
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

        // Create session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "payment",
            line_items: [{
                price_data: {
                    currency: "usd",
                    unit_amount: amount * 100,
                    product_data: { 
                        name: `${eventName} Event`,
                        description: "BSK-TV Streaming Platform – Enjoy ad-free HD entertainment.",
                        images: ["https://ik.imagekit.io/usman2017/bskTvLogo.png"],
                        metadata:{
                            brand: "BSK-TV",
                            category: "Event Streaming Subscription"
                        }
                    },
                },
                quantity: 1,
            }],
            metadata: { _id:String(user._id), eventId:(String(eventId)), eventName, description, amount, deviceType },
            success_url: `${process.env.BACKEND_URL}/api/v1/event/payment/stripe/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.BACKEND_URL}/api/v1/event/payment/stripe/cancel`
        });

        // Validate
        if(!session) throw new ApiError(400, "Stripe session creation failed");

        // Response
        return response.status(200).json(new ApiResponse(200, session.url, "Checkout url generated for event-based subscription"));
    } 
    catch (error) 
    {
        throw error;
    }
};

// Verify Payment Success
const verifyStripePaymentForEvent = async (request, response) => {
    try 
    {
        // Validate session ID
        const { session_id } = request.query;
        if(!session_id) throw new ApiError(400, "Session ID is missing");

        // Stripe instance
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

        // Get checkout session details
        const session = await stripe.checkout.sessions.retrieve(session_id);

        // Validate session
        if(!session || !session.id) throw new ApiError(404, "Session not found");

        // Prevent dual payment
        const existing = await Payment.findOne({ subscriptionId: session.id });
        if(existing) return response.status(200).json(new ApiResponse(200, null, "Payment already processed"));

        // Check payment status
        if(session.payment_status === "paid") 
        {
            // Get metadata
            const { _id, eventId, eventName, description, amount, deviceType } = session.metadata;
            if(!isValidObjectId(_id)) throw new ApiError(400, "Invalid Mongodb ID inside metadata of event-based stripe payment");

            // Payment payload
            const paymentPayload = { 
                user:_id, 
                gateway:"Stripe", 
                subscriptionId:session.id, 
                plan:"Event",
                description, 
                amount:Number(amount), 
                currency:"USD", 
                metadata:session.metadata,
                subscriptionType:"event"
            };

            // Subscription payload
            const subscriptionPayload = { 
                gateway:"Stripe", 
                subscriptionId:session.id, 
                plan:"Event", 
                description, 
                amount:Number(amount), 
                isActive:true, 
                status:"active",
                type:"event"
            };
            
            // Save parallel
            const [payment, user, eventAccess] = await Promise.all([
                Payment.create(paymentPayload),
                User.findByIdAndUpdate(_id, { subscription:subscriptionPayload }, { new:true }),
                EventAccess.create({ eventId:eventId, userId:_id })
            ]);

            // Validate payment and user
            if(!payment) throw new ApiError(400, "Failed to add payment in DB")
            if(!user) throw new ApiError(400, "Failed to save subscription in DB");
            if(!eventAccess) throw new ApiError(400, "Failed to save subscription in event access");

            // Delete old cache
            await deleteCacheByPattern(`payments*`);

            // Response for mobile
            // if(deviceType === "mobile") return response.status(200).json(new ApiResponse(200, null, "Payment verified & subscription activated"));

            // Response
            return response.status(200).json(new ApiResponse(200, null, `Payment verified & subscription activated for ${eventName} event`));

            // Response for desktop/web
            // return response.status(303).redirect(process.env.WEB_ORIGIN);
        } 
        else 
        {
            throw new ApiError(400, "Payment not completed");
        }
    } 
    catch(error) 
    {
        throw error;
    }
};

// Stripe cancel payment
const cancelStripePaymentForEvent = async (request, response) => {
    throw new ApiError(400, "Stripe payment failed");
};

module.exports = { 
    createEvent, fetchAllEvents, fetchSingleEvent, updateEvent, deleteEvent, 
    goLive, joinEvent, leaveEvent,
    payForEventWithStripe, verifyStripePaymentForEvent, cancelStripePaymentForEvent 
};