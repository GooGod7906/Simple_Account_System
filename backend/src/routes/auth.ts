import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import {
  findUserByUsernameOrEmail,
  findUserByEmail,
  findUserByUsername,
  createUser,
  updatePassword,
} from "../services/user";
import { createVerificationCode, verifyCode } from "../services/verification";
import { sendEmail, buildVerificationEmail } from "../services/email";
import { comparePassword } from "../utils/hash";
import { created, ok, badRequest, conflict, forbidden } from "../utils/response";

const router = Router();

// POST /api/auth/register
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body;

    // 校验必填字段
    if (!username || !email || !password) {
      return badRequest(res, "Username, email and password are required");
    }

    if (password.length < 6) {
      return badRequest(res, "Password must be at least 6 characters");
    }

    // 校验唯一性
    const existingEmail = await findUserByEmail(email);
    if (existingEmail) {
      return conflict(res, "Email already exists");
    }

    const existingUsername = await findUserByUsername(username);
    if (existingUsername) {
      return conflict(res, "Username already exists");
    }

    // 创建用户
    const user = await createUser(username, email, password);

    // 生成验证码并发送邮件
    const code = await createVerificationCode(user.id, "register");
    await sendEmail({
      to: email,
      subject: "Verify Your Email - Account System",
      html: buildVerificationEmail(code),
    });

    return created(res, {
      id: user.id,
      uid: user.uid,
      username: user.username,
      email: user.email,
      email_verified: user.email_verified,
    });
  } catch (err) {
    console.error("Register error:", err);
    return badRequest(res, "Registration failed");
  }
});

// POST /api/auth/login
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { login, password } = req.body;

    if (!login || !password) {
      return badRequest(res, "Login and password are required");
    }

    // 查找用户（用户名或邮箱）
    const user = await findUserByUsernameOrEmail(login);
    if (!user) {
      return badRequest(res, "Invalid credentials");
    }

    // 校验密码
    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return badRequest(res, "Invalid credentials");
    }

    // 检查邮箱是否已验证
    if (!user.email_verified) {
      return forbidden(res, "Please verify your email before logging in");
    }

    // 生成 JWT
    const token = jwt.sign({ userId: user.id }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });

    return ok(res, {
      token,
      user: {
        id: user.id,
        uid: user.uid,
        username: user.username,
        email: user.email,
        email_verified: user.email_verified,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return badRequest(res, "Login failed");
  }
});

// POST /api/auth/forgot-password — 发送重置密码验证码
router.post("/forgot-password", async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return badRequest(res, "Email is required");
    }

    const user = await findUserByEmail(email);
    if (!user) {
      // 不暴露邮箱是否存在，统一返回成功
      return ok(res, { message: "If the email exists, a verification code has been sent" });
    }

    const code = await createVerificationCode(user.id, "password_reset");
    await sendEmail({
      to: email,
      subject: "Reset Your Password - Account System",
      html: buildVerificationEmail(code),
    });

    return ok(res, { message: "If the email exists, a verification code has been sent" });
  } catch (err) {
    console.error("Forgot password error:", err);
    return badRequest(res, "Failed to process request");
  }
});

// POST /api/auth/reset-password — 验证码验证并重置密码
router.post("/reset-password", async (req: Request, res: Response) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return badRequest(res, "Email, code and new password are required");
    }

    if (newPassword.length < 6) {
      return badRequest(res, "Password must be at least 6 characters");
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return badRequest(res, "Invalid email or code");
    }

    const valid = await verifyCode(user.id, code, "password_reset");
    if (!valid) {
      return badRequest(res, "Invalid or expired verification code");
    }

    await updatePassword(user.id, newPassword);

    return ok(res, { message: "Password has been reset successfully" });
  } catch (err) {
    console.error("Reset password error:", err);
    return badRequest(res, "Failed to reset password");
  }
});

export default router;
