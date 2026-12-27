import { apiClient } from '@/api/client';
import type {
  CreateDepartmentInput,
  Department,
  UpdateDepartmentInput,
} from '@/types/domain';

/**
 * Raw backend DTO shapes for Department endpoints:
 * - POST /api/departments expects `{ name, code }` (CreateDepartmentDTO)
 * - PUT /api/departments/{id} expects `{ departmentCode, departmentName }` (UpdateDepartmentRequest)
 * - GET/POST/PUT responses return `{ departmentId, departmentCode, departmentName }` (DepartmentResponse)
 */
export interface RawDepartmentResponse {
  departmentId?: number;
  DepartmentId?: number;
  departmentCode?: string;
  DepartmentCode?: string;
  departmentName?: string;
  DepartmentName?: string;
}

export interface RawCreateDepartmentPayload {
  name: string;
  code: string;
}

export interface RawUpdateDepartmentPayload {
  departmentCode: string;
  departmentName: string;
}

export function adaptDepartmentFromApi(raw: RawDepartmentResponse): Department {
  return {
    id: raw.departmentId ?? raw.DepartmentId ?? 0,
    code: raw.departmentCode ?? raw.DepartmentCode ?? '',
    name: raw.departmentName ?? raw.DepartmentName ?? '',
  };
}

export function toCreateDepartmentPayload(
  input: CreateDepartmentInput,
): RawCreateDepartmentPayload {
  return {
    name: input.name.trim(),
    code: input.code.trim().toUpperCase(),
  };
}

export function toUpdateDepartmentPayload(
  input: UpdateDepartmentInput,
): RawUpdateDepartmentPayload {
  return {
    departmentCode: input.code.trim().toUpperCase(),
    departmentName: input.name.trim(),
  };
}

export const departmentsAdapter = {
  async getAll(): Promise<Department[]> {
    const { data } = await apiClient.get<RawDepartmentResponse[]>('/api/departments');
    return data.map(adaptDepartmentFromApi);
  },

  async getById(id: number): Promise<Department> {
    const { data } = await apiClient.get<RawDepartmentResponse>(`/api/departments/${id}`);
    return adaptDepartmentFromApi(data);
  },

  async create(input: CreateDepartmentInput): Promise<Department> {
    const { data } = await apiClient.post<RawDepartmentResponse>(
      '/api/departments',
      toCreateDepartmentPayload(input),
    );
    return adaptDepartmentFromApi(data);
  },

  async update(id: number, input: UpdateDepartmentInput): Promise<Department> {
    const { data } = await apiClient.put<RawDepartmentResponse>(
      `/api/departments/${id}`,
      toUpdateDepartmentPayload(input),
    );
    return adaptDepartmentFromApi(data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/api/departments/${id}`);
  },
};
