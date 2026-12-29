import Fuse from 'fuse.js';
import type { Course, ExamType, ResourceType } from '../types/course';

export interface CourseFilterOptions {
  query?: string;
  college?: string;
  examType?: ExamType | '';
  resourceType?: ResourceType | '';
}

const FUSE_OPTIONS = {
  ignoreLocation: true,
  threshold: 0.35,
  minMatchCharLength: 1,
  includeScore: true,
  keys: [
    { name: 'name', weight: 3.0 },
    { name: 'resources.title', weight: 2.2 },
    { name: 'code', weight: 2.0 },
    { name: 'resources.teacher', weight: 2.0 },
    { name: 'college', weight: 1.8 },
    { name: 'resources.highlightTag', weight: 1.5 },
    { name: 'resources.description', weight: 1.2 },
    { name: 'tips.content', weight: 1.0 },
  ],
};

function compareByUpdatedAtDesc(a: Course, b: Course): number {
  return b.updatedAt.localeCompare(a.updatedAt);
}

/**
 * Filter courses by college / examType / resourceType and optionally run weighted Fuse.js search.
 */
export function filterAndSearchCourses(
  courses: Course[],
  options: CourseFilterOptions,
): Course[] {
  const college = options.college?.trim() ?? '';
  const examType = options.examType ?? '';
  const resourceType = options.resourceType ?? '';
  const query = options.query?.trim() ?? '';

  const filtered = courses.filter((course) => {
    if (college && course.college !== college) {
      return false;
    }
    if (examType && course.examType !== examType) {
      return false;
    }
    if (resourceType && !course.resources.some((item) => item.type === resourceType)) {
      return false;
    }
    return true;
  });

  if (!query) {
    return [...filtered].sort(compareByUpdatedAtDesc);
  }

  const fuse = new Fuse(filtered, FUSE_OPTIONS);
  return fuse.search(query).map((result) => result.item);
}

export function getUniqueColleges(courses: Course[]): string[] {
  const unique = new Set<string>();
  for (const course of courses) {
    const college = course.college.trim();
    if (college) {
      unique.add(college);
    }
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

export function getLatestSemester(course: Course): string {
  const semesters = [
    ...course.resources.map((r) => r.semester),
    ...course.tips.map((t) => t.semester),
  ].filter(Boolean);

  if (semesters.length === 0) {
    return '—';
  }

  const termRank = (sem: string): number => {
    const match = sem.match(/(\d{4})[^\d]*(春|夏|秋|冬)/);
    if (!match) return 0;
    const year = Number(match[1]);
    const termOrder: Record<string, number> = { 春: 1, 夏: 2, 秋: 3, 冬: 4 };
    return year * 10 + (termOrder[match[2]] ?? 0);
  };

  return [...semesters].sort((a, b) => termRank(b) - termRank(a) || b.localeCompare(a))[0];
}
