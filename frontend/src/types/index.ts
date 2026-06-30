export interface User {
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

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterResponse {
  id: number;
  uid: number;
  username: string;
  email: string;
  email_verified: boolean;
}

export interface UserProfilePublic {
  uid: number;
  username: string;
  gender: string | null;
  birthday: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface VerifyResponse {
  token: string;
  user: User;
}

export interface ApiError {
  error: string;
}
