const { signupWithEmail, signupWithPhone, userLogin, profileLogin, profileLogout, adminLogin, adminLogout } = require("../controllers/auth");
const { authentication } = require("../middlewares/auth");

// Router instance
const authRouter = require("express").Router();

// Signup with email
authRouter.route("/user/signupWithEmail").post(signupWithEmail); 

// Signup with phone no
authRouter.route("/user/signupWithPhone").post(signupWithPhone);

// User login
authRouter.route("/user/login").post(userLogin);

// Profile login
authRouter.route("/profile/login").post(profileLogin);

// Profile logout
authRouter.route("/profile/logout").get(authentication("user"), profileLogout);

// Admin login
authRouter.route("/admin/login").post(adminLogin);

// Admin logout
authRouter.route("/admin/logout").get(authentication("admin"), adminLogout);

module.exports = authRouter;