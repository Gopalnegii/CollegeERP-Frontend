import { apiClient } from '@/api/client';
import type { Role, RoleInput } from '@/types/domain';

interface RawRoleResponse {
  roleId?: number;
  RoleId?: number;
  roleName?: string;
  RoleName?: string;
}

export function adaptRoleFromApi(raw: RawRoleResponse): Role {
  return {
    id: raw.roleId ?? raw.RoleId ?? 0,
    name: raw.roleName ?? raw.RoleName ?? '',
  };
}

export const rolesAdapter = {
  async getAll(): Promise<Role[]> {
    const { data } = await apiClient.get<RawRoleResponse[]>('/api/Role');
    return data.map(adaptRoleFromApi);
  },

  async getById(id: number): Promise<Role> {
    const { data } = await apiClient.get<RawRoleResponse>(`/api/Role/${id}`);
    return adaptRoleFromApi(data);
  },

  async create(input: RoleInput): Promise<Role> {
    const { data } = await apiClient.post<RawRoleResponse>('/api/Role', {
      roleName: input.name.trim(),
    });
    return adaptRoleFromApi(data);
  },

  async update(id: number, input: RoleInput): Promise<Role> {
    const { data } = await apiClient.put<RawRoleResponse>(`/api/Role/${id}`, {
      roleName: input.name.trim(),
    });
    return adaptRoleFromApi(data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/api/Role/${id}`);
  },
};
