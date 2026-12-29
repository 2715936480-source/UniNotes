import { siteConfig } from '../config/site.config';
import type { Course } from '../types/course';

export interface ContributorStat {
  name: string;
  resourceCount: number;
  courseCount: number;
  courses: string[];
}

/**
 * Pure frontend aggregation of contributor counts from courses.json.
 * Excludes empty names and the configured anonymous label (default: "匿名同学").
 */
export function aggregateContributors(
  courses: Course[],
  anonymousLabel: string = siteConfig.anonymousLabel,
): ContributorStat[] {
  const statsMap = new Map<string, { resourceCount: number; courseSet: Set<string> }>();

  for (const course of courses) {
    for (const resource of course.resources) {
      const name = resource.contributor.trim();
      if (!name || name === anonymousLabel) {
        continue;
      }

      const existing = statsMap.get(name);
      if (existing) {
        existing.resourceCount += 1;
        existing.courseSet.add(course.name);
      } else {
        statsMap.set(name, {
          resourceCount: 1,
          courseSet: new Set([course.name]),
        });
      }
    }
  }

  return Array.from(statsMap.entries())
    .map(([name, info]) => ({
      name,
      resourceCount: info.resourceCount,
      courseCount: info.courseSet.size,
      courses: Array.from(info.courseSet),
    }))
    .sort(
      (a, b) =>
        b.resourceCount - a.resourceCount ||
        b.courseCount - a.courseCount ||
        a.name.localeCompare(b.name, 'zh-CN'),
    );
}
