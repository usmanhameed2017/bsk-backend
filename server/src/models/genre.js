const { Schema, model } = require("mongoose");
const aggregatePaginate = require("mongoose-aggregate-paginate-v2");

// Schema
const genreSchema = new Schema({
    // Basic Info
    name: { type:String, required:true, trim:true, unique:[true, "This genre is already exist. Please try different genre name"] },

    // Category creator
    createdBy: { type:Schema.Types.ObjectId, ref:"Admin" }
}, { timestamps:true });

// Inject plugin
genreSchema.plugin(aggregatePaginate);

// Model
const Genre = model("Genre", genreSchema);

module.exports = Genre;