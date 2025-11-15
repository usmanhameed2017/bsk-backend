const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const mailRouter = require("express").Router();

// Contact us
mailRouter.route("/").post(authentication("user"), authorization("user"));

module.exports = mailRouter;