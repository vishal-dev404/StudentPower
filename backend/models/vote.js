const mongoose = require("mongoose");

const VoteSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true   // 💥 This enforces one vote per user at DB level
    },
    president: String,
    vp: String,
    treasurer: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Vote", VoteSchema);
