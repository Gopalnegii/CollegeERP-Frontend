import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { coursesAdapter, departmentsAdapter, rolesAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import type { Course, Department, Role } from '@/types/domain';

export function useDepartmentLookup(enabled = true) {
  const query = useQuery({
    queryKey: queryKeys.departments.all,
    queryFn: departmentsAdapter.getAll,
    enabled,
    staleTime: 60_000,
  });

  const departmentMap = useMemo(() => {
    const map = new Map<number, Department>();
    for (const dept of query.data ?? []) {
      map.set(dept.id, dept);
    }
    return map;
  }, [query.data]);

  return { ...query, departments: query.data ?? [], departmentMap };
}

export function useCourseLookup(enabled = true) {
  const query = useQuery({
    queryKey: queryKeys.courses.all,
    queryFn: coursesAdapter.getAll,
    enabled,
    staleTime: 60_000,
  });

  const courseMap = useMemo(() => {
    const map = new Map<number, Course>();
    for (const course of query.data ?? []) {
      map.set(course.id, course);
    }
    return map;
  }, [query.data]);

  return { ...query, courses: query.data ?? [], courseMap };
}

export function useRoleLookup(enabled = true) {
  const query = useQuery({
    queryKey: queryKeys.roles.all,
    queryFn: rolesAdapter.getAll,
    enabled,
    staleTime: 60_000,
  });

  const roleMap = useMemo(() => {
    const map = new Map<number, Role>();
    for (const role of query.data ?? []) {
      map.set(role.id, role);
    }
    return map;
  }, [query.data]);

  return { ...query, roles: query.data ?? [], roleMap };
}
