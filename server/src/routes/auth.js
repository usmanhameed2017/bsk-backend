const { signupWithEmail, signupWithPhone, userLogin, profileLogin, profileLogout, 
adminLogin, adminLogout, isAuthenticated, fetchAccountDetails, 
forgotPassword} = require("../controllers/auth");
const { authentication, authorization } = require("../middlewares/auth");
const limitRequest = require("../middlewares/rateLimit");

// Router instance
const authRouter = require("express").Router();

// Signup with email
authRouter.route("/user/signupWithEmail").post(signupWithEmail); 

// Signup with phone no
authRouter.route("/user/signupWithPhone").post(signupWithPhone);

// User login
authRouter.route("/user/login").post(userLogin);

// Fetch account personal data
authRouter.route("/account/personal/:uid").get(fetchAccountDetails);

// Profile login
authRouter.route("/profile/login").post(profileLogin);

// Profile logout
authRouter.route("/profile/logout").get(authentication("user"), profileLogout);

// Admin login
authRouter.route("/admin/login").post(adminLogin);

// Admin logout
authRouter.route("/admin/logout").get(authentication("admin"), adminLogout);

// Verify profile access token
authRouter.route("/profile/isAuthenticated").get(limitRequest({}), authentication("user"), authorization("user"), isAuthenticated);

// Verify admin access token
authRouter.route("/admin/isAuthenticated").get(limitRequest({}), authentication("admin"), authorization("admin"), isAuthenticated);

// Forgot password
authRouter.route("/forgot/password").post(forgotPassword);

module.exports = authRouter;