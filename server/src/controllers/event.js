const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { isValidObjectId, Types } = require("mongoose");
const { isProduction, emptyArray } = require("../constants");
const Event = require("../models/event");
const { cloudflare } = require("../service/cloudflare");
const User = require("../models/user");
const Profile = require("../models/profile");
const EventAccess = require("../models/eventAccess");
const Payment = require("../models/payment");
const Stripe = require("stripe");
const paypal = require('@paypal/checkout-server-sdk');
const { deleteCacheByPattern } = require("../redis/cache");

// Create event
const createEvent = async (request, response) => {
    let streamData;
    let imageId = request.body.thumbnail?.id;
    try 
    {
        // Get fields
        const { name, price } = request.body;
        request.body.createdBy = request.user._id;

        // Validate name and price
        if(!name) throw new ApiError(400, "Event name is required");
        if(!Number(price) || Number(price) <= 0) throw new ApiError(400, "Price cannot be negative");

        // Generate live stream key from Cloudflare
        streamData = await cloudflare.generateLiveStreamKey(name);
        if(!streamData)
        {
            await cloudflare.deleteImage(imageId);
            throw new ApiError(500, "Failed to generate live stream key");  
        }

        // Set thumbnail
        if(imageId) request.body.thumbnail.url = `https://imagedelivery.net/${process.env.ACCOUNT_HASH}/${imageId}/public`;

        // Prepare payload for stream info
        const streamPayload = {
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
        const event = await Event.create({ ...request.body, ...streamPayload });
        if(!event)
        {
            await cloudflare.deleteImage(imageId);
            await cloudflare.deleteLiveInput(streamData.uid);
            throw new ApiError(400, "Failed to create event");
        }

        // Response
        return response.status(201).json(new ApiResponse(201, event, "Event has been created"));
    } 
    catch(error) 
    {
        await cloudflare.deleteImage(imageId);
        await cloudflare.deleteLiveInput(streamData?.uid);
        throw error;
    }
};

// Fetch events
// const fetchAllEvents = async (request, response) => {
//     try 
//     {
//         const { role = null, userId = null } = request.query;
//         if(!role) throw new ApiError(400, "The user's role is required to process this request");
//         if(role !== "user" && role !== "admin") throw new ApiError(400, "Invalid user role! Allowed roles: user, admin");

//         // Pagination options
//         const { page, limit, search } = request.paginate;

//         // Search filter
//         const searchFilter = search ? { name:{ $regex:search, $options:"i" } } : {};
        
//         // Set projection
//         let projection = { members:0, __v:0, updatedAt:0, thumbnail:0, EventAccess:0 };
//         if(role !== "admin")
//         {
//             projection.stream = 0;
//             projection.thumbnail = 0;
//         }

//         // Aggregation
//         const aggregation = Event.aggregate([
//             { $match:searchFilter },
//             {
//                 $lookup:{
//                     from:"admins",
//                     localField:"createdBy",
//                     foreignField:"_id",
//                     as:"createdBy",
//                     pipeline:[
//                         { $project:{ username:1 } }
//                     ]
//                 }
//             },
//             { $unwind:"$createdBy" },
//             {
//                 $lookup:{
//                     from:"eventaccesses",
//                     localField:"_id",
//                     foreignField:"eventId",
//                     as:"EventAccess"
//                 }
//             },
//             {
//                 $addFields:{
//                     createdBy:"$createdBy.username",
//                     viewersWatching: { $size:"$members" },
//                     soldOuts:{ $size:"$EventAccess" },
//                     revenueGeneratedByThisEvent: { $multiply: [{ $size: "$EventAccess" }, "$price"] },
//                     thumbnailUrl:"$thumbnail.url",
//                     streamUrl:"$stream.streamUrl"
//                 }
//             },
//             { $sort:{ createdAt:-1 } },
//             { $project:projection }
//         ]);

//         // Execute query
//         const events = await Event.aggregatePaginate(aggregation, { page, limit });

//         // If not found
//         if(!events.docs.length) return response.status(200).json(new ApiResponse(200, emptyArray, "No events found"));

//         // Response
//         return response.status(200).json(new ApiResponse(200, events, "Events have been fetched"));
//     } 
//     catch(error) 
//     {
//         throw error;
//     }
// };


// Fetch events
const fetchAllEvents = async (request, response) => {
    try 
    {
        const { role = null, userId = null } = request.query;
        if(!role) throw new ApiError(400, "The user's role is required to process this request");
        if(role !== "user" && role !== "admin") throw new ApiError(400, "Invalid user role! Allowed roles: user, admin");

        // Validate userId (if provided)
        let safeUserId = null;
        if(userId)
        {
            if(!isValidObjectId(userId))throw new ApiError(400, "Invalid user ID");
            safeUserId = new Types.ObjectId(String(userId));
        }

        // Pagination options
        const { page, limit, search } = request.paginate;

        // Search filter
        const searchFilter = search ? { name:{ $regex:search, $options:"i" } } : {};
        
        // Set projection
        let projection = {
            members:0,
            __v:0,
            updatedAt:0,
            thumbnail:0,
            EventAccess:0,
            userPurchase:0,
            userSubscription:0,
            isGlobalSubscriber:0
        };

        if(role !== "admin")
        {
            projection.stream = 0;
            projection.thumbnail = 0;
        }

        // Aggregation
        const aggregation = Event.aggregate([
            { $match:searchFilter },

            // Event creator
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

            // All purchases for event
            {
                $lookup:{
                    from:"eventaccesses",
                    localField:"_id",
                    foreignField:"eventId",
                    as:"EventAccess"
                }
            },

            // Current user purchase check
            {
                $lookup:{
                    from:"eventaccesses",
                    let:{ eventId:"$_id" },
                    pipeline:[
                        {
                            $match:{
                                $expr:{
                                    $and:[
                                        { $eq:["$eventId", "$$eventId"] },
                                        { $eq:["$userId", safeUserId] }
                                    ]
                                }
                            }
                        }
                    ],
                    as:"userPurchase"
                }
            },

            // User subscription lookup
            {
                $lookup:{
                    from:"users",
                    let:{ userId:safeUserId },
                    pipeline:[
                        {
                            $match:{
                                $expr:{ $eq:["$_id", "$$userId"] }
                            }
                        },
                        {
                            $project:{
                                "subscription.type":1,
                                _id:0
                            }
                        }
                    ],
                    as:"userSubscription"
                }
            },

            // Check global subscription
            {
                $addFields:{
                    isGlobalSubscriber:{
                        $cond:{
                            if:{
                                $eq:[
                                    { $arrayElemAt:["$userSubscription.subscription.type", 0] },
                                    "global"
                                ]
                            },
                            then:true,
                            else:false
                        }
                    }
                }
            },

            // Final computed fields
            {
                $addFields:{
                    createdBy:"$createdBy.username",
                    viewersWatching:{ $size:"$members" },
                    soldOuts:{ $size:"$EventAccess" },
                    revenueGeneratedByThisEvent:{
                        $multiply:[{ $size:"$EventAccess" }, "$price"]
                    },
                    thumbnailUrl:"$thumbnail.url",
                    streamUrl:"$stream.streamUrl",

                    // Purchase flag
                    hasPurchased:{
                        $cond:{
                            if:"$isGlobalSubscriber",
                            then:true,
                            else:{
                                $cond:{
                                    if:{ $gt:[{ $size:"$userPurchase" }, 0] },
                                    then:true,
                                    else:false
                                }
                            }
                        }
                    }
                }
            },

            { $sort:{ createdAt:-1 } },
            { $project:projection }
        ]);

        // Execute query
        const events = await Event.aggregatePaginate(aggregation, { page, limit });

        // If not found
        if(!events.docs.length) return response.status(200).json(new ApiResponse(200, [], "No events found"));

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
        const event = await Event.findByIdAndDelete(id);
        if(!event) throw new ApiError(404, "Event not found");

        // Delete from cloudflare and db
        const [isDeletedLiveInputs, isDeletedImage] = await Promise.all([
            event.stream.uid ? cloudflare.deleteLiveInput(event.stream.uid) : Promise.resolve(),
            event.thumbnail?.id ? cloudflare.deleteImage(event.thumbnail?.id) : Promise.resolve(),
        ]);

        // Confirm deletion
        if(!isDeletedLiveInputs) throw new ApiError(500, "Failed to delete live input from cloudflare");
        if(!isDeletedImage) throw new ApiError(500, "Failed to delete thmubnail image from cloudflare");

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
        // Sanitize IDs
        const { id:eventId, uid } = request.params;
        if(!uid) throw new ApiError(400, "Firebase ID is required");
        if(!eventId) throw new ApiError(404, "Event ID is required");
        if(!isValidObjectId(eventId)) throw new ApiError(400, "Event ID is not a valid MongoDB ID");
        const deviceType = request.get("x-app-type");
        if(!deviceType) throw new ApiError(400, "Device type is missing");
        if(deviceType.toLowerCase() !== "web" && deviceType.toLowerCase() !== "mobile") throw new ApiError(400, "Unrecognized device type");

        // Find event and user
        const [event, user] = await Promise.all([
            Event.findById(eventId).lean(),
            User.findOne({ uid:uid }).select("_id subscription").lean(),
        ]);

        // Validate event and user
        if(!user) throw new ApiError(404, "User not found! Invalid Firebase ID");
        if(!event) throw new ApiError(404, "Event not found! Invalid Event ID");

        // Prevent multiple payments
        const hasPaid = await EventAccess.findOne({ eventId:eventId, userId:user._id }).lean();
        if(hasPaid) return response.status(200).json(new ApiResponse(200, null, "You've already paid for this event"));

        // Prevent users with active global subscription type
        const { subscription } = user;
        if(subscription.isActive && subscription.status === "active" && subscription.type === "global")
        {
            return response.status(200)
            .json(new ApiResponse(200, null, "User with active global subscription type aren't suppose to pay for events"));
        }

        // Extract event info
        const { name, description, price } = event;

        // Stripe instance
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

        // Create session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "payment",
            line_items: [{
                price_data: {
                    currency: "usd",
                    unit_amount: price * 100,
                    product_data: { 
                        name: `${name} Event`,
                        description: description,
                        images: ["https://ik.imagekit.io/usman2017/bskTvLogo.png"],
                        metadata:{
                            brand: "BSK-TV",
                            category: "Event Streaming Subscription"
                        }
                    },
                },
                quantity: 1,
            }],
            metadata: { userId:String(user._id), eventId:(String(eventId)), name, description, amount:price, deviceType },
            success_url: `${process.env.BACKEND_URL}/api/v1/event/payment/stripe/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.BACKEND_URL}/api/v1/event/payment/stripe/cancel`
        });

        // Validate
        if(!session) throw new ApiError(400, "Stripe session creation failed");

        // Response
        return response.status(200).json(new ApiResponse(200, session.url, `Checkout url generated for ${name} Event`));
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
        const existing = await Payment.findOne({ transactionId: session.id });
        if(existing) return response.status(200).json(new ApiResponse(200, null, "Payment already processed"));

        // Check payment status
        if(session.payment_status === "paid") 
        {
            // Get metadata
            const { userId, eventId, name, description, amount, deviceType } = session.metadata;
            if(!isValidObjectId(userId)) throw new ApiError(400, "Invalid Mongodb ID inside metadata of event-based stripe payment");

            // Payment payload
            const paymentPayload = { 
                user:userId, 
                gateway:"Stripe", 
                transactionId:session.id, 
                plan:`Event - ${name}`,
                description, 
                amount:Number(amount), 
                currency:"USD", 
                metadata:session.metadata,
                subscriptionType:"event"
            };

            // Subscription payload
            const subscriptionPayload = { 
                gateway:"Stripe", 
                transactionId:session.id, 
                plan:`Event - ${name}`, 
                description, 
                amount:Number(amount), 
                isActive:true, 
                status:"active",
                type:"event"
            };
            
            // Save parallel
            const [payment, user, eventAccess] = await Promise.all([
                Payment.create(paymentPayload),
                User.findByIdAndUpdate(userId, { subscription:subscriptionPayload }, { new:true }),
                EventAccess.create({ eventId:eventId, userId:userId })
            ]);

            // Validate payment and user
            if(!payment) throw new ApiError(400, "Failed to add payment in DB")
            if(!user) throw new ApiError(400, "Failed to save subscription in DB");
            if(!eventAccess) throw new ApiError(400, "Failed to save subscription in event access");

            // Delete old cache
            await deleteCacheByPattern(`payments*`);
            await deleteCacheByPattern(`users*`);
            await deleteCacheByPattern(`user:${userId}*`);
            await deleteCacheByPattern(`user:${user.uid}*`);

            // Response for mobile
            if(deviceType.toLowerCase() === "mobile")
            {
                return response.status(200)
                .json(new ApiResponse(200, null, `Payment verified & subscription activated for ${name} event`));
            }
            
            // Response for desktop/web
            return response.status(303).redirect(`${process.env.WEB_ORIGIN}/my-events`);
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

// PayPal environment setup
const environment = isProduction
? new paypal.core.LiveEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET)
: new paypal.core.SandboxEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET);

