const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const limitRequest = require("./middlewares/rateLimit");
const cookieParser = require("cookie-parser");
const path = require("path");
const { corsOptions } = require("./config");
const { cookieParserSecret } = require("./constants");
const errorHandler = require("./middlewares/errorHandler");
const compression = require("compression");
const serverStatus = require("./controllers/status");

// Initialize Express App
const app = express();

// ************* MIDDLEWARES ************* //
app.use(cors(corsOptions));
app.use(helmet());
app.use(cookieParser(cookieParserSecret));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(express.json({ limit: "100kb" }));
app.use("/public", express.static(path.resolve("public")));
app.use(limitRequest({ minutes:1, maxRequests:40 }));
app.use(compression());

// ************* ROUTES ************* //
const authRouter = require("./routes/auth");
const adminRouter = require("./routes/admin");
const userRouter = require("./routes/user");
const profileRouter = require("./routes/profile");
const videoRouter = require("./routes/video");
const subscriptionRouter = require("./routes/subscription");
const categoryRouter = require("./routes/category");
const genreRouter = require("./routes/genre");
const paymentRouter = require("./routes/payment");
const cloudflareRouter = require("./routes/cloudflare");
const metadataRouter = require("./routes/metadata");
const analyticsRouter = require("./routes/analytics");
const mailRouter = require("./routes/mail");
const liveInputRouter = require("./routes/liveInput");
const eventRouter = require("./routes/event");
const watchProgressRouter = require("./routes/watchProgress");

// Registered routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/profile", profileRouter);
app.use("/api/v1/video", videoRouter);
app.use("/api/v1/subscription", subscriptionRouter);
app.use("/api/v1/category", categoryRouter);
app.use("/api/v1/genre", genreRouter);
app.use("/api/v1/payment", paymentRouter);
app.use("/api/v1/cloudflare", cloudflareRouter);
app.use("/api/v1/metadata", metadataRouter);
app.use("/api/v1/analytics", analyticsRouter);
app.use("/api/v1/mail", mailRouter);
app.use("/api/v1/liveInput", liveInputRouter);
app.use("/api/v1/event", eventRouter);
app.use("/api/v1/watchProgress", watchProgressRouter);

// App status check
app.get("/api/v1/status", serverStatus);

// Error handling middleware
app.use(errorHandler);

module.exports = app;