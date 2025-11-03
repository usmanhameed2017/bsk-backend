const jwt = require("../service/jwt");
const ApiError = require("../utils/ApiError");
const { ACCESS_TOKEN_SECRET1, ACCESS_TOKEN_SECRET2 } = process.env;

// Verify user authentication
const userAuthentication = (request, response, next) => {
    const token = request.signedCookies?.accessToken || request.headers?.["authorization"]?.split(" ")?.[1] || null;
    if(!token) throw new ApiError(401, "Unauthorized access! Please login first");

    const user = jwt.verifyAccessToken(token, ACCESS_TOKEN_SECRET1);
    if(!user) throw new ApiError(401, "Unauthorized! Invalid access token");

    request.user = user || null;
    return next();
};

// Verify admin authentication
const adminAuthentication = (request, response, next) => {
    const token = request.signedCookies?.accessToken || request.headers?.["authorization"]?.split(" ")?.[1] || null;
    if(!token) throw new ApiError(401, "Unauthorized access! Please login first");

    const user = jwt.verifyAccessToken(token, ACCESS_TOKEN_SECRET2);
    if(!user) throw new ApiError(401, "Unauthorized! Invalid access token");

    request.user = user || null;
    return next();
};

// Authorization based on role
const authorization = (roles = []) => {
    return (request, response, next) => {
        if(!request.user) throw new ApiError(401, "Unauthorized access! Please login first");
        if(!roles.includes(request.user.role)) throw new ApiError(403, "Access denied");
        return next();
    }
};

module.exports = { userAuthentication, adminAuthentication, authorization };