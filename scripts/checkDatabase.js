require("dotenv").config();
const db = require("../config/db");

const required = {
  admins: ["admin_id", "username", "email", "password", "created_at"],
  courses: ["course_id", "course_name", "course_code", "description", "duration", "status", "created_at"],
  students: ["student_id", "student_name", "email", "mobile", "enrollment_id", "course_id", "batch", "source", "created_at"],
  certificate_templates: ["template_id", "template_name", "orientation", "file_path", "status", "created_at"],
  generated_certificates: ["certificate_id", "certificate_number", "student_id", "course_id", "template_id", "completion_date", "file_path", "generated_at"]
};

(async () => {
  try {
    const [rows] = await db.promise().query("SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ?", [process.env.DB_NAME || "shiksha_vertex"]);
    const actual = new Map();
    for (const row of rows) {
      if (!actual.has(row.TABLE_NAME)) actual.set(row.TABLE_NAME, new Set());
      actual.get(row.TABLE_NAME).add(row.COLUMN_NAME);
    }

    let failed = false;
    for (const [table, columns] of Object.entries(required)) {
      const actualColumns = actual.get(table);
      if (!actualColumns) {
        console.error(`MISSING TABLE: ${table}`);
        failed = true;
        continue;
      }
      const missing = columns.filter(column => !actualColumns.has(column));
      if (missing.length) {
        console.error(`MISSING COLUMNS in ${table}: ${missing.join(", ")}`);
        failed = true;
      } else {
        console.log(`OK: ${table} (${columns.length} required columns found)`);
      }
    }

    if (failed) {
      console.error("\nDatabase structure does not fully match this project. Compare it with sql/schema.sql before changing existing data.");
      process.exitCode = 1;
    } else {
      console.log("\nDatabase structure matches the Shiksha Vertex project.");
    }
  } catch (error) {
    console.error("Database check failed:", error.message);
    process.exitCode = 1;
  } finally {
    db.end();
  }
})();
