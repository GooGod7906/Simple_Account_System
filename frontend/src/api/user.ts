import client from "./client";
import i18n from "../i18n";
import type { User, UserProfilePublic } from "../types";

export async function getMe(): Promise<User> {
  const res = await client.get("/users/me");
  return res.data;
}

export async function updateMe(data: {
  username?: string;
  gender?: string;
  birthday?: string;
  bio?: string;
}): Promise<User> {
  const res = await client.put("/users/me", data);
  return res.data;
}

export async function uploadAvatar(file: File): Promise<User> {
  const base64 = await compressImage(file, 200, 200);
  const res = await client.post("/users/me/avatar", { avatar: base64 });
  return res.data;
}

function compressImage(file: File, maxW: number, maxH: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxW || h > maxH) {
          const ratio = Math.min(maxW / w, maxH / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error(i18n.t("common.imageLoadFailed")));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error(i18n.t("common.fileReadFailed")));
    reader.readAsDataURL(file);
  });
}

export async function requestEmailChange(email: string): Promise<void> {
  await client.post("/users/me/request-email-change", { email });
}

export async function confirmEmailChange(
  email: string,
  code: string
): Promise<User> {
  const res = await client.post("/users/me/confirm-email-change", {
    email,
    code,
  });
  return res.data;
}

export async function getPublicProfile(uid: number): Promise<UserProfilePublic> {
  const res = await client.get(`/users/profile/${uid}`);
  return res.data;
}
