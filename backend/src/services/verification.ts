import { query } from "../db";

const CODE_LENGTH = 6;
const EXPIRY_MINUTES = 10;

export function generateCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }
  return code;
}

export async function createVerificationCode(
  userId: number,
  type: string = "register"
): Promise<string> {
  const code = generateCode();
  const expiresAt = new Date(Date.now() + EXPIRY_MINUTES * 60 * 1000);

  // 先清除该用户同类型的旧验证码
  await query(
    "DELETE FROM verification_codes WHERE user_id = $1 AND type = $2",
    [userId, type]
  );

  await query(
    `INSERT INTO verification_codes (user_id, code, type, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, code, type, expiresAt]
  );

  return code;
}

export async function verifyCode(
  userId: number,
  code: string,
  type: string = "register"
): Promise<boolean> {
  const result = await query(
    `SELECT id FROM verification_codes
     WHERE user_id = $1 AND code = $2 AND type = $3
       AND used = false AND expires_at > NOW()`,
    [userId, code, type]
  );

  if (result.rows.length === 0) {
    return false;
  }

  // 标记验证码已使用
  await query("UPDATE verification_codes SET used = true WHERE id = $1", [
    result.rows[0].id,
  ]);

  return true;
}
