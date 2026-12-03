(() => {
  'use strict';

  // Entries below link to the publishing school or team. A year labels the
  // publication or season; general service portals carry no implied deadline.
  const campus = {
    college: ['科创赛事与组队平台', '上海交大计算机学院', 'https://scscontest.sjtu.edu.cn/'],
    notices: ['校内选拔与训练营通知', '上海交大学生创新中心', 'https://www.si.sjtu.edu.cn/content/news-list?menuIds=3%2C26%2C28&params=16&singlePage=1'],
    modelling: ['数学建模培训营报名及组队指南', '上海交大数学建模培训营', 'https://anl.sjtu.edu.cn/mcm/readme/'],
    robots: ['交龙战队招新与校内赛', '上海交大交龙战队 · 2027 赛季', 'https://jiaoloong.sjtu.edu.cn/zh-cn/recruitment/'],
    practice: ['ACM 班在线评测平台', '上海交大 ACM 班 · 编程练习', 'https://acm.sjtu.edu.cn/OnlineJudge/']
  };

  const reading = {
    icpc: [
      ['陈碧辉谈专题训练与队内分工', '西安建筑科技大学 · 2024', 'https://xkxy.xauat.edu.cn/info/1049/11317.htm'],
      ['殷吴辉谈区域赛协作与游戏开发', '杭州师范大学 · 2025', 'https://hise.hznu.edu.cn/c/2025-09-19/3109727.shtml']
    ],
    cumcm: [
      ['建模、编程、写作如何配合？三位队员的国赛回顾', '上海交大巴黎卓越工程师学院 · 2026 国赛', 'https://speit.sjtu.edu.cn/about/news/38558']
    ],
    lanqiao: [
      ['钟焯佳谈备赛节奏与薄弱题型', '济南大学 · 2026', 'https://math.ujn.edu.cn/info/1124/17717.htm'],
      ['陈佳彬的 Python 组备赛笔记', '西安建筑科技大学 · 2024', 'https://xkxy.xauat.edu.cn/info/1049/11297.htm']
    ],
    'computer-design': [
      ['软件应用与开发组队员回顾作品迭代', '闽江学院 · 2024', 'https://jsj.mju.edu.cn/2024/0726/c6137a178798/page.htm']
    ],
    smartcar: [
      ['郭祖轩回顾智慧医疗赛道的调试与迭代', '山东大学 · 2026', 'https://www.sdrj.sdu.edu.cn/info/1003/45608.htm'],
      ['张冠杰记录室外赛前的排故与场地准备', '山东大学 · 2024', 'https://www.sdrj.sdu.edu.cn/info/1003/39527.htm']
    ]
  };

  const policy = ['推免工作办法', '上海交大计算机学院 · 2027 届', 'https://www.cs.sjtu.edu.cn/news/1856.html'];
  const schedule = ['竞赛奖项及加分表（PDF）', '计算机学院 · 办法附件 1', 'https://www.cs.sjtu.edu.cn/upload/ueditor/file/20260901/03218828/附件1-计算机学院（网络空间安全学院、密码学院）关于高水平科技竞赛获奖本科生推免加分的规定.pdf'];
  // Match the exact competitions in the attachment, never a similar contest title.
  const policyMatches = {
    icpc: '附件 1 列明，全球竞赛金牌或银牌对应 4 分，亚洲赛区金牌对应 3 分。',
    nuedc: '附件 1 收录全国大学生电子设计竞赛（含专题邀请赛）。全国一等奖及以上对应 2 分，全国二等奖对应 1.5 分。请按获奖证书上的赛项和级别核对。',
    smartcar: '附件 1 列明，全国一等奖及以上对应 1.5 分，全国二等奖对应 1 分。',
    cumcm: '附件 1 列明，全国一等奖及以上对应 1 分，全国二等奖对应 0.5 分。',
    'robocup-china': '附件 1 列明，该赛事中国赛的全国一等奖及以上对应 1 分，全国二等奖对应 0.5 分。',
    outsourcing: '附件 1 列明，全国一等奖及以上对应 1 分，全国二等奖对应 0.5 分。'
  };
  const jobs = ['招聘与岗位检索', '上海交大学生就业服务和职业发展中心', 'https://www.job.sjtu.edu.cn/career/zpxx/zpxx?lmbh=40'];
  const careerExamples = {
    '算法编程': '算法工程、软件开发。可选一道有代表性的题，说明如何选数据结构，并用测试展示优化前后的时间和内存开销。',
    '数据智能': '数据分析、机器学习。可整理一份实验报告，列出数据来源、基线方法、评价指标，以及在哪些样本上出现了误差。',
    '硬件系统': '嵌入式开发、硬件测试。可用一页图说明系统组成、自己负责的模块，以及一次故障从复现到验证修复的过程。',
    '工程开发': '软件开发、系统测试。可准备作品演示，讲清个人负责的功能、接口约定，以及如何用测试确认交付结果。',
    '网络安全': '安全运营、安全合规。可整理一份脱敏的防护评估报告，展示风险分级、修复建议和复查结果。'
  };

  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  function addLink(parent, [label, attribution, href]) {
    const link = element('a', label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    if (attribution) link.append(element('small', attribution));
    parent.append(link);
  }

  function resourceGroup(grid, heading, description) {
    const group = element('section');
    group.append(element('h4', heading));
    if (description) group.append(element('p', description));
    grid.append(group);
    return group;
  }

  function mount(detail, contest) {
    if (!detail || !contest) return;
    const panel = element('details', '', 'contest-resources');
    const summary = element('summary', '备赛资源与发展参考');
    panel.append(summary);
    const grid = element('div', '', 'contest-resources-grid');
    panel.append(grid);

    const campusGroup = resourceGroup(grid, '交大校内渠道');
    const specialist = contest.id === 'cumcm' ? campus.modelling : contest.id === 'robomaster' ? campus.robots :
      contest.category === '算法编程' ? campus.practice : campus.notices;
    addLink(campusGroup, specialist);
    addLink(campusGroup, campus.college);

    const stories = resourceGroup(grid, '参赛经验');
    for (const entry of reading[contest.id] || []) addLink(stories, entry);
    const keywords = contest.name.replace(/[“”]/g, '').replace(/\s*[·（(]\s*/g, ' ').replace(/[）)]/g, '');
    const q = encodeURIComponent(keywords + ' 参赛经验');
    const searches = element('div', '', 'experience-search');
    searches.append(element('span', '按赛名搜索'));
    addLink(searches, ['知乎', '', 'https://www.zhihu.com/search?type=content&q=' + q]);
    addLink(searches, ['小红书', '', 'https://www.xiaohongshu.com/search_result?keyword=' + q]);
    stories.append(searches);

    const policyGroup = resourceGroup(grid, '推免政策', policyMatches[contest.id] ||
      '核对官方附件中的赛事全称、赛道和奖项等级，再向所在学院确认认定方式。');
    policyGroup.append(element('p', '适用范围为交大计算机学院（网络空间安全学院、密码学院）2023 级本科生。多项加分取最高值。', 'resource-scope'));
    addLink(policyGroup, policy);
    addLink(policyGroup, schedule);

    const career = resourceGroup(grid, '求职方向参考', careerExamples[contest.category]);
    addLink(career, jobs);

    const evidence = detail.querySelector('.evidence-section');
    detail.insertBefore(panel, evidence);
  }

  window.JingtuResources = {mount};
})();
