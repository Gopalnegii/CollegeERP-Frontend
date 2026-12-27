import { apiClient } from '@/api/client';
import { getJwtExpiryMs } from '@/lib/jwt';
import type { AuthSession } from '@/types/domain';

interface RawLoginResponse {
  token?: string;
  Token?: string;
  userId?: number;
  UserId?: number;
  email?: string;
  Email?: string;
  role?: string;
  Role?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export function adaptLoginResponse(raw: RawLoginResponse): AuthSession {
  const token = raw.token ?? raw.Token ?? '';
  return {
    token,
    userId: raw.userId ?? raw.UserId ?? 0,
    email: raw.email ?? raw.Email ?? '',
    role: raw.role ?? raw.Role ?? '',
    expiresAt: getJwtExpiryMs(token, 5),
  };
}

export const authAdapter = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const { data } = await apiClient.post<RawLoginResponse>('/api/Auth/login', {
      email: credentials.email.trim(),
      password: credentials.password,
    });
    return adaptLoginResponse(data);
  },
};
