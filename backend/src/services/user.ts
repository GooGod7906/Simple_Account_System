import { query } from "../db";
import { hashPassword } from "../utils/hash";

export interface User {
  id: number;
  uid: number;
  username: string;
  email: string;
  password_hash: string;
  email_verified: boolean;
  gender: string | null;
  birthday: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface UserPublic {
  id: number;
  uid: number;
  username: string;
  email: string;
  email_verified: boolean;
  gender: string | null;
  birthday: string | null;
  bio: string | null;
  avatar_url: string | null;
}

// 公开个人信息（他人主页可见，不暴露邮箱）
export interface UserProfilePublic {
  uid: number;
  username: string;
  gender: string | null;
  birthday: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
}

function toPublic(user: User): UserPublic {
  const b = user.birthday;
  const birthdayStr = b ? `${b.getFullYear()}-${String(b.getMonth() + 1).padStart(2, "0")}-${String(b.getDate()).padStart(2, "0")}` : null;

  return {
    id: user.id,
    uid: user.uid,
    username: user.username,
    email: user.email,
    email_verified: user.email_verified,
    gender: user.gender ?? null,
    birthday: birthdayStr,
    bio: user.bio ?? null,
    avatar_url: user.avatar_url ?? null,
  };
}

function toProfilePublic(user: User): UserProfilePublic {
  const b = user.birthday;
  const birthdayStr = b ? `${b.getFullYear()}-${String(b.getMonth() + 1).padStart(2, "0")}-${String(b.getDate()).padStart(2, "0")}` : null;
  const ca = user.created_at;
  const createdStr = `${ca.getFullYear()}-${String(ca.getMonth() + 1).padStart(2, "0")}-${String(ca.getDate()).padStart(2, "0")}`;

  return {
    uid: user.uid,
    username: user.username,
    gender: user.gender ?? null,
    birthday: birthdayStr,
    bio: user.bio ?? null,
    avatar_url: user.avatar_url ?? null,
    created_at: createdStr,
  };
}

export async function findUserByUsernameOrEmail(
  login: string
): Promise<User | null> {
  const result = await query(
    "SELECT * FROM users WHERE username = $1 OR email = $1",
    [login]
  );
  return result.rows[0] || null;
}

export async function findUserById(id: number): Promise<User | null> {
  const result = await query("SELECT * FROM users WHERE id = $1", [id]);
  return result.rows[0] || null;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const result = await query("SELECT * FROM users WHERE email = $1", [email]);
  return result.rows[0] || null;
}

export async function findUserByUsername(
  username: string
): Promise<User | null> {
  const result = await query("SELECT * FROM users WHERE username = $1", [
    username,
  ]);
  return result.rows[0] || null;
}

export async function findUserByUid(uid: number): Promise<User | null> {
  const result = await query("SELECT * FROM users WHERE uid = $1", [uid]);
  return result.rows[0] || null;
}

export function getPublicProfile(user: User): UserProfilePublic {
  return toProfilePublic(user);
}

export async function createUser(
  username: string,
  email: string,
  password: string
): Promise<UserPublic> {
  const passwordHash = await hashPassword(password);
  const result = await query(
    `INSERT INTO users (username, email, password_hash, uid)
     VALUES ($1, $2, $3, nextval('user_uid_seq'))
     RETURNING id, uid, username, email, email_verified, created_at, updated_at`,
    [username, email, passwordHash]
  );
  return toPublic(result.rows[0]);
}

export async function setEmailVerified(userId: number): Promise<void> {
  await query(
    "UPDATE users SET email_verified = true, updated_at = NOW() WHERE id = $1",
    [userId]
  );
}

export async function updatePassword(
  userId: number,
  newPassword: string
): Promise<void> {
  const passwordHash = await hashPassword(newPassword);
  await query(
    "UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2",
    [passwordHash, userId]
  );
}

export async function updateUser(
  userId: number,
  data: { username?: string; email?: string; gender?: string; birthday?: string; bio?: string; avatar_url?: string }
): Promise<UserPublic> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (data.username !== undefined) {
    fields.push(`username = $${paramIndex++}`);
    values.push(data.username);
  }
  if (data.email !== undefined) {
    fields.push(`email = $${paramIndex++}`);
    values.push(data.email);
  }
  if (data.gender !== undefined) {
    fields.push(`gender = $${paramIndex++}`);
    values.push(data.gender || null);
  }
  if (data.birthday !== undefined) {
    fields.push(`birthday = $${paramIndex++}`);
    values.push(data.birthday || null);
  }
  if (data.bio !== undefined) {
    fields.push(`bio = $${paramIndex++}`);
    values.push(data.bio || null);
  }
  if (data.avatar_url !== undefined) {
    fields.push(`avatar_url = $${paramIndex++}`);
    values.push(data.avatar_url || null);
  }

  if (fields.length === 0) {
    const user = await findUserById(userId);
    return toPublic(user!);
  }

  fields.push(`updated_at = NOW()`);
  values.push(userId);

  const result = await query(
    `UPDATE users SET ${fields.join(", ")} WHERE id = $${paramIndex}
     RETURNING id, uid, username, email, email_verified, gender, birthday, bio, avatar_url, created_at, updated_at`,
    values
  );

  return toPublic(result.rows[0]);
}
