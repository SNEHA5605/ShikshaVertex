const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("../config/db");
const { requireAuth } = require("../middleware/authMiddleware");

const templateDirectory = path.join(__dirname, "..", "uploads", "templates");
fs.mkdirSync(templateDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, templateDirectory),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const allowedTypes = ["image/png", "image/jpeg", "image/svg+xml"];
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Only PNG, JPG, JPEG or SVG template images are allowed."));
    }
    cb(null, true);
  }
});

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const [templates] = await db.promise().query(
      "SELECT * FROM certificate_templates ORDER BY template_id DESC"
    );
    res.json({ success: true, templates });
  } catch (error) {
    next(error);
  }
});

router.post("/", upload.single("template_file"), async (req, res, next) => {
  try {
    const { template_name, orientation } = req.body;

    if (!template_name || !template_name.trim()) {
      return res.status(400).json({ success: false, message: "Template name is required." });
    }

    // A real uploaded artwork file is required because certificate generation uses it as the background.
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PNG, JPG or SVG certificate template image."
      });
    }

    const selectedOrientation = orientation === "portrait" ? "portrait" : "landscape";
    const filePath = `/uploads/templates/${req.file.filename}`;

    const [result] = await db.promise().query(
      `INSERT INTO certificate_templates (template_name, orientation, file_path)
       VALUES (?, ?, ?)`,
      [template_name.trim(), selectedOrientation, filePath]
    );

    res.status(201).json({
      success: true,
      template_id: result.insertId,
      file_path: filePath,
      message: "Template image uploaded and saved."
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    const status = req.body.status === "inactive" ? "inactive" : "active";
    const [result] = await db.promise().query(
      "UPDATE certificate_templates SET status = ? WHERE template_id = ?",
      [status, req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: "Template not found." });
    }

    res.json({ success: true, message: "Template status updated." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
