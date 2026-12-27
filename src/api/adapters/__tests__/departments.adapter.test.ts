import { describe, expect, it } from 'vitest';
import {
  adaptDepartmentFromApi,
  toCreateDepartmentPayload,
  toUpdateDepartmentPayload,
} from '@/api/adapters/departments.adapter';

describe('departments adapter payload normalization', () => {
  it('maps clean domain input to POST /api/departments { name, code } contract', () => {
    const payload = toCreateDepartmentPayload({
      code: ' cse ',
      name: ' Computer Science ',
    });

    expect(payload).toEqual({
      name: 'Computer Science',
      code: 'CSE',
    });
  });

  it('maps clean domain input to PUT /api/departments/{id} { departmentCode, departmentName } contract', () => {
    const payload = toUpdateDepartmentPayload({
      code: ' ece ',
      name: ' Electronics & Communication ',
    });

    expect(payload).toEqual({
      departmentCode: 'ECE',
      departmentName: 'Electronics & Communication',
    });
  });

  it('normalizes both camelCase and PascalCase DepartmentResponse into clean Department model', () => {
    expect(
      adaptDepartmentFromApi({
        departmentId: 4,
        departmentCode: 'MECH',
        departmentName: 'Mechanical Engineering',
      }),
    ).toEqual({
      id: 4,
      code: 'MECH',
      name: 'Mechanical Engineering',
    });

    expect(
      adaptDepartmentFromApi({
        DepartmentId: 7,
        DepartmentCode: 'CIVIL',
        DepartmentName: 'Civil Engineering',
      }),
    ).toEqual({
      id: 7,
      code: 'CIVIL',
      name: 'Civil Engineering',
    });
  });
});
