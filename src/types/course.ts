export type ExamType = 'open-book' | 'closed-book' | 'paper' | 'project' | 'other';

export type ResourceType =
  | 'cheat-sheet'   // 开卷速查表
  | 'notes'         // 个人复习笔记
  | 'outline'       // 复习提纲/思维导图
  | 'recall'        // 考后重点回忆
  | 'lab-guide';    // 实验/大作业避坑指南

export type FileFormat = 'pdf' | 'docx' | 'md' | 'zip';

export interface CourseTip {
  id: string;
  content: string;        // 给后来人的避坑提示
  author: string;         // 署名或 "匿名同学"
  semester: string;       // 如 "2026-秋"
}

export interface ResourceItem {
  id: string;
  title: string;          // 资料标题
  type: ResourceType;
  teacher: string;        // 授课老师
  semester: string;       // 适用学期，如 "2026-秋"
  fileFormat: FileFormat;
  fileSize: string;       // 如 "1.2 MB"
  storageKey: string;     // 相对存储路径，如 "sample-files/demo-open-book-notes.pdf"
  contributor: string;    // 贡献者署名或 "匿名同学"
  highlightTag?: string;  // 可选亮点，如 "97分高分整理"
  description?: string;   // 一句话内容简介
  updatedAt: string;      // YYYY-MM-DD
}

export interface Course {
  id: string;             // URL 友好的唯一标识，如 "gis-spatial-analysis"
  code?: string;          // 可选课程号
  name: string;           // 课程名称
  college: string;        // 所属学院
  examType: ExamType;     // 考核方式
  tips: CourseTip[];      // 过来人避坑提示
  resources: ResourceItem[];
  updatedAt: string;      // YYYY-MM-DD
}

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  'open-book': '开卷考试',
  'closed-book': '闭卷考试',
  paper: '课程论文',
  project: '大作业 / 项目',
  other: '其他考核',
};

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  'cheat-sheet': '开卷速查表',
  notes: '个人复习笔记',
  outline: '复习提纲 / 导图',
  recall: '考后重点回忆',
  'lab-guide': '实验避坑指南',
};

export const FILE_FORMAT_LABELS: Record<FileFormat, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
  md: 'MD',
  zip: 'ZIP',
};
