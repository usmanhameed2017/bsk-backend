const jwt = require("../service/jwt");
const ApiError = require("../utils/ApiError");
const { getAccessToken } = require("../utils/getAccessToken");
const { ACCESS_TOKEN_SECRET1, ACCESS_TOKEN_SECRET2 } = process.env;

// Verify user authentication
const authentication = (type) => (request, response, next) => {
    // Type safety
    if(!["user", "admin", "universal"].includes(type)) throw new ApiError(500, "Invalid authentication type configuration");

    // Get access token
    const accessToken = getAccessToken(request);
    if(!accessToken) throw new ApiError(401, "Unauthorized: Please login first");

    // For universal
    if(type === "universal")
    {
        // Verify access token
        const user = jwt.verifyAccessToken(accessToken, ACCESS_TOKEN_SECRET1) 
        || jwt.verifyAccessToken(accessToken, ACCESS_TOKEN_SECRET2);
        if(!user) throw new ApiError(401, "Unauthorized: Invalid or expired token");

        request.user = user;
        request.accessToken = accessToken;
        return next();
    }

    // Get secret
    const secret = type === "user" ? ACCESS_TOKEN_SECRET1 : ACCESS_TOKEN_SECRET2;

    // Verify access token based on type
    const user = jwt.verifyAccessToken(accessToken, secret);
    if(!user) throw new ApiError(401, "Unauthorized: Invalid or expired token");

    request.user = user;
    request.accessToken = accessToken;
    return next();
};

// Authorization based on role
const authorization = (...roles) => (request, response, next) => {
    if(!request.user) throw new ApiError(401, "Unauthorized: Please login first");
    if(!roles.includes(request.user.role)) throw new ApiError(403, "Access denied");
    return next();
};

module.exports = { authentication, authorization };