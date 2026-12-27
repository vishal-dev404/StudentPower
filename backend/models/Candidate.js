const mongoose = require("mongoose");

const CandidateSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: String,
    dept: String,
    post: String
});

module.exports = mongoose.model("Candidate", CandidateSchema);
