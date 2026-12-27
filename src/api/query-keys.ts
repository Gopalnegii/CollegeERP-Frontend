export const queryKeys = {
  departments: {
    all: ['departments'] as const,
    detail: (id: number) => ['departments', id] as const,
  },
  courses: {
    all: ['courses'] as const,
    detail: (id: number) => ['courses', id] as const,
  },
  semesters: {
    all: ['semesters'] as const,
    byCourse: (courseId: number) => ['semesters', 'course', courseId] as const,
    detail: (id: number) => ['semesters', id] as const,
  },
  students: {
    all: ['students'] as const,
    me: ['students', 'me'] as const,
    detail: (id: number) => ['students', id] as const,
  },
  faculty: {
    all: ['faculty'] as const,
    me: ['faculty', 'me'] as const,
    detail: (id: number) => ['faculty', id] as const,
  },
  roles: {
    all: ['roles'] as const,
    detail: (id: number) => ['roles', id] as const,
  },
  users: {
    all: ['users'] as const,
    me: ['users', 'me'] as const,
    detail: (id: number) => ['users', id] as const,
  },
};
