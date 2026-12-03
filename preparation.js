(() => {
  'use strict';

  // Editorial exercises. The three milestones are practice suggestions, separate from official entry requirements.
  const guides = {
    icpc: {
      goal: '在同一台机器上把三个人的读题、实现与验题串起来。',
      steps: [
        ['拆一道往届题', '各自写下题意、复杂度上限和一个边界样例，讨论后留下团队认可的算法。'],
        ['合写一场模拟', '轮换读题、键盘操作与检查，记下卡题时刻和换题理由。'],
        ['复盘一次错误提交', '找出使程序出错的最小输入，连同修正代码、复杂度说明和通过记录归档。']
      ]
    },
    cumcm: {
      goal: '让别人可以从原始数据出发，复算论文里的主要结论。',
      steps: [
        ['把文字问题改写成模型', '用一张表写明变量、单位、目标和假设，再用少量数据手算一个例子。'],
        ['检验假设的影响', '建立一个简单基线，改变一个关键参数，记录结果在哪些取值下发生变化。'],
        ['交叉检查图表', '请队友从原始数据运行脚本，核对论文中的图、数值和单位能否重现。']
      ]
    },
    nuedc: {
      goal: '完成一条可测量的信号采集、判断和输出链路。',
      steps: [
        ['标出输入与输出', '选一个小型测量任务，写下输入量程、采样方式和期望输出，准备一组已知输入。'],
        ['逐段验证原型', '分别记录采样、计算和显示结果，定位偏差来自哪一段。'],
        ['整理测量记录', '保留原理框图、参考值与实测值对照表，说明一次误差修正及其适用条件。']
      ]
    },
    smartcar: {
      goal: '让小车在同一段路线上的表现可以重复比较。',
      steps: [
        ['记录一段赛道输入', '在低速或仿真状态下记录弯道的传感器读数，标出偏离路线的时刻。'],
        ['对照两次循迹结果', '每次只改一个控制参数，比较偏差、振荡与完成情况。'],
        ['留下调试依据', '保存路线草图、参数表和两次轨迹，让队友用相同初始条件复测。']
      ]
    },
    robomaster: {
      goal: '让队内不同模块能够复现同一段机器人运行状态。',
      steps: [
        ['约定状态消息', '以底盘电量和设备在线状态为例，写清字段、单位、时间戳与更新频率。'],
        ['排练联调流程', '在静止测试台或仿真中回放遥测数据，观察界面怎样显示延迟、离线和恢复。'],
        ['交付一次联调记录', '保留一段日志、消息说明与故障恢复截图，请另一位队员独立回放。']
      ]
    },
    'computer-design': {
      goal: '把一个真实用户需求做成可以完整演示的小作品。',
      steps: [
        ['画出操作路径', '选一个使用场景，画出用户从进入页面到完成目标的最短路径。'],
        ['观察一次实际使用', '实现可点击原型，请同学独立完成任务，记录他停顿和误操作的位置。'],
        ['录制作品演示', '用修改后的版本完成同一任务，保留演示、运行说明与改动前后的对比。']
      ]
    },
    gplt: {
      goal: '先稳住基础题，再用个人补题记录找出团队共性短板。',
      steps: [
        ['检查基础题失分点', '独立完成一道输入输出题，额外设计空值、重复值或格式边界样例。'],
        ['分类记录模拟题', '区分读题失误、实现错误、算法不会和未及尝试，记录耗时。'],
        ['汇总团队训练表', '各自补做一道失分题，汇总最常见的失分原因并选出下一轮训练重点。']
      ]
    },
    lanqiao: {
      goal: '用熟悉的语言独立完成从读题、编码到检查边界的过程。',
      steps: [
        ['写一个小规模解法', '从往届题选一道能手算的题，用熟悉的语言写出直接做法并核对样例。'],
        ['针对瓶颈改写', '根据输入规模判断是否需要优化，比较枚举、递推或其他做法的开销。'],
        ['制作个人错题卡', '记录一个曾经写错的边界、对应反例和重做时用来排查它的办法。']
      ]
    },
    'software-cup': {
      goal: '让一项企业命题从需求转成可演示、可验证的软件。',
      steps: [
        ['定义验收场景', '从题目选一个使用角色，为关键操作写出输入、期望结果和失败情况。'],
        ['打通最短业务链', '实现从界面到数据存储的一条链路，保留一个正常样例与一个异常样例。'],
        ['让他人接手验证', '写明部署步骤与样例数据，交给未参与开发的同学完成验收操作。']
      ]
    },
    'huawei-ict': {
      goal: '能从可观察的网络或系统状态解释一次配置实验。',
      steps: [
        ['画出实验拓扑', '选一个本地实验网络，列出节点、地址和预期连通关系。'],
        ['逐层定位配置差异', '在自己的模拟环境里改变一个地址配置，对照接口状态与连通测试结果。'],
        ['从空白环境复建', '按自己的拓扑和配置记录重新搭建，核对每一条预期连接。']
      ]
    },
    embedded: {
      goal: '把芯片上的程序和外设组成可以连续运行的应用原型。',
      steps: [
        ['跑通一个外设', '在选用的开发板上读取一种传感器，给输出附上单位和采样时间。'],
        ['处理异常状态', '让采样、显示和状态记录按各自节奏运行，检查数据缺失时的表现。'],
        ['编写复现实验单', '列出板卡、接线、固件与串口输出示例，换人上电核对结果。']
      ]
    },
    'baidu-star': {
      goal: '既能说明算法正确性，也能解释它在大输入下的表现。',
      steps: [
        ['先写一份对照解', '选一道往届算法题，实现适合小规模输入的简单做法作为参考。'],
        ['生成小数据对拍', '将优化解与参考解比较，留下一个最容易漏掉的输入。'],
        ['分析性能上限', '用一组有规律变大的数据记录运行时间，对照自己推导的复杂度。']
      ]
    },
    'system-design': {
      goal: '在教学操作系统中观察一个内核机制，并用测试验证改动。',
      steps: [
        ['复现一次调度过程', '在教学内核或模拟器中运行两个小任务，记录状态切换的顺序。'],
        ['改进一个局部机制', '选一个可控的调度或内存管理练习，先列出必须保持的约束，再修改并运行回归用例。'],
        ['整理内核实验报告', '用日志说明改动前后的差异，保留测试命令、预期结果和失败时的排查过程。']
      ]
    },
    'robocup-china': {
      goal: '让机器人在可重复的场景中从起点抵达目标并避开障碍。',
      steps: [
        ['搭建固定测试场景', '在仿真中摆放起点、终点和障碍，保存可复用的场景配置。'],
        ['对比路径选择', '改变一种障碍布局，检查规划器是否能重新给出可行路线。'],
        ['回放并标注轨迹', '用路线长度、到达情况和发生停滞的位置解释不同测试结果。']
      ]
    },
    raicom: {
      goal: '在选定赛道中打通一个从任务指令到结果反馈的闭环。',
      steps: [
        ['提取赛道任务', '从拟参加赛道的说明中选一个小任务，用图写出触发条件与完成条件。'],
        ['拆分任务状态', '为准备、执行、完成和失败设置可见反馈，先在模拟输入下走通各条分支。'],
        ['整理状态演示', '录制正常流程与一次中断后的恢复过程，附上状态图和运行方式。']
      ]
    },
    'datang-cup': {
      goal: '用小规模通信实验解释网络参数与服务质量的关系。',
      steps: [
        ['建立链路基线', '在通信仿真工具里设置发送端和接收端，记录初始速率与时延。'],
        ['改变一个网络参数', '调整带宽或背景流量，在其他条件相同的情况下观测吞吐和丢包。'],
        ['写出指标解释', '绘制参数与测量结果对照图，说明在哪里出现瓶颈，以及判断依据。']
      ]
    },
    craic: {
      goal: '让识别模型的输出可靠地触发一个可观察的机器人任务。',
      steps: [
        ['定义识别场景', '用自采或许可使用的图像确定类别，为不确定输入预留状态。'],
        ['联通感知和决策', '先用录制样本驱动状态切换，再检查光照或遮挡变化时的误判。'],
        ['展示失败与恢复', '保留一例正确识别和一例误识别，解释系统如何提示并从异常状态恢复。']
      ]
    },
    iscc: {
      goal: '能从练习日志中提取线索，并说明证据支持哪一种判断。',
      steps: [
        ['给日志排时间线', '使用自行生成的登录日志，找出重复失败、随后成功或时间异常的记录。'],
        ['减少误报', '结合账号和设备信息区分输错口令与异常访问，为判定规则补一组正常样例。'],
        ['写出防护复查单', '交付脱敏时间线、判断依据与防护建议，再用新样例复核规则。']
      ]
    },
    'digital-media': {
      goal: '让交互和视觉表达共同服务于一个明确的体验主题。',
      steps: [
        ['画一组交互分镜', '选择一个叙事或展示主题，画出观众操作前后的画面变化。'],
        ['制作单场景原型', '用一种输入驱动画面、音效或动画，观察反馈能否让人理解下一步操作。'],
        ['记录体验反馈', '邀请同学试玩，整理误触、卡顿与理解偏差，附修改前后的录屏。']
      ]
    },
    'global-ai': {
      goal: '把一项人工智能任务做成可比较、可复现的实验。',
      steps: [
        ['固定数据与指标', '从拟参加赛题确定预测目标，记录数据划分与适用的评价方法。'],
        ['建立基线并做消融', '先运行简单模型，再单独改变一种特征或建模方法，保留每轮配置。'],
        ['解释模型失误', '按样本类型整理误差，提交给队友一份能够复现实验结果的运行说明。']
      ]
    },
    outsourcing: {
      goal: '让服务需求、交付接口和验收方式彼此对应。',
      steps: [
        ['写一页需求摘要', '选一个业务命题，画出服务对象与流程，列出交付范围和优先级。'],
        ['用样例串联服务', '围绕一个业务操作写接口约定、数据样例与错误返回，再联通前后端。'],
        ['完成一次交付演练', '让队友按说明部署，核对需求与演示功能是否一一对应，记录遗留问题。']
      ]
    },
    'c4-bigdata': {
      goal: '让数据处理、验证与输出文件形成可以重复运行的流程。',
      steps: [
        ['审查数据样本', '检查缺失值、重复记录和标签分布，记录哪些字段在预测时可用。'],
        ['建立验证流程', '按任务选定合理的数据划分，保留基线与一个改动版本的结果。'],
        ['复核结果文件', '从原始输入重新生成输出，核对行数、样本顺序、字段和评估指标。']
      ]
    },
    'c4-ai': {
      goal: '把一个人工智能创意变成用户可以验证的交互场景。',
      steps: [
        ['写出用户任务', '选定目标使用者，用一个具体输入描述希望系统给出的结果。'],
        ['搭起最小演示', '接通模型与界面，为低置信度或无法识别的输入设计清楚的反馈。'],
        ['比较应用效果', '请体验者分别使用原有办法和原型完成同一任务，记录改进与局限。']
      ]
    },
    compiler26: {
      goal: '能沿着编译过程追踪一段小程序，并定位错误出现的阶段。',
      steps: [
        ['跟踪一条表达式', '为包含运算优先级的表达式列出词法单元和预期语法树。'],
        ['验证一个语言结构', '为表达式或条件语句实现一个阶段，比较预期与实际生成的中间表示。'],
        ['建立回归样例集', '保存合法程序、错误输入与对应诊断，记录修改后仍能正确处理哪些情况。']
      ]
    },
    cpu26: {
      goal: '用指令行为与时序波形解释一个处理器模块的实现。',
      steps: [
        ['列出模块接口', '以寄存器堆或运算单元为例，整理输入、输出和复位时的期望行为。'],
        ['编写小型测试平台', '为读写、边界值和相邻时钟周期准备测试向量，观察仿真波形。'],
        ['将波形对应到指令', '挑一条测试指令逐拍标注数据流与控制信号，给出预期值和实测值。']
      ]
    }
  };

  const volatileProgress = new Map();
  let activePanel;
  function readState(key) {
    if (volatileProgress.has(key)) return volatileProgress.get(key);
    try {
      const value = Number(localStorage.getItem(key));
      return Number.isInteger(value) && value >= 0 && value < 8 ? value : 0;
    } catch {
      return 0;
    }
  }
  function saveState(key, mask) {
    try {
      if (mask) localStorage.setItem(key, String(mask));
      else localStorage.removeItem(key);
      volatileProgress.delete(key);
      return true;
    } catch {
      volatileProgress.set(key, mask);
      return false;
    }
  }
  function create(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function mount(container, contest) {
    const guide = guides[contest.id];
    if (!guide || !container) return;
    const key = 'jingtu.preparation.v1.' + contest.registration.year + '.' + contest.id;
    const samePanel = activePanel?.key === key && activePanel.panel.open;
    const panel = create('details', '', 'preparation-guide');
    panel.open = Boolean(samePanel);
    container.querySelector('.preparation-guide')?.remove();
    const summary = create('summary');
    const summaryText = create('span', '', 'prep-guide-title');
    summaryText.append(create('strong', '备赛练习清单'), create('span', guide.goal));
    const progress = create('span', '', 'prep-guide-progress');
    summary.append(summaryText, progress);
    const body = create('div', '', 'prep-guide-body');
    const description = create('p', '以下为备赛练习建议。勾选后在此浏览器保存进度。', 'prep-guide-note');
    body.append(description);
    const tasks = create('ol', '', 'prep-guide-steps');
    const phaseNames = ['起步', '练习', '自验'];
    const checks = guide.steps.map(([title, detail], index) => {
      const item = create('li');
      const label = create('label');
      const checkbox = create('input');
      checkbox.type = 'checkbox';
      const text = create('span', '', 'prep-step-text');
      const titleLine = create('span', '', 'prep-step-title');
      titleLine.append(create('small', phaseNames[index]), create('strong', title));
      text.append(titleLine, create('span', detail, 'prep-step-instruction'));
      label.append(checkbox, text); item.append(label); tasks.append(item);
      checkbox.addEventListener('change', () => {
        let mask = readState(key);
        mask = checkbox.checked ? (mask | (1 << index)) : (mask & ~(1 << index));
        const persisted = saveState(key, mask);
        if (!persisted) description.textContent = '以下为备赛练习建议。浏览器存储不可用，进度仅保留在当前页面。';
        update(mask);
      });
      return checkbox;
    });
    function update(mask) {
      let done = 0;
      checks.forEach((input, index) => {
        input.checked = Boolean(mask & (1 << index));
        if (input.checked) done++;
      });
      progress.textContent = done + ' / ' + guide.steps.length;
      progress.setAttribute('aria-label', '已完成 ' + done + ' 项，共 ' + guide.steps.length + ' 项');
      panel.classList.toggle('prep-complete', done === guide.steps.length);
    }
    if (volatileProgress.has(key)) description.textContent = '以下为备赛练习建议。浏览器存储不可用，进度仅保留在当前页面。';
    update(readState(key));
    activePanel = {key, panel, update};
    body.append(tasks); panel.append(summary, body);
    const info = container.querySelector('.info-grid');
    if (info) info.after(panel);
    else container.append(panel);
  }
  window.addEventListener('storage', event => {
    if (activePanel?.panel.isConnected && (event.key === activePanel.key || event.key === null)) {
      activePanel.update(readState(activePanel.key));
    }
  });
  window.JingtuPreparation = {mount};
})();
