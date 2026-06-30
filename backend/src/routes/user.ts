import { Router, Response } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { findUserById, findUserByUid, getPublicProfile, updateUser, findUserByEmail, findUserByUsername, setEmailVerified } from "../services/user";
import { createVerificationCode, verifyCode } from "../services/verification";
import { sendEmail, buildVerificationEmail } from "../services/email";
import { ok, badRequest, conflict, unauthorized } from "../utils/response";

const router = Router();

// GET /api/users/profile/:uid — 公开个人信息（无需认证）
router.get("/profile/:uid", async (req: AuthRequest, res: Response) => {
  try {
    const uid = parseInt(req.params.uid, 10);
    if (isNaN(uid)) {
      return badRequest(res, "Invalid UID");
    }

    const user = await findUserByUid(uid);
    if (!user) {
      return badRequest(res, "User not found");
    }

    return ok(res, getPublicProfile(user));
  } catch (err) {
    console.error("Get public profile error:", err);
    return badRequest(res, "Failed to get user profile");
  }
});

// 以下路由需要认证
router.use(authMiddleware);

// GET /api/users/me
router.get("/me", async (req: AuthRequest, res: Response) => {
  try {
    const user = await findUserById(req.userId!);
    if (!user) {
      return unauthorized(res, "User not found");
    }

    const b = user.birthday;
    const birthdayStr = b ? `${b.getFullYear()}-${String(b.getMonth() + 1).padStart(2, "0")}-${String(b.getDate()).padStart(2, "0")}` : null;

    return ok(res, {
      id: user.id,
      uid: user.uid,
      username: user.username,
      email: user.email,
      email_verified: user.email_verified,
      gender: user.gender,
      birthday: birthdayStr,
      bio: user.bio,
      avatar_url: user.avatar_url,
    });
  } catch (err) {
    console.error("Get user error:", err);
    return badRequest(res, "Failed to get user info");
  }
});

// PUT /api/users/me
router.put("/me", async (req: AuthRequest, res: Response) => {
  try {
    const { username, gender, birthday, bio } = req.body;

    if (username === undefined && gender === undefined && birthday === undefined && bio === undefined) {
      return badRequest(res, "Nothing to update");
    }

    // 检查新用户名是否已被占用
    if (username) {
      const existing = await findUserByUsername(username);
      if (existing && existing.id !== req.userId) {
        return conflict(res, "Username already exists");
      }
    }

    const updated = await updateUser(req.userId!, { username, gender, birthday, bio });
    return ok(res, updated);
  } catch (err) {
    console.error("Update user error:", err);
    return badRequest(res, "Failed to update user");
  }
});

// POST /api/users/me/avatar — 上传头像（base64）
router.post("/me/avatar", async (req: AuthRequest, res: Response) => {
  try {
    const { avatar } = req.body;
    if (!avatar || typeof avatar !== "string") {
      return badRequest(res, "请选择要上传的图片");
    }

    // 校验 data URL 格式
    if (!/^data:image\/(jpeg|png|gif|webp);base64,/.test(avatar)) {
      return badRequest(res, "仅支持 jpg/png/gif/webp 格式");
    }

    // 校验大小（base64 编码后约比原文件大 33%，限制 ~1.5MB 原始大小）
    const base64Data = avatar.split(",")[1];
    if (base64Data.length > 2_000_000) {
      return badRequest(res, "图片太大，请压缩后上传");
    }

    const updated = await updateUser(req.userId!, { avatar_url: avatar });
    return ok(res, updated);
  } catch (e: any) {
    console.error("Avatar upload error:", e);
    return badRequest(res, e.message || "头像上传失败");
  }
});

// POST /api/users/me/request-email-change — 发送换绑验证码到新邮箱
router.post("/me/request-email-change", async (req: AuthRequest, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return badRequest(res, "Email is required");

    // 不能改成当前邮箱
    const currentUser = await findUserById(req.userId!);
    if (!currentUser) return unauthorized(res, "User not found");
    if (email === currentUser.email) return badRequest(res, "This is already your current email");

    // 检查新邮箱是否已被占用
    const existing = await findUserByEmail(email);
    if (existing) return conflict(res, "Email already exists");

    // 生成验证码并发送到新邮箱
    const code = await createVerificationCode(req.userId!, "email_change");
    await sendEmail({
      to: email,
      subject: "Verify Your New Email - Account System",
      html: buildVerificationEmail(code),
    });

    return ok(res, { message: "Verification code sent" });
  } catch (err) {
    console.error("Request email change error:", err);
    return badRequest(res, "Failed to send verification code");
  }
});

// POST /api/users/me/confirm-email-change — 验证码确认换绑
router.post("/me/confirm-email-change", async (req: AuthRequest, res: Response) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return badRequest(res, "Email and code are required");

    // 再次检查邮箱是否已被占用（防止并发）
    const existing = await findUserByEmail(email);
    if (existing) return conflict(res, "Email already exists");

    // 校验验证码
    const valid = await verifyCode(req.userId!, code, "email_change");
    if (!valid) return badRequest(res, "Invalid or expired verification code");

    // 更新邮箱并标记已验证
    const updated = await updateUser(req.userId!, { email });
    await setEmailVerified(req.userId!);

    return ok(res, updated);
  } catch (err) {
    console.error("Confirm email change error:", err);
    return badRequest(res, "Failed to confirm email change");
  }
});

export default router;
