const jwt = require("../service/jwt");
const ApiError = require("../utils/ApiError");

// Verify authentication
const authentication = (request, response, next) => {
    const token = request.signedCookies?.accessToken || request.headers?.["authorization"]?.split(" ")?.[1] || null;
    if(!token) throw new ApiError(401, "Unauthorized access! Please login first");

    const user = jwt.verifyAccessToken(token);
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

module.exports = { authentication, authorization };