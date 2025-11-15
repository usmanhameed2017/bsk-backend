const { contactUs } = require("../controllers/mail");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const mailRouter = require("express").Router();

// Contact us
mailRouter.route("/contactus").post(contactUs);

module.exports = mailRouter;