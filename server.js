require("dotenv").config();
const express = require("express");
const session = require("express-session");
const path = require("path");
const db = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const studentRoutes = require("./routes/studentRoutes");
const courseRoutes = require("./routes/courseRoutes");
const templateRoutes = require("./routes/templateRoutes");
const certificateRoutes = require("./routes/certificateRoutes");
const { requireAuth } = require("./middleware/authMiddleware");

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  name: "shiksha.sid",
  secret: process.env.SESSION_SECRET || "development_only_change_me",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 }
}));
app.use(express.static(path.join(__dirname, "public")));
app.use("/generated", express.static(path.join(__dirname, "generated")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/templates", templateRoutes);
app.use("/api/certificates", certificateRoutes);
app.get("/api/session", (req, res) => res.json({ authenticated: !!req.session.admin, admin: req.session.admin || null }));
app.get("/api/health", async (req, res) => {
  try { await db.promise().query("SELECT 1"); res.json({ success: true, database: "connected" }); }
  catch (e) { res.status(503).json({ success: false, database: "disconnected", message: e.message }); }
});
app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ success: false, message: "API route not found" });
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ success: false, message: err.message || "Internal server error" });
});
app.listen(PORT, () => console.log(`Shiksha Vertex running at http://localhost:${PORT}`));