// PayPal client
const paypalClient = new paypal.core.PayPalHttpClient(environment);

// Pay for event (PayPal)
const payForEventWithPaypal = async (request, response) => {
    try 
    {
        // Sanitize IDs
        const { id:eventId, uid } = request.params;
        if(!uid) throw new ApiError(400, "Firebase ID is required");
        if(!eventId) throw new ApiError(404, "Event ID is required");
        if(!isValidObjectId(eventId)) throw new ApiError(400, "Event ID is not a valid MongoDB ID");
        const deviceType = request.get("x-app-type");
        if(!deviceType) throw new ApiError(400, "Device type is missing");
        if(deviceType.toLowerCase() !== "web" && deviceType.toLowerCase() !== "mobile") throw new ApiError(400, "Unrecognized device type");

        // Find event and user
        const [event, user] = await Promise.all([
            Event.findById(eventId).lean(),
            User.findOne({ uid:uid }).select("_id subscription").lean(),
        ]);

        // Validate event and user
        if(!user) throw new ApiError(404, "User not found! Invalid Firebase ID");
        if(!event) throw new ApiError(404, "Event not found! Invalid Event ID");

        // Prevent multiple payments
        const hasPaid = await EventAccess.findOne({ eventId:eventId, userId:user._id }).lean();
        if(hasPaid) return response.status(200).json(new ApiResponse(200, null, "You've already paid for this event"));

        // Prevent users with active global subscription type
        const { subscription } = user;
        if(subscription.isActive && subscription.status === "active" && subscription.type === "global")
        {
            return response.status(200)
            .json(new ApiResponse(200, null, "User with active global subscription type aren't suppose to pay for events"));
        }

        // Extract event info
        const { name, description, price } = event;   

        // Create order request
        const orderRequest = new paypal.orders.OrdersCreateRequest();
        orderRequest.requestBody({
            intent: "CAPTURE",
            purchase_units: [{
                amount: {
                    currency_code: "USD",
                    value: Number(price).toFixed(2),
                },
                description: `${name} Event`,
                custom_id: user._id.toString(),
            }],
            application_context: {
                brand_name: "BSK-TV",
                return_url: `${process.env.BACKEND_URL}/api/v1/payment/paypal/capture-order?eventId=${eventId}userId=${user._id}&name=${name}&description=${encodeURIComponent(description)}&amount=${price}&deviceType=${encodeURIComponent(deviceType)}`,
                cancel_url: `${process.env.BACKEND_URL}/api/v1/payment/paypal/cancel`,
            },
        });

        // Execute order request
        const order = await paypalClient.execute(orderRequest);

        // Get approval link
        const approvalLink = order?.result?.links?.find(link => link?.rel === "approve")?.href;

        // Response
        return response.status(200).json(new ApiResponse(200, { approvalLink, orderId:order.result.id }, `PayPal order created for ${name} Event`));
    } 
    catch(error) 
    {
        throw error;
    }
};

