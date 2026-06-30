import dotenv from "dotenv";
import path from "path";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

// 加载 .env
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || "5432", 10),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

async function seed() {
  console.log("Seeding test data...");

  try {
    const passwordHash = await bcrypt.hash("password123", 10);

    // 插入测试用户（已验证邮箱）
    await pool.query(
      `INSERT INTO users (username, email, password_hash, email_verified)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO NOTHING`,
      ["testuser", "test@example.com", passwordHash, true]
    );
    console.log("✓ Test user created: testuser / password123");

    // 插入测试用户（未验证邮箱）
    await pool.query(
      `INSERT INTO users (username, email, password_hash, email_verified)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO NOTHING`,
      ["unverified", "unverified@example.com", passwordHash, false]
    );
    console.log("✓ Unverified user created: unverified / password123");

    console.log("\nSeed completed!");
  } catch (err) {
    console.error("Failed to seed:", err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
