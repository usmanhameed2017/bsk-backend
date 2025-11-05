const jwt = require("../service/jwt");
const ApiError = require("../utils/ApiError");
const { getAccessToken } = require("../utils/getAccessToken");
const { ACCESS_TOKEN_SECRET1, ACCESS_TOKEN_SECRET2 } = process.env;

// Verify user authentication
const authentication = (type) => (request, response, next) => {
    // Type safety
    if(!["user", "admin"].includes(type)) throw new ApiError(500, "Invalid authentication type configuration");

    // Get access token
    const accessToken = getAccessToken(request);
    if(!accessToken) throw new ApiError(401, "Unauthorized access! Please login first");

    // Get secret
    const secret = type === "user" ? ACCESS_TOKEN_SECRET1 : ACCESS_TOKEN_SECRET2;

    // Verify access token based on type
    const user = jwt.verifyAccessToken(accessToken, secret);
    if(!user) throw new ApiError(401, "Unauthorized! Invalid access token");

    request.user = user;
    request.accessToken = accessToken;
    return next();
};

// Authorization based on role
const authorization = (...roles) => (request, response, next) => {
    if(!request.user) throw new ApiError(401, "Unauthorized access! Please login first");
    if(!roles.includes(request.user.role)) throw new ApiError(403, "Access denied");
    return next();
};

module.exports = { authentication, authorization };