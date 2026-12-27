import { apiClient } from '@/api/client';
import type {
  ChangePasswordInput,
  CreateUserInput,
  UpdateMyProfileInput,
  UpdateUserInput,
  User,
} from '@/types/domain';

interface RawUserResponse {
  userId?: number;
  UserId?: number;
  email?: string;
  Email?: string;
  roleId?: number;
  RoleId?: number;
}

export function adaptUserFromApi(raw: RawUserResponse): User {
  return {
    id: raw.userId ?? raw.UserId ?? 0,
    email: raw.email ?? raw.Email ?? '',
    roleId: raw.roleId ?? raw.RoleId ?? 0,
  };
}

export const usersAdapter = {
  async getAll(): Promise<User[]> {
    const { data } = await apiClient.get<RawUserResponse[]>('/api/User');
    return data.map(adaptUserFromApi);
  },

  async getMe(): Promise<User> {
    const { data } = await apiClient.get<RawUserResponse>('/api/User/me');
    return adaptUserFromApi(data);
  },

  async getById(id: number): Promise<User> {
    const { data } = await apiClient.get<RawUserResponse>(`/api/User/${id}`);
    return adaptUserFromApi(data);
  },

  async create(input: CreateUserInput): Promise<User> {
    const { data } = await apiClient.post<RawUserResponse>('/api/User', {
      email: input.email.trim(),
      password: input.password,
      roleId: input.roleId,
    });
    return adaptUserFromApi(data);
  },

  async update(id: number, input: UpdateUserInput): Promise<User> {
    const { data } = await apiClient.put<RawUserResponse>(`/api/User/${id}`, {
      email: input.email.trim(),
      roleId: input.roleId,
    });
    return adaptUserFromApi(data);
  },

  async updateMe(input: UpdateMyProfileInput): Promise<User> {
    const { data } = await apiClient.put<RawUserResponse>('/api/User/me', {
      email: input.email.trim(),
      currentPassword: input.currentPassword,
    });
    return adaptUserFromApi(data);
  },

  async changePassword(input: ChangePasswordInput): Promise<void> {
    await apiClient.put('/api/User/ChangePassword', {
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
    });
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/api/User/${id}`);
  },
};
