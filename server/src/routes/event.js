const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const eventRouter = require("express").Router();

// Create event / Fetch events
eventRouter.route("/")
.post(authentication("admin"), authorization("admin"))
.get(authentication("admin"), authorization("admin"), pagination);

// Update genre / Delete genre
eventRouter.route("/:id")
.put(authentication("admin"), authorization("admin"))
.delete(authentication("admin"), authorization("admin"));

module.exports = eventRouter;