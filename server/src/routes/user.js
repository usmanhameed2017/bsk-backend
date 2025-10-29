const { createUser, fetchAllUser, fetchSingleUser, deleteUser } = require("../controllers/user");
const { pagination } = require("../middlewares/pagination");

// Router instance
const userRouter = require("express").Router();

// Create user
userRouter.route("/")
.get(pagination, fetchAllUser)
.post(createUser)

userRouter.route("/:id")
.get(fetchSingleUser) // Fetch single user
.delete(deleteUser);  // Delete user

module.exports = userRouter;