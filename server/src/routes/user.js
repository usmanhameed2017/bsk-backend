const { createUser, fetchAllUser, fetchSingleUser, deleteUser } = require("../controllers/user");
const { authentication } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const userRouter = require("express").Router();

// Create user / Fetch all users
userRouter.route("/")
.post(authentication("admin"), createUser)
.get(authentication("admin"), pagination, fetchAllUser);

// Fetch single user / Delete user
userRouter.route("/:id")
.get(authentication("admin"), fetchSingleUser) 
.delete(authentication("admin"), deleteUser);

module.exports = userRouter;