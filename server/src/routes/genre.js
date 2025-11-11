const { createGenre, fetchGenres, updateGenre, deleteGenre } = require("../controllers/genre");
const { authentication, authorization } = require("../middlewares/auth");
const { pagination } = require("../middlewares/pagination");

// Router instance
const genreRouter = require("express").Router();

// Create genre / Fetch genre
genreRouter.route("/")
.post(authentication("admin"), authorization("admin"), createGenre)
.get(authentication("admin"), authorization("admin"), pagination, fetchGenres);

// Update genre / Delete genre
genreRouter.route("/:id")
.put(authentication("admin"), authorization("admin"), updateGenre)
.delete(authentication("admin"), authorization("admin"), deleteGenre);

module.exports = genreRouter;