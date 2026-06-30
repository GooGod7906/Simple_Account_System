import express from "express";
import cors from "cors";
import { config } from "./config";
import { pool, query } from "./db";
import { errorHandler } from "./middleware/errorHandler";
import authRoutes from "./routes/auth";
import verifyRoutes from "./routes/verify";
import userRoutes from "./routes/user";

const app = express();

// 中间件
app.use(cors());
app.use(express.json({ limit: "5mb" }));

// 路由
app.use("/api/auth", authRoutes);
app.use("/api/auth", verifyRoutes);
app.use("/api/users", userRoutes);

// 健康检查
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// 错误处理
app.use(errorHandler);

// 数据库迁移
async function migrate() {
  try {
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS gender VARCHAR(10) DEFAULT NULL`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS birthday DATE DEFAULT NULL`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS bio VARCHAR(200) DEFAULT NULL`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT NULL`);
    // 修正旧版 VARCHAR(500) 列类型
    await query(`ALTER TABLE users ALTER COLUMN avatar_url TYPE TEXT`);

    // UID 字段迁移
    await query(`CREATE SEQUENCE IF NOT EXISTS user_uid_seq START 100001`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS uid INTEGER`);
    // 添加唯一约束（如果不存在）
    await query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'users_uid_unique'
        ) THEN
          ALTER TABLE users ADD CONSTRAINT users_uid_unique UNIQUE (uid);
        END IF;
      END$$;
    `);
    // 为没有 uid 的老用户补发 uid
    await query(`
      UPDATE users SET uid = nextval('user_uid_seq')
      WHERE uid IS NULL
    `);
    // 设置 NOT NULL（先检查是否已经是 NOT NULL）
    await query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'uid' AND is_nullable = 'YES'
        ) THEN
          ALTER TABLE users ALTER COLUMN uid SET NOT NULL;
        END IF;
      END$$;
    `);
    // 设置默认值
    await query(`ALTER TABLE users ALTER COLUMN uid SET DEFAULT nextval('user_uid_seq')`);

    console.log("Database migration completed");
  } catch (err) {
    console.error("Migration error:", err);
  }
}

// 启动服务器
const server = app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
  migrate();
});

// 端口占用等致命错误，直接退出让 nodemon 重试
server.on("error", (err: any) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${config.port} is already in use`);
    process.exit(1);
  }
  console.error("Server error:", err);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
});

// 优雅关闭
process.on("SIGINT", async () => {
  console.log("Shutting down...");
  server.close();
  await pool.end();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("Shutting down...");
  server.close();
  await pool.end();
  process.exit(0);
});
