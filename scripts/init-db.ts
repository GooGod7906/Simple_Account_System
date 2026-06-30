import dotenv from "dotenv";
import path from "path";
import { Pool } from "pg";

// 加载 .env
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const dbName = process.env.DB_NAME || "account_system";

async function initDB() {
  console.log("Initializing database...");

  // 先连接到默认的 postgres 数据库，检查/创建目标数据库
  const adminPool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || "5432", 10),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: "postgres",
  });

  try {
    const res = await adminPool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );
    if (res.rows.length === 0) {
      await adminPool.query(`CREATE DATABASE ${dbName}`);
      console.log(`✓ Database "${dbName}" created`);
    } else {
      console.log(`✓ Database "${dbName}" already exists`);
    }
  } catch (err) {
    console.error("Failed to create database:", err);
    process.exit(1);
  } finally {
    await adminPool.end();
  }

  // 连接到目标数据库，创建表
  const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || "5432", 10),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: dbName,
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        uid INTEGER UNIQUE NOT NULL,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        email_verified BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log("✓ users table created");

    // 创建 UID 序列，从 100001 开始
    await pool.query(`
      CREATE SEQUENCE IF NOT EXISTS user_uid_seq START 100001;
    `);
    console.log("✓ user_uid_seq sequence created");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS verification_codes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        code VARCHAR(6) NOT NULL,
        type VARCHAR(20) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        used BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log("✓ verification_codes table created");

    console.log("\nDatabase initialized successfully!");
  } catch (err) {
    console.error("Failed to initialize database:", err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initDB();
