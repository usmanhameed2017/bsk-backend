const { allowedOrigins } = require("../constants");

const corsOptions = {
    origin:allowedOrigins,
    credentials:true,
    methods:["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders:["Content-Type", "Authorization", "CSRF-Token", "X-App-Type"]
};

const cookieOptions = {
    httpOnly:true,
    secure:true,
    maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
    signed:true,
    sameSite:"none"
};

module.exports = { corsOptions, cookieOptions };