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
  universityName: 'XX 大学',
  tagline: '零门槛、免登录、无套路的高校课程笔记与复习资料共享站',
  heroSubtitle:
    '由在校同学自发整理并开源维护。无需转发集赞、无需注册登录、不限速直接预览与下载，让认真整理的笔记帮助更多人。',
  anonymousLabel: '匿名同学',
  repoUrl: 'https://github.com/2715936480-source/UniNotes',
  // 默认指向仓库投稿 Issue Form；也可一键替换为腾讯文档/飞书表单等外部投稿链接
  submitFormUrl: 'https://github.com/2715936480-source/UniNotes/issues/new?template=resource-submission.yml',
  // 默认指向仓库勘误 Issue Form（支持自动填充 title / course_name / resource_title / details）
  errataUrlTemplate:
    'https://github.com/2715936480-source/UniNotes/issues/new?template=errata-report.yml&title={title}&course_name={course}&resource_title={resource}&details={body}',
  takedownEmail: 'takedown@uninotes.example.edu.cn',
  openSourceNotice:
    '资料由同学自发整理，难免偶有笔误，欢迎对照课本并反馈勘误。',
  disclaimer:
    '本站为非营利、纯静态的开源学习交流索引站点，仅收录同学原创整理的复习笔记、开卷速查表、实验避坑指南、脱敏后的考点结构回忆提纲（不含原题逐字稿）以及更换场景与数据的原创变式练手卷。明确拒收未经授权的教师原版 PPT / 导出的课件 PDF、老师在课程群发放的原版练习卷/期末原卷及盗版电子教材扫描件。各份资料版权归原整理者所有；如授课教师或相关版权方认为某项内容不适宜公开展示，请通过下方一键下架通道联系我们，我们将在核实后第一时间移除。',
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
