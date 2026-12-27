import {
  BookOpen,
  Building2,
  CalendarCheck2,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Library,
  Shield,
  UserCircle,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  allowedRoles?: readonly string[];
  comingSoon?: boolean;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

const ALL_NAV_SECTIONS: NavSection[] = [
  {
    label: 'Overview',
    items: [
      {
        label: 'Admin Dashboard',
        to: '/admin',
        icon: LayoutDashboard,
        allowedRoles: ['SuperAdmin', 'Admin'],
      },
      {
        label: 'Faculty Profile',
        to: '/faculty/profile',
        icon: UserCircle,
        allowedRoles: ['Faculty'],
      },
      {
        label: 'Student Profile',
        to: '/student/profile',
        icon: GraduationCap,
        allowedRoles: ['Student'],
      },
    ],
  },
  {
    label: 'Academic Administration',
    items: [
      {
        label: 'Departments',
        to: '/admin/departments',
        icon: Building2,
        allowedRoles: ['SuperAdmin', 'Admin'],
      },
      {
        label: 'Courses',
        to: '/admin/courses',
        icon: BookOpen,
        allowedRoles: ['SuperAdmin', 'Admin'],
      },
      {
        label: 'Semesters',
        to: '/admin/semesters',
        icon: Layers,
        allowedRoles: ['SuperAdmin', 'Admin'],
      },
      {
        label: 'Students',
        to: '/admin/students',
        icon: GraduationCap,
        allowedRoles: ['SuperAdmin', 'Admin'],
      },
      {
        label: 'Faculty',
        to: '/admin/faculty',
        icon: Users,
        allowedRoles: ['SuperAdmin', 'Admin'],
      },
    ],
  },
  {
    label: 'Identity & Access',
    items: [
      {
        label: 'Users',
        to: '/admin/users',
        icon: UserCog,
        allowedRoles: ['SuperAdmin', 'Admin'],
      },
      {
        label: 'Roles',
        to: '/admin/roles',
        icon: Shield,
        allowedRoles: ['SuperAdmin', 'Admin'],
      },
    ],
  },
  {
    label: 'Upcoming ERP Modules',
    items: [
      {
        label: 'Subjects',
        to: '/modules/subjects',
        icon: Library,
        allowedRoles: ['SuperAdmin', 'Admin', 'Faculty'],
        comingSoon: true,
      },
      {
        label: 'Enrollments',
        to: '/modules/enrollments',
        icon: ClipboardList,
        allowedRoles: ['SuperAdmin', 'Admin', 'Student'],
        comingSoon: true,
      },
      {
        label: 'Attendance',
        to: '/modules/attendance',
        icon: CalendarCheck2,
        allowedRoles: ['SuperAdmin', 'Admin', 'Faculty', 'Student'],
        comingSoon: true,
      },
      {
        label: 'Exams & Marks',
        to: '/modules/exams',
        icon: FileSpreadsheet,
        allowedRoles: ['SuperAdmin', 'Admin', 'Faculty', 'Student'],
        comingSoon: true,
      },
      {
        label: 'Fees & Payments',
        to: '/modules/fees',
        icon: CreditCard,
        allowedRoles: ['SuperAdmin', 'Admin', 'Accountant', 'Student'],
        comingSoon: true,
      },
    ],
  },
  {
    label: 'Account',
    items: [
      {
        label: 'Account & Security',
        to: '/account',
        icon: UserCircle,
      },
    ],
  },
];

export function getNavigationForRole(role: string): NavSection[] {
  const normalizedRole = role.trim().toLowerCase();
  return ALL_NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => {
      if (!item.allowedRoles || item.allowedRoles.length === 0) return true;
      return item.allowedRoles.some((r) => r.toLowerCase() === normalizedRole);
    }),
  })).filter((section) => section.items.length > 0);
}
