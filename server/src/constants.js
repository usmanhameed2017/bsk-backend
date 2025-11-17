// Ports and origins
const port = process.env.PORT || 8000;
const allowedOrigins = [process.env.WEB_ORIGIN, process.env.ADMIN_ORIGIN];

// Database
const mongoURL = process.env.MONGO_URL;
const dbName = process.env.DB_NAME;

// JWT
const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;
const accessTokenExpiry = process.env.ACCESS_TOKEN_EXPIRY;

// Cookie parser secret
const cookieParserSecret = process.env.COOKIE_PARSER_SECRET;

// Email service credentials
const gmail = process.env.GMAIL;
const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

// Flag For Node Environment
const isProduction = process.env.NODE_ENV === "production";

// Empty array
const emptyArray = { docs:[], totalPages:0, totalDocs:0 };

// Video categories
const categories = ["All", "Movie", "TV-Show", "Documentary", "Short-Film"];

module.exports = { 
    port, 
    origin, 
    allowedOrigins,
    mongoURL, 
    dbName, 
    accessTokenSecret, 
    accessTokenExpiry,
    cookieParserSecret,
    gmail,
    gmailAppPassword,
    isProduction,
    categories,
    emptyArray
};