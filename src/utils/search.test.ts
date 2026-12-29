import { describe, expect, it } from 'vitest';
import type { Course } from '../types/course';
import {
  filterAndSearchCourses,
  getLatestSemester,
  getUniqueColleges,
} from './search';

const sampleCourses: Course[] = [
  {
    id: 'gis-spatial-analysis',
    code: 'GIS301',
    name: '地理信息系统空间分析',
    college: '地理科学学院',
    examType: 'open-book',
    updatedAt: '2026-12-10',
    tips: [
      {
        id: 't1',
        content: '做缓冲区分析前务必统一投影坐标系，经纬度坐标直接算面积会出错。',
        author: '林疏桐',
        semester: '2026-秋',
      },
    ],
    resources: [
      {
        id: 'r1',
        title: '空间分析开卷速查手册',
        type: 'cheat-sheet',
        teacher: '陈志远',
        semester: '2026-秋',
        fileFormat: 'pdf',
        fileSize: '2.4 KB',
        storageKey: 'sample-files/demo-open-book-notes.pdf',
        contributor: '林疏桐',
        highlightTag: '97分高分整理',
        description: '涵盖坐标系转换、叠加分析与插值对比。',
        updatedAt: '2026-12-10',
      },
    ],
  },
  {
    id: 'linear-algebra-a',
    code: 'MATH102',
    name: '线性代数 A',
    college: '数学科学学院',
    examType: 'closed-book',
    updatedAt: '2026-12-18',
    tips: [
      {
        id: 't2',
        content: '特征值与实对称矩阵正交对角化每年都是综合题重点。',
        author: '陆知行',
        semester: '2026-秋',
      },
    ],
    resources: [
      {
        id: 'r2',
        title: '矩阵秩与线性空间复习提纲',
        type: 'outline',
        teacher: '周明德',
        semester: '2026-秋',
        fileFormat: 'pdf',
        fileSize: '2.2 KB',
        storageKey: 'sample-files/demo-review-outline.pdf',
        contributor: '陆知行',
        updatedAt: '2026-12-18',
      },
      {
        id: 'r3',
        title: '考后核心证明题思路回忆',
        type: 'recall',
        teacher: '周明德',
        semester: '2026-春',
        fileFormat: 'pdf',
        fileSize: '2.2 KB',
        storageKey: 'sample-files/demo-review-outline.pdf',
        contributor: '林疏桐',
        updatedAt: '2026-07-02',
      },
    ],
  },
  {
    id: 'operating-systems',
    code: 'CS305',
    name: '操作系统原理与实验',
    college: '计算机科学与技术学院',
    examType: 'project',
    updatedAt: '2026-11-29',
    tips: [
      {
        id: 't3',
        content: '实验三并发锁调试建议提前熟悉 gdb 多线程断点。',
        author: '匿名同学',
        semester: '2026-秋',
      },
    ],
    resources: [
      {
        id: 'r4',
        title: '内核实验与并发调试避坑指南',
        type: 'lab-guide',
        teacher: '王建国',
        semester: '2026-秋',
        fileFormat: 'pdf',
        fileSize: '2.4 KB',
        storageKey: 'sample-files/demo-open-book-notes.pdf',
        contributor: '陈星河',
        highlightTag: '实验满分踩坑记录',
        updatedAt: '2026-11-29',
      },
    ],
  },
];

describe('filterAndSearchCourses', () => {
  it('returns all courses sorted by updatedAt desc without mutating input', () => {
    const originalOrder = sampleCourses.map((c) => c.id);
    const result = filterAndSearchCourses(sampleCourses, {});

    expect(result.map((c) => c.id)).toEqual([
      'linear-algebra-a',
      'gis-spatial-analysis',
      'operating-systems',
    ]);
    expect(sampleCourses.map((c) => c.id)).toEqual(originalOrder);
  });

  it('supports Chinese substring search across name, college, teacher, resource, highlightTag, and tip', () => {
    expect(
      filterAndSearchCourses(sampleCourses, { query: '空间分析' }).map((c) => c.id),
    ).toContain('gis-spatial-analysis');

    expect(
      filterAndSearchCourses(sampleCourses, { query: '数学科学' }).map((c) => c.id),
    ).toEqual(['linear-algebra-a']);

    expect(
      filterAndSearchCourses(sampleCourses, { query: '陈志远' }).map((c) => c.id),
    ).toEqual(['gis-spatial-analysis']);

    expect(
      filterAndSearchCourses(sampleCourses, { query: '97分' }).map((c) => c.id),
    ).toEqual(['gis-spatial-analysis']);

    expect(
      filterAndSearchCourses(sampleCourses, { query: '多线程断点' }).map((c) => c.id),
    ).toEqual(['operating-systems']);
  });

  it('supports case-insensitive ASCII search and fuzzy Chinese typo tolerance', () => {
    expect(
      filterAndSearchCourses(sampleCourses, { query: 'gis' }).map((c) => c.id),
    ).toEqual(['gis-spatial-analysis']);

    // 1-char typo in "线性代数"
    expect(
      filterAndSearchCourses(sampleCourses, { query: '线性代书' }).map((c) => c.id),
    ).toEqual(['linear-algebra-a']);
  });

  it('filters by college, examType, and resourceType individually', () => {
    expect(
      filterAndSearchCourses(sampleCourses, { college: '地理科学学院' }).map(
        (c) => c.id,
      ),
    ).toEqual(['gis-spatial-analysis']);

    expect(
      filterAndSearchCourses(sampleCourses, { examType: 'closed-book' }).map(
        (c) => c.id,
      ),
    ).toEqual(['linear-algebra-a']);

    expect(
      filterAndSearchCourses(sampleCourses, { resourceType: 'lab-guide' }).map(
        (c) => c.id,
      ),
    ).toEqual(['operating-systems']);
  });

  it('combines multi-dimensional filters with keyword query', () => {
    const matched = filterAndSearchCourses(sampleCourses, {
      examType: 'open-book',
      resourceType: 'cheat-sheet',
      query: '坐标系',
    });
    expect(matched.map((c) => c.id)).toEqual(['gis-spatial-analysis']);

    const empty = filterAndSearchCourses(sampleCourses, {
      examType: 'closed-book',
      resourceType: 'lab-guide',
    });
    expect(empty).toEqual([]);
  });

  it('returns empty array for unmatched query', () => {
    expect(
      filterAndSearchCourses(sampleCourses, { query: '完全不存在的课程XYZ999' }),
    ).toEqual([]);
  });
});

describe('getUniqueColleges and getLatestSemester', () => {
  it('returns deduplicated sorted colleges', () => {
    const colleges = getUniqueColleges([...sampleCourses, sampleCourses[0]]);
    expect(colleges).toHaveLength(3);
    expect(colleges).toContain('地理科学学院');
    expect(colleges).toContain('数学科学学院');
    expect(colleges).toContain('计算机科学与技术学院');
  });

  it('picks the latest semester chronologically', () => {
    expect(getLatestSemester(sampleCourses[1])).toBe('2026-秋');
  });
});
