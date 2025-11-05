const { createUser, fetchAllUser, fetchSingleUser, deleteUser } = require("../controllers/user");
const { authentication } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const userRouter = require("express").Router();

// Create user
userRouter.route("/")
.get(authentication("admin"), pagination, fetchAllUser)
.post(authentication("admin"), createUser)

userRouter.route("/:id")
.get(authentication("admin"), fetchSingleUser) // Fetch single user
.delete(authentication("admin"), deleteUser);  // Delete user

module.exports = userRouter;