import coursesData from '../data/courses.json';
import { DEV_PREVIEW_COURSES } from '../data/devPreviewCourses';
import type { Course } from '../types/course';

export function isDevDemoMode(search: string): boolean {
  if (!import.meta.env.DEV) {
    return false;
  }
  return new URLSearchParams(search).get('demo') === '1';
}

export function getCatalogCourses(search: string): Course[] {
  if (import.meta.env.DEV && isDevDemoMode(search)) {
    return DEV_PREVIEW_COURSES;
  }
  return coursesData as Course[];
}

export function buildAppLink(
  pathname: string,
  currentSearch: string,
  options?: {
    preserveLayout?: boolean;
    extraParams?: Record<string, string>;
  },
): string {
  const currentParams = new URLSearchParams(currentSearch);
  const nextParams = new URLSearchParams();

  if (import.meta.env.DEV && currentParams.get('demo') === '1') {
    nextParams.set('demo', '1');
  }

  if (options?.preserveLayout) {
    const layout = currentParams.get('layout');
    if (layout === 'ocw' || layout === 'hf') {
      nextParams.set('layout', layout);
    }
    const banner = currentParams.get('banner');
    if (banner === 'forest' || banner === 'obsidian') {
      nextParams.set('banner', banner);
    }
  }

  if (options?.extraParams) {
    for (const [key, value] of Object.entries(options.extraParams)) {
      if (value) {
        nextParams.set(key, value);
      }
    }
  }

  const queryString = nextParams.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
}

export function getCourseTeachers(
  course: Course,
  limit = 2,
  moreSuffix = '等',
): string {
  const seen = new Set<string>();
  const teachers: string[] = [];

  for (const resource of course.resources) {
    const name = resource.teacher.trim();
    if (!name || seen.has(name)) {
      continue;
    }
    seen.add(name);
    teachers.push(name);
  }

  if (teachers.length === 0) {
    return '';
  }

  if (teachers.length <= limit) {
    return teachers.join('、');
  }

  return `${teachers.slice(0, limit).join('、')}${moreSuffix}`;
}
