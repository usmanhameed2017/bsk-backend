const { createUser, fetchAllUser, fetchSingleUser, deleteUser } = require("../controllers/user");
const { adminAuthentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const userRouter = require("express").Router();

// Create user
userRouter.route("/")
.get(adminAuthentication, authorization(["admin"]), pagination, fetchAllUser)
.post(adminAuthentication, authorization(["admin"]), createUser)

userRouter.route("/:id")
.get(adminAuthentication, authorization(["admin"]), fetchSingleUser) // Fetch single user
.delete(adminAuthentication, authorization(["admin"]), deleteUser);  // Delete user

module.exports = userRouter;