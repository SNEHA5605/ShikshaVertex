const router = require("express").Router();
const db = require("../config/db");
const { requireAuth } = require("../middleware/authMiddleware");
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const [[students]] = await db.promise().query("SELECT COUNT(*) AS total FROM students");
    const [[courses]] = await db.promise().query("SELECT COUNT(*) AS total FROM courses");
    const [[templates]] = await db.promise().query("SELECT COUNT(*) AS total FROM certificate_templates");
    const [[certificates]] = await db.promise().query("SELECT COUNT(*) AS total FROM generated_certificates");
    res.json({ success: true, counts: { students: students.total, courses: courses.total, templates: templates.total, certificates: certificates.total } });
  } catch (e) { next(e); }
});
module.exports = router;
