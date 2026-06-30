import client from "./client";
import type { LoginResponse, RegisterResponse, VerifyResponse } from "../types";

export async function register(
  username: string,
  email: string,
  password: string
): Promise<RegisterResponse> {
  const res = await client.post("/auth/register", {
    username,
    email,
    password,
  });
  return res.data;
}

export async function login(
  login: string,
  password: string
): Promise<LoginResponse> {
  const res = await client.post("/auth/login", { login, password });
  return res.data;
}

export async function verifyEmail(
  email: string,
  code: string
): Promise<VerifyResponse> {
  const res = await client.post("/auth/verify-email", { email, code });
  return res.data;
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  const res = await client.post("/auth/forgot-password", { email });
  return res.data;
}

export async function resetPassword(
  email: string,
  code: string,
  newPassword: string
): Promise<{ message: string }> {
  const res = await client.post("/auth/reset-password", { email, code, newPassword });
  return res.data;
}
