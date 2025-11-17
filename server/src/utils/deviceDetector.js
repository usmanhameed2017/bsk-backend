// Device detector
const deviceDetector = (request) => {
    let deviceType = "desktop";
    const userAgent = request.headers["user-agent"];
    if(/mobile|android|iphone|ipad|ipod/i.test(userAgent)) deviceType = "mobile";
    return { deviceType };     
};

module.exports = { deviceDetector };