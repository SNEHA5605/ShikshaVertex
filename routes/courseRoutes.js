const router = require("express").Router();
const db = require("../config/db");
const { requireAuth } = require("../middleware/authMiddleware");

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const [courses] = await db.promise().query(
      "SELECT * FROM courses ORDER BY course_id DESC"
    );

    res.json({ success: true, courses });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { course_name, course_code, description, duration, status } = req.body;

    if (!course_name || !course_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Course name is required."
      });
    }

    const [result] = await db.promise().query(
      `INSERT INTO courses
       (course_name, course_code, description, duration, status)
       VALUES (?, ?, ?, ?, ?)`,
      [
        course_name.trim(),
        course_code || null,
        description || null,
        duration || null,
        status || "active"
      ]
    );

    res.status(201).json({
      success: true,
      course_id: result.insertId,
      message: "Course added."
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Course code already exists."
      });
    }

    next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const { course_name, course_code, description, duration, status } = req.body;

    const [result] = await db.promise().query(
      `UPDATE courses
       SET course_name = ?, course_code = ?, description = ?, duration = ?, status = ?
       WHERE course_id = ?`,
      [
        course_name,
        course_code || null,
        description || null,
        duration || null,
        status || "active",
        req.params.id
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Course not found."
      });
    }

    res.json({ success: true, message: "Course updated." });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const [[usage]] = await db.promise().query(
      `SELECT
         (SELECT COUNT(*) FROM students WHERE course_id = ?) +
         (SELECT COUNT(*) FROM generated_certificates WHERE course_id = ?) AS total`,
      [req.params.id, req.params.id]
    );

    if (usage.total) {
      return res.status(409).json({
        success: false,
        message: "Course is linked to records. Mark it inactive instead."
      });
    }

    const [result] = await db.promise().query(
      "DELETE FROM courses WHERE course_id = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Course not found."
      });
    }

    res.json({ success: true, message: "Course deleted." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
