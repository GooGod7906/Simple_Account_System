import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { findUserByEmail, setEmailVerified } from "../services/user";
import { verifyCode } from "../services/verification";
import { ok, badRequest } from "../utils/response";

const router = Router();

// POST /api/auth/verify-email
router.post("/verify-email", async (req: Request, res: Response) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return badRequest(res, "Email and code are required");
    }

    // 查找用户
    const user = await findUserByEmail(email);
    if (!user) {
      return badRequest(res, "User not found");
    }

    // 校验验证码
    const valid = await verifyCode(user.id, code, "register");
    if (!valid) {
      return badRequest(res, "Invalid or expired verification code");
    }

    // 标记邮箱已验证
    await setEmailVerified(user.id);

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
        email_verified: true,
      },
    });
  } catch (err) {
    console.error("Verify email error:", err);
    return badRequest(res, "Verification failed");
  }
});

export default router;
