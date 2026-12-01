const router = require("express").Router();
const multer = require("multer");
const { parse } = require("csv-parse/sync");
const { requireAuth } = require("../middleware/authMiddleware");
const db = require("../config/db");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const [students] = await db.promise().query(`
      SELECT s.*, c.course_name
      FROM students s
      LEFT JOIN courses c ON c.course_id = s.course_id
      ORDER BY s.student_id DESC
    `);

    res.json({ success: true, students });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const {
      student_name,
      email,
      mobile,
      enrollment_id,
      course_id,
      batch
    } = req.body;

    if (!student_name || !student_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Student name is required."
      });
    }

    const [result] = await db.promise().query(
      `INSERT INTO students
       (student_name, email, mobile, enrollment_id, course_id, batch, source)
       VALUES (?, ?, ?, ?, ?, ?, 'individual')`,
      [
        student_name.trim(),
        email || null,
        mobile || null,
        enrollment_id || null,
        course_id || null,
        batch || null
      ]
    );

    res.status(201).json({
      success: true,
      message: "Student added.",
      student_id: result.insertId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email or enrollment ID already exists."
      });
    }

    next(error);
  }
});

router.post("/bulk", upload.single("file"), async (req, res, next) => {
  let connection;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please choose a CSV file."
      });
    }

    if (!req.file.originalname.toLowerCase().endsWith(".csv")) {
      return res.status(400).json({
        success: false,
        message: "Only CSV files are supported in this starter version."
      });
    }

    const records = parse(req.file.buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });

    if (!records.length) {
      return res.status(400).json({
        success: false,
        message: "CSV has no student rows."
      });
    }

    connection = await db.promise().getConnection();
    await connection.beginTransaction();

    let imported = 0;
    const rejectedRows = [];

    for (let i = 0; i < records.length; i++) {
      const student = records[i];

      if (!student.student_name) {
        rejectedRows.push({
          row: i + 2,
          reason: "student_name is required"
        });
        continue;
      }

      try {
        await connection.query(
          `INSERT INTO students
           (student_name, email, mobile, enrollment_id, batch, source)
           VALUES (?, ?, ?, ?, ?, 'bulk')`,
          [
            student.student_name,
            student.email || null,
            student.mobile || null,
            student.enrollment_id || null,
            student.batch || null
          ]
        );

        imported++;
      } catch (error) {
        rejectedRows.push({
          row: i + 2,
          reason: error.code === "ER_DUP_ENTRY"
            ? "Duplicate email or enrollment ID"
            : error.message
        });
      }
    }

    await connection.commit();

    res.json({
      success: true,
      total: records.length,
      imported,
      rejected: rejectedRows.length,
      rejections: rejectedRows
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

router.get("/bulk", async (req, res, next) => {
  try {
    const [students] = await db.promise().query(
      "SELECT * FROM students WHERE source = 'bulk' ORDER BY student_id DESC"
    );

    res.json({ success: true, students });
  } catch (error) {
    next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const {
      student_name,
      email,
      mobile,
      enrollment_id,
      course_id,
      batch
    } = req.body;

    const [result] = await db.promise().query(
      `UPDATE students
       SET student_name = ?, email = ?, mobile = ?, enrollment_id = ?, course_id = ?, batch = ?
       WHERE student_id = ?`,
      [
        student_name,
        email || null,
        mobile || null,
        enrollment_id || null,
        course_id || null,
        batch || null,
        req.params.id
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    res.json({ success: true, message: "Student updated." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email or enrollment ID already exists."
      });
    }

    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const [[usage]] = await db.promise().query(
      "SELECT COUNT(*) AS total FROM generated_certificates WHERE student_id = ?",
      [req.params.id]
    );

    if (usage.total) {
      return res.status(409).json({
        success: false,
        message: "This student has generated certificates and cannot be deleted."
      });
    }

    const [result] = await db.promise().query(
      "DELETE FROM students WHERE student_id = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    res.json({ success: true, message: "Student deleted." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
