import { apiClient } from '@/api/client';
import type { Course, CourseInput } from '@/types/domain';

interface RawCourseResponse {
  courseId?: number;
  CourseId?: number;
  courseName?: string;
  CourseName?: string;
  departmentId?: number;
  DepartmentId?: number;
  totalSemesters?: number;
  TotalSemesters?: number;
}

export function adaptCourseFromApi(raw: RawCourseResponse): Course {
  return {
    id: raw.courseId ?? raw.CourseId ?? 0,
    name: raw.courseName ?? raw.CourseName ?? '',
    departmentId: raw.departmentId ?? raw.DepartmentId ?? 0,
    totalSemesters: raw.totalSemesters ?? raw.TotalSemesters ?? 0,
  };
}

function toCoursePayload(input: CourseInput) {
  return {
    courseName: input.name.trim(),
    departmentId: input.departmentId,
    totalSemesters: input.totalSemesters,
  };
}

export const coursesAdapter = {
  async getAll(): Promise<Course[]> {
    const { data } = await apiClient.get<RawCourseResponse[]>('/api/Course');
    return data.map(adaptCourseFromApi);
  },

  async getById(id: number): Promise<Course> {
    const { data } = await apiClient.get<RawCourseResponse>(`/api/Course/${id}`);
    return adaptCourseFromApi(data);
  },

  async create(input: CourseInput): Promise<Course> {
    const { data } = await apiClient.post<RawCourseResponse>('/api/Course', toCoursePayload(input));
    return adaptCourseFromApi(data);
  },

  async update(id: number, input: CourseInput): Promise<Course> {
    const { data } = await apiClient.put<RawCourseResponse>(
      `/api/Course/${id}`,
      toCoursePayload(input),
    );
    return adaptCourseFromApi(data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/api/Course/${id}`);
  },
};
