import { apiClient } from '@/api/client';
import type { Semester, SemesterInput } from '@/types/domain';

interface RawSemesterResponse {
  semesterId?: number;
  SemesterId?: number;
  courseId?: number;
  CourseId?: number;
  semesterNo?: number;
  SemesterNo?: number;
}

export function adaptSemesterFromApi(raw: RawSemesterResponse): Semester {
  return {
    id: raw.semesterId ?? raw.SemesterId ?? 0,
    courseId: raw.courseId ?? raw.CourseId ?? 0,
    semesterNo: raw.semesterNo ?? raw.SemesterNo ?? 0,
  };
}

function toSemesterPayload(input: SemesterInput) {
  return {
    courseId: input.courseId,
    semesterNo: input.semesterNo,
  };
}

export const semestersAdapter = {
  async getAll(): Promise<Semester[]> {
    const { data } = await apiClient.get<RawSemesterResponse[]>('/api/Semester');
    return data.map(adaptSemesterFromApi);
  },

  async getById(id: number): Promise<Semester> {
    const { data } = await apiClient.get<RawSemesterResponse>(`/api/Semester/${id}`);
    return adaptSemesterFromApi(data);
  },

  async getByCourseId(courseId: number): Promise<Semester[]> {
    const { data } = await apiClient.get<RawSemesterResponse[]>(`/api/Semester/course/${courseId}`);
    return data.map(adaptSemesterFromApi);
  },

  async create(input: SemesterInput): Promise<Semester> {
    const { data } = await apiClient.post<RawSemesterResponse>(
      '/api/Semester',
      toSemesterPayload(input),
    );
    return adaptSemesterFromApi(data);
  },

  async update(id: number, input: SemesterInput): Promise<Semester> {
    const { data } = await apiClient.put<RawSemesterResponse>(
      `/api/Semester/${id}`,
      toSemesterPayload(input),
    );
    return adaptSemesterFromApi(data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/api/Semester/${id}`);
  },
};
