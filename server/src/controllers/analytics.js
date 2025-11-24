const Category = require("../models/category");
const Event = require("../models/event");
const Genre = require("../models/genre");
const Payment = require("../models/payment");
const User = require("../models/user");
const Video = require("../models/video");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");

// Fetch analytics for admin dashboard
const fetchAnalytics = async (request, response) => {
    try 
    {
        const [totalUsers, verifiedUsers, videosUploaded, mostLikedVideo, mostViewedVideo, totalRevenue, totalCategories, totalGenres, 
        totalEvents, upcomingEvents, activeSubscriptions, totalPurchases, newSignups, monthlyRevenueData] = await Promise.all([
            // Total users
            User.find({}).countDocuments(),

            // Verified users
            User.find({ $or:[{ "isVerified.email":true }, { "isVerified.phone":true }] }).countDocuments(),

            // Total videos uploaded and most liked video
            Video.find().countDocuments(),

            // Most liked video
            Video.findOne().sort({ likesCount: -1 }).select('title likesCount').lean(),    

            // Most viewed video
            Video.findOne().sort({ viewsCount: -1 }).select('title viewsCount').lean(),

            // Total revenue generated
            Payment.aggregate([
                { $group:{
                    _id:null,
                    totalRevenue:{ $sum:"$amount" }
                } }
            ]),

            // Total categtories
            Category.find({}).countDocuments(),

            // Total genres
            Genre.find({}).countDocuments(),

            // Total Events
            Event.find({}).countDocuments(),

            // Upcoming Events
            Event.find({ startDate:{ $gt:new Date() } }).countDocuments(),            
            
            // Total active subscriptions
            User.find({ "subscription.isActive":true, "subscription.status":"active" }).countDocuments(),

            // Total purchases
            Payment.find({}).countDocuments(),            

            // New signups
            User.find({
                $expr: {
                    $and: [
                        { $eq: [ { $year: "$createdAt" }, new Date().getFullYear() ] },
                        { $eq: [ { $month: "$createdAt" }, new Date().getMonth() + 1 ] }
                    ]
                }
            }).countDocuments(),
            
            // Monthly revenue
            Payment.aggregate([
                {
                    $match: {
                        createdAt: {
                            $gte: new Date(new Date().getFullYear(), 0, 1),
                            $lte: new Date()
                        }
                    }
                },
                {
                    $group: {
                        _id: { month: { $month: "$createdAt" } },
                        revenue: { $sum: "$amount" }
                    }
                },
                { $sort: { "_id.month": 1 } }
            ])          
        ]);

        // Create full 12 months array
        const monthlyRevenue = Array.from({ length: 12 }, (_, i) => {
            const monthData = monthlyRevenueData.find(m => m._id.month === i + 1);
            return monthData ? monthData.revenue : 0;
        });        

        // Prepare payload
        const payload = {
            totalUsers: totalUsers || 0,
            verifiedUsers: verifiedUsers || 0,
            videosUploaded: videosUploaded || 0,
            mostLikedVideo: mostLikedVideo ? { title:mostLikedVideo.title, likesCount:mostLikedVideo.likesCount } : null,
            mostViewedVideo: mostViewedVideo ? { title:mostViewedVideo.title, viewsCount:mostViewedVideo.viewsCount } : null,
            totalRevenue: totalRevenue?.[0]?.totalRevenue || 0,
            totalCategories: totalCategories || 0,
            totalGenres: totalGenres || 0,
            totalEvents: totalEvents || 0,
            upcomingEvents: upcomingEvents || 0,
            activeSubscriptions: activeSubscriptions || 0,
            newSignups:newSignups || 0,
            totalPurchases:totalPurchases || 0,
            monthlyRevenue: monthlyRevenue
        };

        // Response
        return response.status(200).json(new ApiResponse(200, payload, "Analytics have been fetched"));
    } 
    catch(error) 
    {
        throw new ApiError(500, error.message);
    }
};

module.exports = { fetchAnalytics };