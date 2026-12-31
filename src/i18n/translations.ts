import { siteConfig } from '../config/site.config';
import {
  EXAM_TYPE_LABELS,
  RESOURCE_TYPE_LABELS,
  type ExamType,
  type ResourceType,
} from '../types/course';

export type Language = 'zh' | 'en';

export interface TranslationDict {
  docTitle: string;
  brandSub: string;
  universityName: string;
  teachersMoreSuffix: string;
  navAria: string;
  navCourses: string;
  navContributors: string;
  navAbout: string;
  navSubmit: string;
  langSwitchAria: string;
  toDarkLabel: string;
  toLightLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  searchPlaceholderCompact: string;
  searchLabel: string;
  searchButton: string;
  clearSearchAria: string;
  filtersTitle: string;
  clearAll: string;
  collegesGroup: string;
  collegeSearchPlaceholder: string;
  collegeSearchLabel: string;
  noMatchingColleges: string;
  examTypeGroup: string;
  resourceTypeGroup: string;
  tabListAria: string;
  tabCourses: string;
  tabResources: string;
  sortLabel: string;
  sortAria: string;
  sortDefault: string;
  sortResources: string;
  sortName: string;
  viewToggleAria: string;
  viewArchiveTitle: string;
  viewCompactTitle: string;
  coursesUnit: (count: number) => string;
  resourcesUnit: (count: number) => string;
  collegesStat: (count: number) => string;
  tipsStat: (count: number) => string;
  moreItems: (count: number) => string;
  resourcesShortLabel: (count: number) => string;
  emptyCatalogText: string;
  emptyCatalogCta: string;
  emptyCoursesResult: string;
  emptyResourcesResult: string;
  resetButton: string;
  courseNotFoundTitle: string;
  courseNotFoundDesc: string;
  backToCourses: string;
  breadcrumbAria: string;
  updatedAt: (date: string) => string;
  contributeCourse: string;
  courseResourcesHeading: string;
  reportErrataCourse: string;
  takedownLink: string;
  resourcesTableHeader: string;
  actionsTableHeader: string;
  noResourcesYet: string;
  previewButton: string;
  downloadButton: string;
  reportButton: string;
  examTipsHeading: string;
  noExamTipsYet: string;
  modalOpenNewTab: string;
  modalCloseAria: string;
  modalFallbackHint: string;
  contributorsKicker: string;
  contributorsTitle: string;
  contributorsSubtitle: string;
  contributorsCountStat: (count: number) => string;
  attributedResourcesStat: (count: number) => string;
  contributorHeader: string;
  statsHeader: string;
  noContributorsYet: string;
  contributorRowStats: (courses: number, resources: number) => string;
  aboutKicker: string;
  aboutTitle: string;
  aboutIntro: string;
  aboutFlowTitle: string;
  aboutSteps: Array<{ lead: string; bodyBeforeCode?: string; code?: string; body: string }>;
  aboutSubmitForm: string;
  aboutSubmitEmail: string;
  aboutGithubIssue: string;
  aboutRepo: string;
  aboutRulesTitle: string;
  aboutAcceptedTitle: string;
  aboutRejectedTitle: string;
  aboutTipsTitle: string;
  aboutAcceptedRules: string[];
  aboutRejectedRules: string[];
  aboutSafeTips: string[];
  aboutDisclaimerTitle: string;
  aboutDisclaimer: string;
  footerTagline: string;
  footerTakedown: string;
  footerGithub: string;
}

const EXAM_TYPE_EN: Record<string, string> = {
  'open-book': 'Open Book',
  'closed-book': 'Closed Book',
  'semi-open-book': 'Semi-Open Book',
  paper: 'Term Paper',
  project: 'Course Project',
  other: 'Other Assessment',
  开卷考试: 'Open Book',
  闭卷考试: 'Closed Book',
  半开卷: 'Semi-Open Book',
  课程论文: 'Term Paper',
  '大作业 / 项目': 'Course Project',
  其他考核: 'Other Assessment',
};

const RESOURCE_TYPE_EN: Record<string, string> = {
  'cheat-sheet': 'Cheat Sheet',
  notes: 'Study Notes',
  outline: 'Review Outline',
  recall: 'Exam Topic Recall',
  'lab-guide': 'Lab & Project Guide',
  开卷速查表: 'Cheat Sheet',
  个人复习笔记: 'Study Notes',
  '复习提纲 / 导图': 'Review Outline',
  考后重点回忆: 'Exam Topic Recall',
  实验避坑指南: 'Lab & Project Guide',
};