// Verify Payment Success
const verifyPaypalPaymentForEvent = async (request, response) => {
    try 
    {
        // Get token from query string
        const { token, eventId, userId, name, description, amount, deviceType } = request.query;
        if(!token || eventId || !userId || !name) throw new ApiError(400, "Missing required fields");
        if(!isValidObjectId(userId)) throw new ApiError(400, "Invalid Mongodb ID inside query paramter");

        // Create capture request
        const captureRequest = new paypal.orders.OrdersCaptureRequest(token);
        captureRequest.requestBody({});

        // Execute capture request
        const capture = await paypalClient.execute(captureRequest);

        // Prevent dual payment
        const existing = await Payment.findOne({ transactionId: token });
        if(existing) return response.status(200).json(new ApiResponse(200, null, "Payment already processed"));        

        if(capture.result.status === "COMPLETED") 
        {
            // Payment payload
            const paymentPayload = { 
                user:userId, 
                gateway:"PayPal", 
                transactionId:token, 
                plan:`Event - ${name}`, 
                description, 
                amount:Number(amount), 
                currency:"USD", 
                metadata:{},
                subscriptionType:"event"
            };

            // Subscription paylaod
            const subscriptionPayload = { 
                gateway:"PayPal", 
                transactionId:token, 
                plan:`Event - ${name}`, 
                description, 
                amount:Number(amount), 
                startDate, 
                endDate, 
                isActive:true, 
                status:"active",
                type:"event"
            };
            
            // Save parallel
            const [payment, user, eventAccess] = await Promise.all([
                Payment.create(paymentPayload),
                User.findByIdAndUpdate(userId, { subscription:subscriptionPayload }, { new:true }),
                EventAccess.create({ eventId:eventId, userId:userId })
            ]);

            // Validate payment and user
            if(!payment) throw new ApiError(400, "Failed to add payment in DB")
            if(!user) throw new ApiError(400, "Failed to save subscription in DB");
            if(!eventAccess) throw new ApiError(400, "Failed to save subscription in event access");

            // Delete old cache
            await deleteCacheByPattern(`payments*`);
            await deleteCacheByPattern(`users*`);
            await deleteCacheByPattern(`user:${userId}*`);
            await deleteCacheByPattern(`user:${user.uid}*`);
            
            // Response for mobile
            if(deviceType.toLowerCase() === "mobile")
            {
                return response.status(200)
                .json(new ApiResponse(200, null, `Payment verified & subscription activated for ${name} event`));
            }
            
            // Response for desktop/web
            return response.status(303).redirect(`${process.env.WEB_ORIGIN}/my-events`);           
        } 
        else 
        {
            throw new ApiError(400, "Payment not completed");
        }
    } 
    catch (error) 
    {
        throw error;
    }
};

// PayPal cancel payment
const cancelPaypalPaymentForEvent = async (request, response) => {
    throw new ApiError(400, "PayPal payment failed");
};

module.exports = { 
    createEvent, fetchAllEvents, fetchSingleEvent, updateEvent, deleteEvent, 
    goLive, joinEvent, leaveEvent,
    payForEventWithStripe, verifyStripePaymentForEvent, cancelStripePaymentForEvent,
    payForEventWithPaypal, verifyPaypalPaymentForEvent, cancelPaypalPaymentForEvent
};