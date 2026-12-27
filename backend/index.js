const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const crypto = require("crypto");

const User = require("./models/User");
const Candidate = require("./models/Candidate");
const Vote = require("./models/Vote");

const app = express();
app.use(cors());
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true }));

function requireEnvironmentVariable(name) {
  const value = process.env[name];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

let JWT_SECRET;
let ADMIN_PASSWORD;

try {
  JWT_SECRET = requireEnvironmentVariable("JWT_SECRET");
  ADMIN_PASSWORD = requireEnvironmentVariable("ADMIN_PASSWORD");

  if (JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }
  if (ADMIN_PASSWORD.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  }
} catch (err) {
  console.error(`Startup configuration error: ${err.message}`);
  process.exit(1);
}

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/studentpower";
const PORT = Number(process.env.PORT) || 3000;

// DB
mongoose.connect(MONGODB_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.error(err));

app.use("/api", (_req, res, next) => next());
app.use(express.static(path.join(__dirname, "../frontend")));
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/Users/Home.html"));
});

// =======================
// AUTH MIDDLEWARE
// =======================
function auth(req, res, next) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : authorization;
  if (!token) return res.status(401).json({ message: "Access denied" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(403).json({ message: "Invalid token" });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).send("Admins only");
  next();
}

// =======================
// REGISTER
// =======================
app.post("/register", async (req, res) => {
  try {
    const { name, email, dept, year, password } = req.body;
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof dept !== "string" ||
      typeof year !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({ message: "All registration fields are required" });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.toLowerCase().trim();
    if (
      !normalizedName ||
      !normalizedEmail ||
      !dept.trim() ||
      !year.trim() ||
      normalizedName.length > 100 ||
      normalizedEmail.length > 254
    ) {
      return res.status(400).json({ message: "Invalid registration fields" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email address" });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hash = await bcrypt.hash(password, 10);
    await User.create({
      name: normalizedName,
      email: normalizedEmail,
      dept: dept.trim(),
      year: year.trim(),
      password: hash
    });
    res.status(201).json({ message: "Registered" });
  } catch (err) {
    console.error("Registration failed:", err);
    res.status(500).json({ message: "Registration failed" });
  }
});

// =======================
// LOGIN
// =======================
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!normalizedEmail || !password || password.length > 128) {
      return res.status(400).json({ message: "Invalid email or password" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email address" });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = jwt.sign(
      { id: user._id, role: "user" },
      JWT_SECRET,
      { expiresIn: "1d" }
    );
    res.json({ token, role: "user" });
  } catch (err) {
    console.error("Login failed:", err);
    res.status(500).json({ message: "Login failed" });
  }
});



// =======================
// VOTE (only once)
// =======================
app.post("/vote", auth, async (req, res) => {
  try {
    if (req.user.role !== "user") return res.status(403).json({ message: "Voters only" });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.hasVoted) return res.status(400).json({ message: "Already voted" });

    const { president, vp, treasurer } = req.body;
    const ids = [president, vp, treasurer];
    if (ids.some(id => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({ message: "A valid candidate is required for every post" });
    }
    const candidates = await Candidate.find({ _id: { $in: ids } });
    if (candidates.length !== 3) {
      return res.status(400).json({ message: "One or more candidates are invalid" });
    }

    await Vote.create({ president, vp, treasurer, userId: user._id });
    user.hasVoted = true;
    await user.save();
    res.status(201).json({ message: "Vote recorded" });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(400).json({ message: "Already voted" });
    }
    console.error("Vote failed:", err);
    res.status(500).json({ message: "Vote could not be recorded" });
  }
});

// =======================
// ADMIN ROUTES
// =======================
app.get("/voters", auth, adminOnly, async (req, res) => {
  const users = await User.find().select("-password");
  res.json(users);
});

app.post("/delete-voter", auth, adminOnly, async (req, res) => {
  await User.findByIdAndDelete(req.body.id);
  res.send("Deleted");
});

app.post("/add-candidate", auth, adminOnly, async (req, res) => {
  await Candidate.create(req.body);
  res.send("Added");
});

app.post("/delete-candidate", auth, adminOnly, async (req, res) => {
  await Candidate.findByIdAndDelete(req.body.id);
  res.send("Deleted");
});

app.post("/update-candidate/:id", auth, adminOnly, async (req, res) => {
  await Candidate.findByIdAndUpdate(req.params.id, req.body);
  res.send("Updated");
});

// =======================
// PUBLIC ROUTES
// =======================
app.get("/candidates", async (req, res) => {
  res.json(await Candidate.find());
});

app.get("/results", async (req, res) => {
  const candidates = await Candidate.find();
  const votes = await Vote.find();

  const results = candidates.map(c => {
    let count = 0;
    votes.forEach(v => {
      if (v.treasurer === c._id.toString()) count++;
      if (v.vp === c._id.toString()) count++;
      if (v.president === c._id.toString()) count++;
    });
    return { name: c.name, post: c.post, votes: count };
  });

  res.json(results);
});


app.get("/candidates-by-post", auth, async (req, res) => {
    const rawPost = (req.query.post || "").toString().trim();
    if (!rawPost) return res.status(400).json({ message: "post query is required" });

    // Match post names in a case-insensitive and whitespace-tolerant way.
    const normalizedPost = rawPost.replace(/\s+/g, " ");
    const candidates = await Candidate.find({
      post: { $regex: `^${normalizedPost}$`, $options: "i" }
    });
    res.json(candidates);
});

app.post("/admin-login", (req, res) => {
  const { password } = req.body;

  if (typeof password !== "string") {
    return res.status(400).json({ message: "Password is required" });
  }

  const supplied = Buffer.from(password);
  const expected = Buffer.from(ADMIN_PASSWORD);
  const lengthsMatch = supplied.length === expected.length;
  const matches = lengthsMatch && crypto.timingSafeEqual(supplied, expected);

  if (!matches) {
    return res.status(401).json({ message: "Wrong password" });
  }

  const token = jwt.sign(
    { id: "admin", role: "admin" },
    JWT_SECRET,
    { expiresIn: "1d" }
  );

  res.json({ token, role: "admin" });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

