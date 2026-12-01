require("dotenv").config();

const bcrypt = require("bcrypt");
const db = require("../config/db");

async function createAdmin() {
  try {
    const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error(
        "Set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env first."
      );
    }

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    await db.promise().query(
      "INSERT INTO admins (username, email, password) VALUES (?, ?, ?)",
      [ADMIN_USERNAME, ADMIN_EMAIL, hashedPassword]
    );

    console.log("Admin account created:", ADMIN_EMAIL);
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    db.end();
  }
}

createAdmin();
