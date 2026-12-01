const router = require("express").Router();
const db = require("../config/db");
const fs = require("fs");
const path = require("path");
const { requireAuth } = require("../middleware/authMiddleware");

router.use(requireAuth);

 
router.get("/", async (req, res, next) => {
  try {
    const [certificates] = await db.promise().query(`
      SELECT
        g.*,
        s.student_name,
        c.course_name,
        t.template_name
      FROM generated_certificates g
      JOIN students s ON s.student_id = g.student_id
      JOIN courses c ON c.course_id = g.course_id
      JOIN certificate_templates t ON t.template_id = g.template_id
      ORDER BY g.certificate_id DESC
    `);

    res.json({ success: true, certificates });
  } catch (error) {
    next(error);
  }
});
 
router.post("/generate", async (req, res, next) => {
  try {
    const { student_id, course_id, template_id, completion_date } = req.body;

    if (!student_id || !course_id || !template_id) {
      return res.status(400).json({
        success: false,
        message: "Student, course and template are required."
      });
    }

    const [[student]] = await db.promise().query(
      "SELECT student_id, student_name FROM students WHERE student_id = ?",
      [student_id]
    );

    const [[course]] = await db.promise().query(
      "SELECT course_id, course_name FROM courses WHERE course_id = ?",
      [course_id]
    );
 
    const [[template]] = await db.promise().query(
      `SELECT template_id, template_name, orientation, file_path, status
       FROM certificate_templates
       WHERE template_id = ?`,
      [template_id]
    );

    if (!student || !course || !template) {
      return res.status(404).json({
        success: false,
        message: "Student, course or template was not found."
      });
    }

    if (template.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "The selected template is inactive."
      });
    }

    if (!template.file_path) {
      return res.status(400).json({
        success: false,
        message: "This template has no uploaded image. Upload a template image and try again."
      });
    }
 
    const templateFilename = path.basename(template.file_path);
    const templateImagePath = path.join(
      __dirname,
      "..",
      "uploads",
      "templates",
      templateFilename
    );

    if (!fs.existsSync(templateImagePath)) {
      return res.status(404).json({
        success: false,
        message: "The uploaded template image could not be found on the server. Please upload it again."
      });
    }

    const certificateNumber = `SV-${Date.now()}`;
    const date = completion_date || new Date().toISOString().slice(0, 10);
    const orientation = template.orientation === "portrait" ? "portrait" : "landscape";
    const templateImageUrl = `/uploads/templates/${encodeURIComponent(templateFilename)}`;
 
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Certificate ${escapeHtml(certificateNumber)}</title>
  <link rel="stylesheet" href="/css/certificate.css">
</head>
<body>
  <main class="certificate ${orientation}" style="background-image: url('${escapeHtml(templateImageUrl)}')">
    <div class="student-name">${escapeHtml(student.student_name)}</div>
    <div class="course-name">${escapeHtml(course.course_name)}</div>
    <div class="completion-date">Completion date: ${escapeHtml(date)}</div>
    <div class="certificate-number">Certificate No: ${escapeHtml(certificateNumber)}</div>
  </main>
</body>
</html>`;

    const generatedDirectory = path.join(__dirname, "..", "generated");
    fs.mkdirSync(generatedDirectory, { recursive: true });

    const filename = `${certificateNumber}.html`;
    const outputPath = path.join(generatedDirectory, filename);
    fs.writeFileSync(outputPath, html, "utf8");

    const certificateFilePath = `/generated/${filename}`;
    const [result] = await db.promise().query(
      `INSERT INTO generated_certificates
       (certificate_number, student_id, course_id, template_id, completion_date, file_path)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [certificateNumber, student_id, course_id, template_id, date, certificateFilePath]
    );

    res.status(201).json({
      success: true,
      message: "Certificate generated using the uploaded template.",
      certificate_id: result.insertId,
      certificate_number: certificateNumber,
      file_path: certificateFilePath
    });
  } catch (error) {
    next(error);
  }
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

module.exports = router;
