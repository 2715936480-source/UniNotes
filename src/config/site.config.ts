export interface SiteConfig {
  siteName: string;
  universityName: string;
  tagline: string;
  heroSubtitle: string;
  anonymousLabel: string;
  repoUrl: string;
  submitFormUrl: string;
  errataUrlTemplate: string;
  takedownEmail: string;
  openSourceNotice: string;
  disclaimer: string;
  acceptedContentRules: string[];
  rejectedContentRules: string[];
  safeRewriteTips: string[];
}

export const siteConfig: SiteConfig = {
  siteName: 'UniNotes',
  universityName: '北京林业大学',
  tagline: '北林同学互助整理的零门槛复习资料与备考经验共享站',
  heroSubtitle:
    '由北京林业大学同学自发整理与维护。纯免费、免登录、无关注转发套路，沉淀可复用的复习笔记、开卷速查表与备考经验。',
  anonymousLabel: '匿名同学',
  repoUrl: 'https://github.com/2715936480-source/UniNotes',
  // 外部投稿表单 URL（飞书/腾讯文档收集表），留空时前端自动回退为邮箱投稿 / GitHub Issue 入口
  submitFormUrl:
    'https://docs.qq.com/smartsheet/form/NkaxfqdjFIcN%2Ft00i2h%2FvOHtwq',
  // 默认指向仓库勘误 Issue Form（支持自动填充 title / course_name / resource_title / details）
  errataUrlTemplate:
    'https://github.com/2715936480-source/UniNotes/issues/new?template=errata-report.yml&title={title}&course_name={course}&resource_title={resource}&details={body}',
  takedownEmail: 'uninotes_help@126.com',
  openSourceNotice:
    '资料由北林同学自发整理，难免偶有笔误，欢迎对照课本并反馈勘误。',
  disclaimer:
    '本站为面向北京林业大学同学的非营利、纯静态学习交流索引站点，仅收录同学原创整理的复习笔记、开卷速查表、实验避坑指南、脱敏后的考点结构回忆提纲（不含原题逐字稿）以及原创变式练习。明确不收录老师原版 PPT / 导出的课件 PDF、期末原卷及课程群发放的练习卷原件，也不收录盗版电子教材扫描件。各份资料版权归原整理者所有；如授课教师或相关版权方认为某项内容不适宜公开展示，请通过联系邮箱 uninotes_help@126.com 告知我们，核实后将在第一时间移除。',
  acceptedContentRules: [
    '同学原创整理的复习笔记、重难点总结与公式推导卡片',
    '开卷速查表、章节索引与知识框架对照表',
    '实验 / 大作业环境搭建与常见报错避坑指南',
    '脱敏后的考点结构回忆提纲（仅梳理考查模块与解题思路，不含原题逐字稿）',
    '更换场景与数据的原创变式练手卷',
  ],
  rejectedContentRules: [
    '未经授权的教师原版 PPT 或由课件直接导出的 PDF',
    '老师在课程群发放的原版练习卷、期末原卷与配套评分标准原件',
    '盗版电子教材扫描件及受版权限制且禁止外传的内部材料',
    '包含手机号、真实邮箱、学号成绩单或实名聊天记录等个人隐私信息的文件',
    '夹带商业引流二维码、付费课程广告或恶意无关外链的文件',
  ],
  safeRewriteTips: [
    '遇到想分享的课件重点时，请结合教材用自己的语言重新绘制知识框架或整理对照表，而非直接上传原版 PPT。',
    '回顾考核体验时，请仅总结“考查模块、题型分布与易错概念”，切勿粘贴原题逐字稿或原图。',
    '想整理练习题时，请更换题目背景、参数与数据编写原创变式练手卷，并注明参考思路来源。',
    '上传 PDF 前建议自行删去封面姓名、学号与联系方式；入库前站长工具链也会再次执行隐私排查与元数据清空。',
  ],
};

export function buildErrataUrl(courseName: string, resourceTitle?: string): string {
  const titleText = resourceTitle
    ? `[勘误反馈] ${courseName} - ${resourceTitle}`
    : `[勘误反馈] ${courseName}`;
  const bodyLines = [
    `课程名称：${courseName}`,
    resourceTitle ? `资料标题：${resourceTitle}` : '',
    '发现位置（页码/章节）：',
    '问题描述与建议修正：',
  ].filter(Boolean);

  return siteConfig.errataUrlTemplate
    .replace('{title}', encodeURIComponent(titleText))
    .replace('{course}', encodeURIComponent(courseName))
    .replace('{resource}', encodeURIComponent(resourceTitle ?? ''))
    .replace('{body}', encodeURIComponent(bodyLines.join('\n')));
}

export function buildTakedownMailto(courseName?: string): string {
  const subject = courseName
    ? `[UniNotes 下架申请] ${courseName}`
    : '[UniNotes 下架申请] 资料下架 / 版权沟通';
  const body = [
    '您好，我是授课教师 / 版权方代表，现申请下架以下内容：',
    courseName ? `涉及课程：${courseName}` : '涉及课程：',
    '资料标题或页面链接：',
    '下架原因说明：',
    '联系人及联系方式：',
  ].join('\n');

  return `mailto:${siteConfig.takedownEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildSubmitMailto(): string {
  const subject = '[UniNotes 投稿] 课程名称 - 资料标题';
  const body = [
    '课程名称：',
    '所属学院：',
    '授课老师：',
    '适用学期：',
    '考核方式（开卷/闭卷/论文/大作业/其他）：',
    '资料类型（速查表/复习笔记/提纲/考点结构回忆/实验避坑）：',
    '贡献者署名（可填“匿名同学”）：',
    '给后来人的避坑提示（选填）：',
    '资料说明（请直接作为邮件附件发送，或附上有效下载链接）：',
  ].join('\n');

  return `mailto:${siteConfig.takedownEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function getGithubSubmitIssueUrl(): string {
  const cleanRepo = siteConfig.repoUrl.replace(/\/+$/, '');
  return `${cleanRepo}/issues/new?template=resource-submission.yml`;
}

export function resolveSubmitTarget(): {
  href: string;
  label: string;
  shortLabel: string;
  isExternal: boolean;
} {
  const formUrl = siteConfig.submitFormUrl.trim();
  if (formUrl) {
    return {
      href: formUrl,
      label: '前往投稿表单',
      shortLabel: '投稿分享',
      isExternal: true,
    };
  }
  return {
    href: buildSubmitMailto(),
    label: '邮箱投稿',
    shortLabel: '邮箱投稿',
    isExternal: false,
  };
}