export function translateExamType(value: ExamType | string, lang: Language): string {
  if (lang === 'en') {
    return EXAM_TYPE_EN[value] ?? value;
  }
  return EXAM_TYPE_LABELS[value as ExamType] ?? value;
}

export function translateResourceType(
  value: ResourceType | string,
  lang: Language,
): string {
  if (lang === 'en') {
    return RESOURCE_TYPE_EN[value] ?? value;
  }
  return RESOURCE_TYPE_LABELS[value as ResourceType] ?? value;
}

export function translateContributor(name: string, lang: Language): string {
  if (lang === 'en' && name.trim() === siteConfig.anonymousLabel) {
    return 'Anonymous';
  }
  return name;
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  zh: {
    docTitle: 'UniNotes — 北京林业大学课程笔记与复习资料共享站',
    brandSub: '北林课程库',
    universityName: siteConfig.universityName,
    teachersMoreSuffix: '等',
    navAria: '主导航',
    navCourses: '课程库',
    navContributors: '贡献榜',
    navAbout: '关于与规范',
    navSubmit: '投稿',
    langSwitchAria: '切换语言',
    toDarkLabel: '切换为深色模式',
    toLightLabel: '切换为浅色模式',
    heroTitle: '探索北林课程资料',
    heroSubtitle: '免费共享复习笔记、开卷速查与备考经验',
    searchPlaceholder: '搜索课程名称、课程号、授课教师或资料',
    searchPlaceholderCompact: '检索课程名称、课程号、授课教师或资料',
    searchLabel: '搜索课程',
    searchButton: '搜索',
    clearSearchAria: '清空搜索',
    filtersTitle: '筛选',
    clearAll: '全部清除',
    collegesGroup: '所属学院',
    collegeSearchPlaceholder: '搜索学院...',
    collegeSearchLabel: '搜索学院',
    noMatchingColleges: '无匹配学院',
    examTypeGroup: '考核方式',
    resourceTypeGroup: '资料类型',
    tabListAria: '结果分类',
    tabCourses: '全部课程',
    tabResources: '资料总览',
    sortLabel: '排序',
    sortAria: '排序方式',
    sortDefault: '最近更新',
    sortResources: '资料最多',
    sortName: '名称排序',
    viewToggleAria: '视图切换',
    viewArchiveTitle: '档案卡片视图',
    viewCompactTitle: '紧凑双列视图',
    coursesUnit: () => '门课程',
    resourcesUnit: () => '份资料',
    collegesStat: (count) => `${count} 个学院`,
    tipsStat: (count) => `${count} 条提示`,
    moreItems: (count) => `+ ${count} 项`,
    resourcesShortLabel: () => '份资料',
    emptyCatalogText: '暂无已收录课程资料',
    emptyCatalogCta: '投稿第一份资料',
    emptyCoursesResult: '未找到匹配课程',
    emptyResourcesResult: '未找到匹配资料',
    resetButton: '重置',
    courseNotFoundTitle: '未找到该课程',
    courseNotFoundDesc: '该课程尚未收录或链接已失效。',
    backToCourses: '返回课程库',
    breadcrumbAria: '面包屑',
    updatedAt: (date) => `更新于 ${date}`,
    contributeCourse: '补充本课资料',
    courseResourcesHeading: '课程资料',
    reportErrataCourse: '课程勘误',
    takedownLink: '侵权下架',
    resourcesTableHeader: '资料清单',
    actionsTableHeader: '操作',
    noResourcesYet: '暂无已收录资料',
    previewButton: '预览',
    downloadButton: '下载',
    reportButton: '勘误',
    examTipsHeading: '备考提示',
    noExamTipsYet: '暂无备考提示',
    modalOpenNewTab: '新标签打开',
    modalCloseAria: '关闭预览',
    modalFallbackHint: '若当前设备无法内联显示，请使用上方新标签打开或下载。',
    contributorsKicker: 'Contributors',
    contributorsTitle: '贡献榜',
    contributorsSubtitle: `按署名资料份数与覆盖课程数统计，不含${siteConfig.anonymousLabel}记录。`,
    contributorsCountStat: (count) => `${count} 位贡献者`,
    attributedResourcesStat: (count) => `${count} 份署名资料`,
    contributorHeader: '贡献者',
    statsHeader: '统计',
    noContributorsYet: '暂无署名贡献记录',
    contributorRowStats: (courses, resources) => `${courses} 门课 · ${resources} 份资料`,
    aboutKicker: 'About',
    aboutTitle: '关于与规范',
    aboutIntro: `${siteConfig.siteName} 是面向${siteConfig.universityName}同学的非营利开源课程资料索引站，免费、免登录、无转发限制，用于沉淀可复用的原创复习笔记、开卷速查表与备考经验。`,
    aboutFlowTitle: '投稿渠道与流程',
    aboutSteps: [
      {
        lead: '1. 提交资料：',
        body: `通过在线表单或 GitHub Issue 填写课程、教师、学期与考核方式，可选择署名或「${siteConfig.anonymousLabel}」。`,
      },
      {
        lead: '2. 合规审核：',
        body: '检查是否包含原版课件、原卷或隐私信息，清理 PDF 元数据后归档至对象存储。',
      },
      {
        lead: '3. 更新索引：',
        bodyBeforeCode: '通过结构校验写入',
        code: 'src/data/courses.json',
        body: '并自动构建发布。',
      },
    ],
    aboutSubmitForm: '前往投稿表单',
    aboutSubmitEmail: '邮箱投稿',
    aboutGithubIssue: 'GitHub Issue 投稿',
    aboutRepo: '开源仓库',
    aboutRulesTitle: '收录范围与合规红线',
    aboutAcceptedTitle: '欢迎收录',
    aboutRejectedTitle: '明确拒收',
    aboutTipsTitle: '整理建议',
    aboutAcceptedRules: siteConfig.acceptedContentRules,
    aboutRejectedRules: siteConfig.rejectedContentRules,
    aboutSafeTips: siteConfig.safeRewriteTips,
    aboutDisclaimerTitle: '免责声明与侵权下架',
    aboutDisclaimer: siteConfig.disclaimer,
    footerTagline: `${siteConfig.universityName}非营利课程资料索引`,
    footerTakedown: '侵权下架',
    footerGithub: 'GitHub',
  },
  en: {
    docTitle: 'UniNotes — BJFU Open Course Notes & Study Archive',
    brandSub: 'BJFU Archive',
    universityName: 'Beijing Forestry University',
    teachersMoreSuffix: ' et al.',
    navAria: 'Primary Navigation',
    navCourses: 'Courses',
    navContributors: 'Contributors',
    navAbout: 'About',
    navSubmit: 'Submit',
    langSwitchAria: 'Switch language',
    toDarkLabel: 'Switch to Dark Mode',
    toLightLabel: 'Switch to Light Mode',
    heroTitle: 'Explore BJFU Course Archive',
    heroSubtitle: 'Free open study notes, cheat sheets, and exam prep guides',
    searchPlaceholder: 'Search courses, codes, instructors, or resources',
    searchPlaceholderCompact: 'Search courses, codes, instructors, or resources',
    searchLabel: 'Search courses',
    searchButton: 'Search',
    clearSearchAria: 'Clear search',
    filtersTitle: 'Filters',
    clearAll: 'Clear All',
    collegesGroup: 'Colleges',
    collegeSearchPlaceholder: 'Search colleges...',
    collegeSearchLabel: 'Search colleges',
    noMatchingColleges: 'No matching colleges',
    examTypeGroup: 'Exam Type',
    resourceTypeGroup: 'Resource Type',
    tabListAria: 'Result categories',
    tabCourses: 'COURSES',
    tabResources: 'RESOURCES',
    sortLabel: 'Sort by',
    sortAria: 'Sort order',
    sortDefault: 'Recently Updated',
    sortResources: 'Most Resources',
    sortName: 'Course Name',
    viewToggleAria: 'View layout toggle',
    viewArchiveTitle: 'Archive Card View',
    viewCompactTitle: 'Compact Grid View',
    coursesUnit: (count) => (count === 1 ? 'course' : 'courses'),
    resourcesUnit: (count) => (count === 1 ? 'resource' : 'resources'),
    collegesStat: (count) => `${count} ${count === 1 ? 'college' : 'colleges'}`,
    tipsStat: (count) => `${count} ${count === 1 ? 'tip' : 'tips'}`,
    moreItems: (count) => `+ ${count} more`,
    resourcesShortLabel: (count) => (count === 1 ? 'resource' : 'resources'),
    emptyCatalogText: 'No course resources archived yet',
    emptyCatalogCta: 'Submit First Resource',
    emptyCoursesResult: 'No matching courses found',
    emptyResourcesResult: 'No matching resources found',
    resetButton: 'Reset',
    courseNotFoundTitle: 'Course not found',
    courseNotFoundDesc: 'This course is not archived yet or the link is invalid.',
    backToCourses: 'Back to Courses',
    breadcrumbAria: 'Breadcrumb',
    updatedAt: (date) => `Updated ${date}`,
    contributeCourse: 'Contribute to this course',
    courseResourcesHeading: 'Course Resources',
    reportErrataCourse: 'Report Errata',
    takedownLink: 'Takedown Request',
    resourcesTableHeader: 'Resources',
    actionsTableHeader: 'Actions',
    noResourcesYet: 'No resources archived yet',
    previewButton: 'Preview',
    downloadButton: 'Download',
    reportButton: 'Report',
    examTipsHeading: 'Exam Tips',
    noExamTipsYet: 'No exam tips yet',
    modalOpenNewTab: 'Open in New Tab',
    modalCloseAria: 'Close preview',
    modalFallbackHint:
      'If inline PDF rendering is unavailable on this device, use Open in New Tab or Download above.',
    contributorsKicker: 'Contributors',
    contributorsTitle: 'Contributors',
    contributorsSubtitle:
      'Ranked by attributed resource count and courses covered. Anonymous submissions are excluded.',
    contributorsCountStat: (count) =>
      `${count} ${count === 1 ? 'contributor' : 'contributors'}`,
    attributedResourcesStat: (count) =>
      `${count} attributed ${count === 1 ? 'resource' : 'resources'}`,
    contributorHeader: 'Contributor',
    statsHeader: 'Contributions',
    noContributorsYet: 'No attributed contributions yet',
    contributorRowStats: (courses, resources) =>
      `${courses} ${courses === 1 ? 'course' : 'courses'} · ${resources} ${resources === 1 ? 'resource' : 'resources'}`,
    aboutKicker: 'About',
    aboutTitle: 'About & Guidelines',
    aboutIntro: `${siteConfig.siteName} is a non-profit, open-source course resource index for Beijing Forestry University students. It is free, requires no login, and has no sharing barriers — built to preserve original study notes, cheat sheets, and exam prep experience.`,
    aboutFlowTitle: 'Submission Channels & Workflow',
    aboutSteps: [
      {
        lead: '1. Submit materials: ',
        body: 'Fill in the course, instructor, semester, and exam format via the online form or GitHub Issue. Attribution or anonymous submission are both supported.',
      },
      {
        lead: '2. Compliance review: ',
        body: 'Submissions are screened to exclude copyrighted slides, original exams, and personal data. PDF metadata is stripped before archiving to object storage.',
      },
      {
        lead: '3. Index update: ',
        bodyBeforeCode: 'Validated entries are written to',
        code: 'src/data/courses.json',
        body: 'and automatically deployed.',
      },
    ],
    aboutSubmitForm: 'Submission Form',
    aboutSubmitEmail: 'Email Submission',
    aboutGithubIssue: 'Submit via GitHub Issue',
    aboutRepo: 'GitHub Repository',
    aboutRulesTitle: 'Scope & Compliance Guidelines',
    aboutAcceptedTitle: 'Accepted Content',
    aboutRejectedTitle: 'Prohibited Content',
    aboutTipsTitle: 'Preparation Tips',
    aboutAcceptedRules: [
      'Student-authored study notes, key-concept summaries, and formula sheets',
      'Open-book cheat sheets, chapter indexes, and knowledge-framework tables',
      'Lab and project setup guides covering common pitfalls and debugging tips',
      'De-identified topic outlines summarizing exam modules without verbatim questions',
      'Original practice problems with newly authored scenarios and data',
    ],
    aboutRejectedRules: [
      'Unauthorized instructor slide decks or PDFs exported directly from slides',
      'Original practice sheets, past final exams, or official grading rubrics',
      'Pirated textbook scans or restricted internal teaching materials',
      'Files containing personal data such as phone numbers, emails, student IDs, or transcripts',
      'Materials containing commercial ads, paid-course promotions, or malicious links',
    ],
    aboutSafeTips: [
      'Rewrite key concepts in your own words and build summary tables from textbooks rather than uploading original slides.',
      'When summarizing exams, capture only topic coverage, question formats, and common pitfalls — never paste verbatim prompts or photos.',
      'Replace problem contexts and datasets with original variants when compiling practice exercises.',
      'Remove personal identifiers from cover pages before uploading; the ingestion pipeline also strips PDF metadata.',
    ],
    aboutDisclaimerTitle: 'Disclaimer & Takedown',
    aboutDisclaimer:
      'UniNotes is a non-profit, static study index for Beijing Forestry University students. It archives only original student notes, cheat sheets, lab guides, de-identified exam outlines, and original practice sets — never instructor slides, original exam papers, or pirated textbooks. Copyright belongs to each original author. Instructors or rights holders requesting removal may email uninotes_help@126.com and items will be taken down promptly after verification.',
    footerTagline: 'Non-Profit BJFU Course Resource Index',
    footerTakedown: 'Takedown',
    footerGithub: 'GitHub',
  },
};
