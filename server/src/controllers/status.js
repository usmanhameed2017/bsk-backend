const ApiResponse = require("../utils/ApiResponse");

// Server status
const serverStatus = (request, response) => {
    return response.status(200).json(new ApiResponse(200, null, "Hello from Usman Hameed! Server is up and running"));
};

module.exports = serverStatus;