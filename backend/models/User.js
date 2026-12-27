const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
    name: String,
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    dept: String,
    year: String,
    password: String,

    role: { type: String, default: "user" }, // user / admin
    hasVoted: { type: Boolean, default: false }
});

module.exports = mongoose.model("User", UserSchema);
