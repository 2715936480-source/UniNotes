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
}

export const siteConfig: SiteConfig = {
  siteName: 'UniNotes',
  universityName: 'XX 大学',
  tagline: '零门槛、免登录、无套路的高校课程笔记与复习资料共享站',
  heroSubtitle:
    '由在校同学自发整理并开源维护。无需转发集赞、无需注册登录、不限速直接预览与下载，让认真整理的笔记帮助更多人。',
  anonymousLabel: '匿名同学',
  repoUrl: 'https://github.com/your-org/UniNotes',
  submitFormUrl: 'https://docs.qq.com/form/page/example-uninotes-submit',
  errataUrlTemplate:
    'https://github.com/your-org/UniNotes/issues/new?title={title}&body={body}',
  takedownEmail: 'takedown@uninotes.example.edu.cn',
  openSourceNotice:
    '资料由同学自发整理，难免偶有笔误，欢迎对照课本并反馈勘误。',
  disclaimer:
    '本站为非营利、纯静态的开源学习交流索引站点，仅收录学生个人整理笔记、开卷速查表、复习提纲、考后重点回忆及实验避坑指南，不收录任何未经授权的出版教材或涉密教学材料。各份资料版权归原整理者所有；如授课教师或相关版权方认为某项内容不适宜公开展示，请通过下方一键下架通道联系我们，我们将在核实后第一时间移除。',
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
