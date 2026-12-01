const router = require("express").Router();
const bcrypt = require("bcrypt");
const db = require("../config/db");
router.post("/login", async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) return res.status(400).json({ success: false, message: "Username/email and password are required." });
    const [rows] = await db.promise().query("SELECT admin_id, username, email, password FROM admins WHERE username = ? OR email = ? LIMIT 1", [identifier.trim(), identifier.trim()]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password))) return res.status(401).json({ success: false, message: "Invalid username/email or password." });
    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.admin = { admin_id: rows[0].admin_id, username: rows[0].username, email: rows[0].email };
      req.session.save(err2 => err2 ? next(err2) : res.json({ success: true, message: "Login successful.", admin: req.session.admin }));
    });
  } catch (e) { next(e); }
});
router.post("/logout", (req, res) => req.session.destroy(err => {
  if (err) return res.status(500).json({ success: false, message: "Logout failed." });
  res.clearCookie("shiksha.sid", { path: "/", sameSite: "lax" });
  res.json({ success: true, message: "Logged out successfully." });
}));
module.exports = router;
