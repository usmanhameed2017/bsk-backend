const { createProfile } = require("../controllers/profile");

// Router instance
const profileRouter = require("express").Router();

profileRouter.route("/")
.post(createProfile); // Create Profile

module.exports = profileRouter;