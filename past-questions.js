window.JINGTU_QUESTIONS = [
  {
    "contestId": "icpc",
    "edition": "2026 年 ICPC 亚洲区域赛沈阳站 · L 题",
    "title": "挑剔的编辑器（Picky Editor I）",
    "prompt": [
      "编辑器从空串开始，按次序处理小写字母和减号。字母只有在追加后不会产生长度至少为 2 的连续回文时才会保留。减号删除当前末尾的字母，空串遇到减号时跳过。输出最终字符串，空串用一个减号表示。所有测试的操作总数不超过 100 万。"
    ],
    "answer": [
      "每个偶数长度回文的中心都是两个相等字母，每个长度至少为 3 的奇数长度回文中心都是形如 aba 的三字符片段。因此只需要防止长度 2 和 3 的回文出现。",
      "用栈存储已接受的字母。读取字母时，只要它等于当前末位或倒数第二位，就拒绝这次输入，其余情况入栈。减号只弹出已有字符。如输入 abab-，前两个字母保留，后两个分别碰到 aba 和 bb 被拒，随后弹出 b，输出 a。用时和存储空间均为 O(n)。"
    ],
    "answerType": "官方题解",
    "sourceTitle": "东北大学出题组 · 沈阳站英文原题",
    "sourceUrl": "https://contest.ucup.ac/download.php?type=attachments&id=4926&r=0#page=23",
    "answerTitle": "东北大学出题组 · 沈阳站中文题解（L 题）",
    "answerUrl": "https://contest.ucup.ac/download.php?type=attachments&id=4926&r=2"
  },
  {
    "contestId": "icpc",
    "edition": "2026 年 ICPC 亚洲区域赛沈阳站 · D 题",
    "title": "前缀最大与最小（Prefix Extrema）",
    "prompt": [
      "1 至 n 的一个排列中，某项若大于之前所有项，便产生一次前缀最大值，前缀最小值同理，首项同时计入两者。给定 n、a、b、k，在恰有 a 次前缀最大和 b 次前缀最小的排列中，求字典序最大者的第 k 项。无解输出 −1，n 最大为 10 亿。"
    ],
    "answer": [
      "n=1 时答案为 1。n>1 时，首项占两次记录，第二项一定刷新一次，此后每项最多刷新一次，所以有解条件为 3 ≤ a+b ≤ n+1。",
      "若 b≥2，先从 n−a+1 连续升至 n，再把接下来的 b−2 个较大剩余数按降序放入，然后放 1，最后按降序填完其余数。若 b=1，首项必须是 1，接着把最大的 a−1 个数升序放入，剩下部分降序。用 k 定位所在段即可，每组只需常数时间。比如 n=4、a=b=2 时最优排列为 [3,4,1,2]。"
    ],
    "answerType": "官方题解",
    "sourceTitle": "东北大学出题组 · 沈阳站英文原题",
    "sourceUrl": "https://contest.ucup.ac/download.php?type=attachments&id=4926&r=0#page=7",
    "answerTitle": "东北大学出题组 · 沈阳站中文题解（D 题）",
    "answerUrl": "https://contest.ucup.ac/download.php?type=attachments&id=4926&r=2"
  },
  {
    "contestId": "cumcm",
    "edition": "2026 年全国大学生数学建模竞赛 · 本科组 A 题",
    "title": "药材的烘干问题",
    "prompt": [
      "一段药材可近似为长 25 cm、半径 2 cm 的圆柱。开始时温度为 28 ℃，干基水分浓度为 2.55 kg/kg。利用题目给出的外部环境和材料参数，计算不同半径处随时间变化的温度及含水量。",
      "四问依次考察前 1800 秒升温、前 3 小时变物性升温、所有位置水分均低于 0.15 kg/kg 所需的时长，以及考虑药材收缩后的烘干时间。原题附有各问对应的数据和结果表格式。"
    ],
    "answer": [
      "展示论文 A20 利用圆柱的对称性沿半径离散药材，使用有限体积法计算相邻环带的热量和水分交换。中心用对称边界，外表面采用随时间变化的空气温度和对流条件。",
      "这篇论文在第 1 问算得 1800 秒时中心约 33.58 ℃、表面约 36.79 ℃。继续耦合温度和水分方程，逐时检查最湿位置，得到第 3 问约 57.47 小时、第 4 问约 51.09 小时。这组数值来自该论文的模型与参数。"
    ],
    "answerType": "公开题解",
    "sourceTitle": "全国大学生数学建模竞赛组委会 · 2026 赛题及附件",
    "sourceUrl": "https://www.mcm.edu.cn/html_cn/node/27b6e148f8113f09b0269f64a02629fb.html",
    "answerTitle": "中国大学生在线 · 2026 年 A20 参赛论文展示",
    "answerUrl": "https://dxs.moe.gov.cn/zx/a/hd_sxjm_sxjmlw_2026qgdxssxjmjslwzs_2026atlw/261108/2060080.shtml"
  },
  {
    "contestId": "cumcm",
    "edition": "2026 年全国大学生数学建模竞赛 · 本科组 C 题第 1 问",
    "title": "微网与外部电网电力调控策略",
    "prompt": [
      "已知一天中各时段的电价、小区负载和光伏发电预测。在当天零点制定购电和储能充放电计划，供电要满足负载，次日零点的电量要回到起点。求日购电费最低的方案。",
      "原题按 10 分钟分段；电池可用电量为 1200～10800 kWh，最大充放电功率 5000 kW，充、放电效率各为 90%。用附件 1 的数据填出购电量、充放电量和总费用。"
    ],
    "answer": [
      "公开展示论文 C119 把一天分为 144 个时段。每段分别设购电量、充电量和放电量，最小化各段购电量乘当时电价的总和。充入电量乘 0.9 才计入电池；向负载放出 1 kWh，电池要扣去 1/0.9 kWh。逐段限制电池余量、充放电功率和供需平衡，并令首尾余量相同。",
      "该论文算得全天购电费用为 35126.95 元，相比其无储能方案下降 26.9%；原先剩余的 6248 kWh 光伏电量得到全部利用。可用这三项结果复核自己的模型。"
    ],
    "answerType": "公开题解",
    "sourceTitle": "全国大学生数学建模竞赛组委会 · 2026 赛题及数据附件",
    "sourceUrl": "https://www.mcm.edu.cn/html_cn/node/27b6e148f8113f09b0269f64a02629fb.html",
    "answerTitle": "中国大学生在线 · 2026 年 C119 参赛论文展示",
    "answerUrl": "https://dxs.moe.gov.cn/zx/a/hd_sxjm_sxjmlw_2026qgdxssxjmjslwzs_2026ctlw/261108/2060087.shtml"
  },
  {
    "contestId": "nuedc",
    "edition": "2026 年 TI 杯模拟电子系统设计专题赛全国决赛 · C 题",
    "title": "矢量电压表",
    "prompt": [
      "待测正弦信号 A 和参考信号 B 同频，频率在 535～1605 kHz 之间。B 的峰峰值固定为 1 V。制作相差 90° 的两路参考，其中移相支路的相位误差不超过 3°、峰峰值误差不超过 20 mV。",
      "用这两路参考测量 A 的峰峰值及其相对 B 的相位。A 的峰峰值范围为 0.1～2 V，允许误差为 2%；相位范围为 0°～180°，允许误差为 5°。"
    ],
    "answer": [
      "参赛队将待测信号分别与直通、移相的两路参考相乘，再通过低通滤波提取两路直流读数。去除零点偏置、校准两个通道的增益后，两路读数分别对应同相分量 I 和正交分量 Q，可用 √(I²+Q²) 求幅值，用 atan2(Q,I) 区分相位所在象限。",
      "队伍使用积分器移相，并按输入频率分段校准增益。作者记录，部分测试点的相位误差达到十几至二十度，超出题设的 5°，复现时尤其应检查频带两端的正交性。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "LoveApple14434 · 2026 全国决赛 C 题要求及现场工程记录",
    "sourceUrl": "https://github.com/LoveApple14434/NUEDC-TI-Cup#题目描述",
    "answerTitle": "LoveApple14434 · 武汉决赛 C 题参赛复盘",
    "answerUrl": "https://loveapple.space/blog/ti-cup-nuedc/"
  },
  {
    "contestId": "nuedc",
    "edition": "2026 年 TI 杯模拟电子系统设计专题赛初赛 · G 题第 1 项",
    "title": "周期信号测量分析装置",
    "prompt": [
      "输入周期信号的峰峰值为 100～250 mV，各频率分量在 10～200 kHz 内。装置要能切换显示 1 个或 3 个完整周期，显示峰峰值、有效值、基频和频谱各分量的幅值。",
      "题目为每项显示规定了 2 秒上限。两种电压读数和各频谱分量幅值的绝对误差均不得超过 5 mV，基频误差不得超过 1 kHz。"
    ],
    "answer": [
      "这支参赛队先对输入做模拟低通滤波和量程放大，再以 20 MS/s 采样，由 FPGA 滤波并十倍抽取，得到 2 MS/s 的数据。对每帧 4096 点做频谱分析，相邻频点间隔约 488.28 Hz。",
      "单片机利用多个谱峰的整数倍关系判断基频，校准各频率与幅值的增益，再根据各分量估计有效值并重构波形。作者报告，接入 100.0000 kHz 时装置读到 100.0076 kHz，整机约 430 ms 显示稳定结果。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "全国大学生电子设计竞赛培训网 · 2026 年 G 题原件",
    "sourceUrl": "https://res.nuedc-training.com.cn/topic/2026/topic_139.html",
    "answerTitle": "君军均俊钧 · G 题参赛队设计与测试记录",
    "answerUrl": "https://junshi0227.github.io/posts/2026-edc-periodic-signal-analyzer/"
  },
  {
    "contestId": "smartcar",
    "edition": "2027 年第二十二届全国大学生智能汽车竞赛 · 新赛季已公布任务",
    "title": "穿针引线：随机电磁门导航",
    "prompt": [
      "缩微车模采用阿克曼转向底盘，地面投影须在 15 cm × 15 cm 的范围内。从发车区出发，按随机顺序穿过已激活的电磁门。每误入一次未工作的门加罚 30 秒。",
      "场上可能出现所有门暂时熄灭 0.5～2.5 秒、尚未穿过时目标切换，或穿过后同一扇门继续工作等情况。"
    ],
    "answer": [
      "让控制程序分别处理“寻找信号、对正门、确认穿越”三个阶段。所有信标暂时熄灭时先降速，等待信号重新稳定；目标在穿越前切换时重估方向，避免车辆继续驶入已经停用的门。",
      "车模穿过后单独记录这次过门事件，再读取信标。若同一门仍在工作，将其作为下一次独立目标。可在训练场分别重放三种切换情况，记录用时和误入次数。"
    ],
    "answerType": "参考作答",
    "sourceTitle": "卓晴 · 第二十二届智能汽车竞赛穿针引线比赛任务细则",
    "sourceUrl": "https://zhuoqing.blog.csdn.net/article/details/171078834",
    "answerTitle": "本站参考作答",
    "answerUrl": ""
  },
  {
    "contestId": "smartcar",
    "edition": "2027 年第二十二届全国大学生智能汽车竞赛 · 新赛季已公布任务",
    "title": "楚河寻宝：记录信标，穿过棋子迷宫",
    "prompt": [
      "小车在摆有立体棋子的中国象棋棋盘上依次完成三段任务。先搜索并压过所有信标，记住编号与位置；再按点亮顺序通过信标，这一阶段压过熄灭的信标会被罚时；最后将“将”或“帅”中的一枚推出棋盘。棋子布局在发车前会随机调整。"
    ],
    "answer": [
      "第一阶段边探路边存储“编号—位置”对应关系，记录每条可以通过的通道。遇到摆得太近的棋子，将通道标记为禁止通行。第二阶段每收到新的点亮信标就重算路线，同时将所有熄灭的灯盘暂列为障碍，避免每次误压的 30 秒罚时。",
      "最后恢复经过未亮灯盘的通行权限，比较到两枚目标棋子的可行路线，选择容易对正且出口有空间的一枚推出。可用随机更换棋子和起点的测试检查规划能否适应新布局。"
    ],
    "answerType": "参考作答",
    "sourceTitle": "卓晴 · 第二十二届智能汽车竞赛楚河寻宝比赛任务细则",
    "sourceUrl": "https://zhuoqing.blog.csdn.net/article/details/171079380",
    "answerTitle": "本站参考作答",
    "answerUrl": ""
  },
  {
    "contestId": "smartcar",
    "edition": "2026 年第二十一届全国大学生智能汽车竞赛 · 飞檐走壁组",
    "title": "在立体电磁赛道上自主跑完两圈",
    "prompt": [
      "参赛队制作轻量化缩微模型车，让它追踪 20 kHz 交变电流产生的引导信号，经过立体赛道元素并自主完成两圈。赛道的引导线位置按本届赛道制作说明确定。"
    ],
    "answer": [
      "致远探界队让两块控制器分工。一块读取多路电感并估计车身相对引导线的偏移，另一块控制维持吸附所需的无刷电机。车上的惯性传感器同时记录姿态，用来判断立体赛道的过渡。",
      "循迹由电流、速度和位置三个反馈环配合完成。进入不同赛道元素时，控制程序切换相应状态。团队公开了硬件、代码和实车视频，可以对照观察模型车怎样在平面和立面之间过渡。"
    ],
    "answerType": "获奖方案",
    "sourceTitle": "第二十一届智能汽车竞赛 · 竞速比赛规则（飞檐走壁组）",
    "sourceUrl": "https://www.gzcc.edu.cn/sjjxzx/upload/files/2026/4/18a7e2e142a4d2e4.pdf#page=6",
    "answerTitle": "致远探界队 · 飞檐走壁全国一等奖整车开源工程",
    "answerUrl": "https://oshwhub.com/ifdefine/project_aximioux"
  },
  {
    "contestId": "robomaster",
    "edition": "RoboMaster 2027 机甲大师超级对抗赛 · 新赛季已公布任务",
    "title": "重装机器人：完成三级能量单元装配",
    "prompt": [
      "2027 赛季由重装机器人携带能量单元并装入科技核心。目标是完成三级装配。规则既限制可选难度的开放时间，也要求队伍先完成上一级装配。"
    ],
    "answer": [
      "开局先完成一级。比赛开始 1 分钟后才可选二级，2 分钟后才可选三级。例如比赛已进行 2 分 10 秒，队伍仅完成过一级，则仍需先完成二级。",
      "三级任务须完成全部六步。操作手选择难度并等待核心到位。机器人将单元沿 x 负向插入 100 mm，按灯效提示沿 z 正向上移 100 mm，再绕 P 轴向上转 90°、绕 Q 轴转至指定位置。选手端显示提示后，操作手确认，系统检查装入深度与姿态。"
    ],
    "answerType": "官方任务说明",
    "sourceTitle": "RoboMaster 组委会 · RMUC 2027 比赛规则 V1.0.0，第 5.4.3 节",
    "sourceUrl": "https://bbs.robomaster.com/wiki/20204847/1969149?source=7",
    "answerTitle": "RoboMaster 组委会 · 装配流程与判定",
    "answerUrl": "https://bbs.robomaster.com/wiki/20204847/1969149?source=7"
  },
  {
    "contestId": "robomaster",
    "edition": "RoboMaster 2026 机甲大师超级对抗赛 · 工程机器人",
    "title": "二级装配：把能量单元送入科技核心",
    "prompt": [
      "在二级难度下，工程机器人须在装配区按提示把能量单元装入科技核心。规则要求先沿核心坐标系 x 负向插入 100 mm，再沿 z 正向移动 100 mm，最后由操作手确认。"
    ],
    "answer": [
      "按本届规则的步骤 1、2、3、6 执行。先占领装配区增益点并在选手端选择二级难度，等核心到位、出现可装配灯效后再对准插入。确认插入到底的灯效亮起，才开始第二段平移。",
      "上移到位后观察灯效，让操作手确认。系统检测到装入位置和姿态符合要求后回收能量单元并发放收益。"
    ],
    "answerType": "官方任务说明",
    "sourceTitle": "RoboMaster 组委会 · RMUC 2026 比赛规则手册 V2.2.0，第 87～89 页",
    "sourceUrl": "https://bbs.robomaster.com/wiki/20204847/809871?source=7",
    "answerTitle": "RoboMaster 组委会 · 装配流程与判定",
    "answerUrl": "https://bbs.robomaster.com/wiki/20204847/809871?source=7"
  },
  {
    "contestId": "computer-design",
    "edition": "2027 年第二十届中国大学生计算机设计大赛 · 新赛季已公布主题",
    "title": "中国农耕时间指南：二十四节气",
    "prompt": [
      "组委会在 2026 年 11 月公布，第二十届信息可视化设计类围绕二十四节气创作。公布的切入点包括农耕文明成就、古代历法与农耕人物、相关农书著作，以及节庆民俗与文化传播。"
    ],
    "answer": [
      "可以围绕“同一节气，不同地区忙什么农活”创作。先选两处有文献记录的地区，整理节气、作物、农事、记载年代和出处；仅有现代资料的做法单独标明。",
      "把二十四节气放在一条全年时间轴上，以地区分行标出农事。点击节气即可比较两地具体活动和原文出处。没有相应记载时保留空位，避免把一地习俗当成全国通行做法。"
    ],
    "answerType": "参考作答",
    "sourceTitle": "中国大学生计算机设计大赛组委会 · 2027 年竞赛主题发布",
    "sourceUrl": "https://jsjds.blcu.edu.cn/info/1041/2954.htm",
    "answerTitle": "本站参考作答",
    "answerUrl": ""
  },
  {
    "contestId": "computer-design",
    "edition": "2026 年第十九届中国大学生计算机设计大赛 · 信息可视化设计",
    "title": "用信息可视化呈现中国古代建筑成就",
    "prompt": [
      "本届信息可视化设计类使用统一创作主题，要求围绕 1911 年以前的中国建筑。可选对象包括民居、官府、皇宫和桥梁，官方赛题范围排除了庙宇和宝塔。作品可围绕建筑技术、科学家、著作或文化传承展开。"
    ],
    "answer": [
      "鲍佩雯、徐嘉豪等人选择苏州留园，制作了《建筑环境科学可视交互沙盘——以苏州留园为例》，获得第十九届国赛信息可视化设计类二等奖。其作品从一个具体问题切入：建筑、山水和花木怎样共同影响园内的小气候？",
      "团队用可动手搭建的沙盘呈现园林空间，让观众在摆放和观察中探索微气候。作品展示页附有效果图，可据此观察他们怎样连接真实建筑、抽象环境原理与参观者的交互。"
    ],
    "answerType": "获奖方案",
    "sourceTitle": "中国大学生计算机设计大赛组委会 · 2026 参赛要求及命题",
    "sourceUrl": "https://jsjds.blcu.edu.cn/info/1042/2294.htm",
    "answerTitle": "杭州师范大学 · 全国二等奖作品及效果图",
    "answerUrl": "https://hise.hznu.edu.cn/c/2026-08-25/3216177.shtml"
  },
  {
    "contestId": "gplt",
    "edition": "2026 年第十一届团体程序设计天梯赛 · L1-114",
    "title": "要刷多少题",
    "prompt": [
      "每年有 15 道天梯赛题，各年之间没有重复。读入一个 1 至 10 的整数 n，输出做完这 n 年的真题需要完成的题数。"
    ],
    "answer": [
      "每增加一年，题数恰好增加 15。计算 15 × n 即可。例如输入 7，应输出 105。"
    ],
    "answerType": "公开题解",
    "sourceTitle": "拼题 A 官方题库 · L1-114",
    "sourceUrl": "https://pintia.cn/problem-sets/994805046380707840/exam/problems/type/7?problemSetProblemId=2045820921833533441",
    "answerTitle": "ACM-Lycoris · 2026 全国总决赛逐题讲解",
    "answerUrl": "https://acm-lycoris.cn/posts/gplt%E5%9B%A2%E4%BD%93%E7%A8%8B%E5%BA%8F%E8%AE%BE%E8%AE%A1%E5%A4%A9%E6%A2%AF%E8%B5%9B2026%E9%A2%98%E8%A7%A3/"
  },
  {
    "contestId": "gplt",
    "edition": "2026 年第十一届团体程序设计天梯赛 · L1-115",
    "title": "就挺突然的",
    "prompt": [
      "读入出生年份 A 和目标年份 B，两者都是不超过 5000 的正整数。第一行输出从 A 到 B 的年数。第二行按题目规定输出评语：差值小于等于 0 时输出 hai sheng ma?，大于 250 时输出 jiu ting tu ran de...，其余情况输出 nin tai cong ming le!。"
    ],
    "answer": [
      "保留 B − A 的正负号，先输出差值，再按上述三个互斥区间选择评语。正好 250 属于正常范围，例如输入 2000 2250，第一行应输出 250，第二行使用正常范围的评语。"
    ],
    "answerType": "公开题解",
    "sourceTitle": "拼题 A 官方题库 · L1-115",
    "sourceUrl": "https://pintia.cn/problem-sets/994805046380707840/exam/problems/type/7?problemSetProblemId=2045820921833533442",
    "answerTitle": "ACM-Lycoris · 2026 全国总决赛逐题讲解",
    "answerUrl": "https://acm-lycoris.cn/posts/gplt%E5%9B%A2%E4%BD%93%E7%A8%8B%E5%BA%8F%E8%AE%BE%E8%AE%A1%E5%A4%A9%E6%A2%AF%E8%B5%9B2026%E9%A2%98%E8%A7%A3/"
  },
  {
    "contestId": "gplt",
    "edition": "2026 年第十一届团体程序设计天梯赛 · L1-116",
    "title": "普及赛排名",
    "prompt": [
      "给出 n 名学生各自所在高校的评级分（1 ≤ n ≤ 10000，分数在 0～3000 之间），统计其中有多少名学生所在高校的评级分低于 1700。每行代表一名学生，同校学生分别计数。"
    ],
    "answer": [
      "将计数器置零，逐个读取分数，仅在分数严格小于 1700 时加一。样例中 1500、1000、1699 共三项符合，1700 本身不计入，所以输出 3。",
      "只需一遍扫描，时间复杂度为 O(n)，额外空间为 O(1)。"
    ],
    "answerType": "公开题解",
    "sourceTitle": "拼题 A · 团体程序设计天梯赛练习集，陈越命题",
    "sourceUrl": "https://pintia.cn/problem-sets/994805046380707840/exam/problems/type/7?problemSetProblemId=2045820921833533443",
    "answerTitle": "草莓先森 · 2026 天梯赛赛后个人题解",
    "answerUrl": "https://math-dut.github.io/CelesteStrawberry/2026/04/20/团体程序设计天梯赛/2026天梯赛/2026天梯赛/#L1-116-普及赛排名"
  },
  {
    "contestId": "lanqiao",
    "edition": "2026 年第十七届蓝桥杯软件赛全国总决赛 · C/C++ 大学 B 组 A 题",
    "title": "玩具青蛙",
    "prompt": [
      "一只玩具青蛙共跳 2026 次。第 i 次的距离为 1/[(2i−1)(2i+1)]。把总距离写成最简分数 p/q，填入整数 p+q。"
    ],
    "answer": [
      "相邻两个奇数的倒数之差为 2/[(2i−1)(2i+1)]，所以每一步的距离等于这个差的一半。累加后中间项抵消，总和为 (1−1/4053)/2＝2026/4053。",
      "4053＝2×2026+1，分子分母互质。填空答案为 2026+4053＝6079。"
    ],
    "answerType": "公开题解",
    "sourceTitle": "洛谷 · 第十七届蓝桥杯国赛原题存档 P16793",
    "sourceUrl": "https://www.luogu.com.cn/problem/P16793",
    "answerTitle": "rowe_h · 玩具青蛙题解",
    "answerUrl": "https://www.luogu.com.cn/article/w5hqrvfx"
  },
  {
    "contestId": "software-cup",
    "edition": "2026 年 · 第十五届 · A9",
    "title": "用 OpenHarmony 联动家中的灯、空调和门",
    "prompt": [
      "在国产主板与配套网关上搭建智能家居系统，开发可适配 HarmonyOS 的 OpenHarmony 应用。在同一个界面里控制灯和门、读取室内温湿度，并为不同品牌的空调设置温度。",
      "灯光还应能随人体感应自动切换。提交可安装的 HAP 应用包及赛题要求的源码，用实物或允许的模拟装置演示各项控制。"
    ],
    "answer": [
      "“智联星火”团队在 OpenHarmony 上用三层架构组织家居控制系统，解决不同品牌设备的兼容问题，并把加密通信纳入控制链路。",
      "团队另做了规则引擎，把“发生了什么”和“接下来应控制哪件设备”编排在一起。除了照明和环境调节，作品也展示了养老关怀、无接触物流等联动场景。该方案获得 A9 全国三等奖。"
    ],
    "answerType": "获奖方案",
    "sourceTitle": "中国软件杯组委会 · 第十五届 A9 赛题（2026-04-28）",
    "sourceUrl": "https://www.cnsoftbei.com/content-3-1344-1.html",
    "answerTitle": "南京信息工程大学“智联星火”团队 · A9 全国三等奖方案（2026-09-10）",
    "answerUrl": "https://news.nuist.edu.cn/info/1006/131136.htm"
  },
  {
    "contestId": "huawei-ict",
    "edition": "2026–2027 · 第十一届中国区实践赛 · 省资格赛 · 云赛项第 1 题",
    "title": "给已有的旅行规划应用加上预算看板",
    "prompt": [
      "在已有旅行规划应用上增量开发预算看板，完成应用部署，让使用者能从既有费用记录查看行程开销。题号与要求据参赛者公开作品整理。"
    ],
    "answer": [
      "参赛者在 TREK 的行程详情中增加预算看板，复用原有费用和结算接口，把支出按类别和日期聚合。页面展示支出与分摊的对照、分类占比、每日趋势及成员间的结算建议。",
      "账目中要分清“谁实际付了钱”和“谁已结清自己的份额”。作品用每笔费用的付款人明细汇总垫付额，再与各成员的应分摊额对照。参赛者用一笔新增的 200 元费用检查多个视图能否同步更新，并核对结算结果。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "参赛者的赛题记录与编号 003d6510db422000 · CodeArts-Terraria",
    "sourceUrl": "https://gitcode.com/qq_74151437/CodeArts-Terraria",
    "answerTitle": "qq_74151437 · TREK 预算看板的实现与验收",
    "answerUrl": "https://gitcode.com/qq_74151437/CodeArts-Terraria"
  },
  {
    "contestId": "huawei-ict",
    "edition": "2026–2027 · 第十一届中国区实践赛 · 省资格赛 · 云赛项第 20 题",
    "title": "用基础设施即代码部署 Web 服务并归档代码",
    "prompt": [
      "用代码描述华为云上的 Web 服务环境，把网络、云服务器与公网访问部署成可复用的工程，并对代码进行版本归档。题意据多份参赛者公开作品整理。"
    ],
    "answer": [
      "参赛作品把网络和计算资源写成 Terraform 配置，用启动脚本在云服务器上准备运行环境。另一份实现把网络、Web 服务和归档拆为三个模块，分别管理子网与公网入口、应用部署，以及 OBS 归档桶。",
      "部署流水线先构建并进行最小功能测试，把源码连同提交标识打包归档，再发布服务并检查健康端点。发布版本与归档版本可以对照检查，出现问题时能够定位对应的代码包。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "参赛者的赛题记录 · gcw_LHMggovc · 第 20 题",
    "sourceUrl": "https://gitcode.com/gcw_LHMggovc/iac-web-service",
    "answerTitle": "gcw_hEVCwGNp · Terraform、OBS 与交付流水线",
    "answerUrl": "https://gitcode.com/gcw_hEVCwGNp/iac-webapp-engineering-ict"
  },
  {
    "contestId": "embedded",
    "edition": "2026 年 · 第九届 · 应用赛道 · 瑞芯微",
    "title": "在嵌入式板卡上实现端侧 AI 视觉应用",
    "prompt": [
      "从赛题指定的三款 ElfBoard 板卡中选用一款，在板端完成图像采集、预处理和 NPU 推理。可从工业分拣、计数或缺陷检测等方向拟定应用场景。",
      "作品需在实际设备上运行，展示识别效果与运行速度，并考虑光照变化、遮挡和目标大小对结果的影响。"
    ],
    "answer": [
      "同届瑞芯微赛道全国一等奖作品是一台能听、看和对话的仿生机器人头。参赛队将视觉情绪识别与自研的 1.5B 参数语言模型部署在 RK3588 上。摄像头读取表情，麦克风阵列判断声源方向，两路信息共同参与回应。",
      "回应时，团队用轻量 Transformer 组合表情，再将生成语音映射为嘴唇动作。作品介绍说明了从板端感知、推理到驱动执行器的完整实现，便于对照赛题要求。"
    ],
    "answerType": "获奖方案",
    "sourceTitle": "组委会 · 第九届应用赛道瑞芯微赛题指南（2026 年 2 月）",
    "sourceUrl": "https://socoss.socchina.net/file/ueditor/image/20260212/6c557911146346e790c557e4ce3a8cb3.pdf",
    "answerTitle": "华南理工大学电子与信息学院 · 瑞芯微赛道全国一等奖作品介绍",
    "answerUrl": "https://www2.scut.edu.cn/ee/2026/0930/c37355a636800/page.htm"
  },
  {
    "contestId": "baidu-star",
    "edition": "2026 年 · 第二十二届全国总决赛 · 第 9 题",
    "title": "三色团子（BD202625）",
    "prompt": [
      "给一棵树的每个顶点指定红、绿、白三色之一。取经过三个相邻顶点的路径，若从其中一个端点出发，三点的颜色依次是红、绿、白，这条路径就计一分。求所有染色方案中的最高分。"
    ],
    "answer": [
      "把树任意定根。绿色顶点对答案的贡献，是相邻红点数乘以相邻白点数。自底向上记录三种最优值：本点红或白；本点绿且父点绿；本点绿且父点红或白。红、白对称，所以交换整棵子树里的红白不会改变其内部得分。",
      "本点红或白时，每个孩子独立选择自己的最佳状态。本点绿时，从所有孩子也染绿的基线出发，把每个孩子改为红或白带来的子树收益从大到小排序。依次尝试选前 k 个孩子改色，计入前缀收益；若父点也有颜色可作为端点，将它计入。若可作端点的邻居总数为 m，则对半分配红白，新增得分为 ⌊m/2⌋ × ⌈m/2⌉。",
      "根没有父节点，取根染绿和根染红或白两种最优值中的较大者。各点只排序自己的孩子，总时间 O(n log n)，空间 O(n)。例如一棵有四个叶子的星形树，中心染绿、两叶红两叶白即可得到 4 分。"
    ],
    "answerType": "公开题解",
    "sourceTitle": "码蹄集 · 2026 百度之星真题 BD202625",
    "sourceUrl": "https://www.matiji.net/exam/brushquestion/25/4804/618E4970B18E92CD3AD6D76C68FDB9A3",
    "answerTitle": "ptlks · 2026 百度之星决赛第 9 题（2026-10-19）",
    "answerUrl": "https://www.cnblogs.com/ptlks/p/23357096"
  },
  {
    "contestId": "system-design",
    "edition": "2026 年 · 操作系统设计赛 · 内核实现线上决赛",
    "title": "BuildStorm：在自研内核里编译一个 Rust 项目",
    "prompt": [
      "决赛第 2 题要求在队伍自己的内核上，从干净的项目目录离线编译 arceos-helloworld。评测提供 Debian/glibc 磁盘环境，在 RISC-V64 和 LoongArch64 两种架构上运行。",
      "使用 8 个虚拟核、8 GiB 内存完成构建，验证构建产物并计时；速度分与同架构 Linux 基准耗时比较。"
    ],
    "answer": [
      "A20 团队在 BuildStorm 的并行编译中处理了两类会破坏数据的问题。文件读取恢复为按 ext4 数据块读取，停用有风险的批量装页；多核之间的地址转换缓存更新要等相应处理器确认，才能复用旧物理页。",
      "完成正确性修复后，团队又回收空闲文件节点和页缓存，调整缓存锁、顺序预读和写回策略，并建立可重复运行的 Linux 对照基线。这样可以在同一编译负载下衡量加速效果。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "全国大学生计算机系统能力大赛 · 2026 线上决赛测例与评分说明 · 第 2 题",
    "sourceUrl": "https://github.com/oscomp/testsuits-for-oskernel/blob/final-2026/README.md",
    "answerTitle": "OSKernel2026-A20 参赛团队 · v0.9 发布记录 · BuildStorm（2026-08-15）",
    "answerUrl": "https://gitlab.eduxiji.net/T202610486999803/oskernel2025-a20/-/tags"
  },
  {
    "contestId": "system-design",
    "edition": "2026 年操作系统设计赛 · OS 功能挑战 · proj4",
    "title": "面向边缘智能的操作系统：让小车拾取网球",
    "prompt": [
      "把轻量推理模型部署到 RK3588 上，让相机实时传图，驱动小车与机械臂拾起网球。评测关注板端推理速度、图像传输帧率，以及多个任务争用 CPU 和内存时的调度表现。"
    ],
    "answer": [
      "“火锅宇泡面”队将 StarryOS 适配到 Orange Pi 5 Plus。用户程序采集摄像头图像，在板端检测网球，把位置交给状态机，再控制底盘接近、机械臂拾取及投递。",
      "该队把板端适配、摄像头采集、机器人控制与基准测试分别存档。可直接对照其决赛技术文档、程序和演示视频，检查从感知结果到机械动作的完整流程。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "麒麟软件 · 2026 年命题介绍（proj4）",
    "sourceUrl": "https://www.kylinos.cn/about/news/2052193210445434882.html",
    "answerTitle": "火锅宇泡面队 · 决赛文档、代码和实机演示",
    "answerUrl": "https://github.com/Robin-Ascholar/AIOS-RK3588-Tennis-Robot"
  },
  {
    "contestId": "robocup-china",
    "edition": "2026 年 · RoboCup 机器人世界杯中国赛 · 救援机器人组",
    "title": "自主探索模拟搜救场地，生成带目标标记的地图",
    "prompt": [
      "自主能力挑战要求机器人在模拟救援场地内探索并制作地图。把识别出的二维码与模拟受困者标到各自的位置，分别使用红色与蓝色标记。",
      "任务执行时间为 30 分钟，另有准备和测试时间。交付地图时需要处理重复观测，并尽可能覆盖可通行区域。"
    ],
    "answer": [
      "建图时维护可通行区域与未探索区域的交界，每次选择一处可达且尚未观测充分的位置。同步记录图像与位姿，把观测到的目标换算为地图坐标。",
      "二维码可结合内容和坐标去重，模拟受困者用位置和多帧一致性合并。回环修正后更新目标标记。结束前按地图比例尺复核两类标记的位置、颜色和数量，再导出地图。"
    ],
    "answerType": "参考作答",
    "sourceTitle": "中国自动化学会机器人竞赛与培训部 · 2026 RoboCup 救援机器人竞赛规则",
    "sourceUrl": "https://rcccaa.drct-caa.org.cn/image/file/20260319/1773889021265069.pdf",
    "answerTitle": "",
    "answerUrl": ""
  },
  {
    "contestId": "raicom",
    "edition": "2026 年 · CAIR 赛道 · 夺宝奇兵自动任务组",
    "title": "识别随机分类板，把场上物品搬到指定区域",
    "prompt": [
      "分类板随机生成，机器人需要读取当场的分类关系，自主寻找、识别和抓取物品，并投放到相应得分区。分类板变化后，物品的正确去向也会变化。",
      "成绩先比较得分，再比较用时。比赛考查识别、移动和抓取之间的配合。"
    ],
    "answer": [
      "EchoTreee 公开的 2026 自动赛程序先驶到分类板前，识别屏上的三类物品，读取它们的排列并建立到 B、C、D 分区的对应表，A 区单独配置。这张表随后用于决定每次放置的目的地。",
      "底盘驶到抓取点后，相机识别物品，程序调整位置使目标对准抓取区域，再用标定参数把图像坐标转换为机械臂坐标。抓取后按对应表驶往分类区放置。仓库同时给出了正式任务代码、导航地图和运行使用的视觉模型。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "赛项技术支持单位深圳创想未来 · 2026 睿抗机器人开发者大赛夺宝奇兵赛项介绍（2026-05-09）",
    "sourceUrl": "https://www.nxrobo.com/news/62.html",
    "answerTitle": "EchoTreee · 2026 夺宝奇兵自动赛程序、地图及模型",
    "answerUrl": "https://github.com/EchoTreee/raicom_2026_treasure_hunt"
  },
  {
    "contestId": "datang-cup",
    "edition": "2026 年 · 第十三届 · ICT 基础通识赛道 · 选题一",
    "title": "用软件无线电还原受干扰的数字信号",
    "prompt": [
      "选题一要求实现软件无线电接收链路。省赛使用赛方提供的含干扰录制数据，国赛连接硬件接收测试信号；题目涉及 ASK、FSK、BPSK、QPSK 等调制方式。",
      "从接收数据中恢复发送内容，并展示接收处理和解调结果。"
    ],
    "answer": [
      "先估计信号中心频率、带宽和符号周期，完成下变频、滤波与抽样定时。ASK 用幅值门限判决，FSK 比较候选频率的能量，BPSK、QPSK 做载波恢复后按星座点判决。",
      "对同一段录制分别保存滤波前后的频谱以及判决前的星座图，检查窄带干扰、频偏、定时误差。已知参考序列的部分逐位比对并计算误码率；切换到硬件时重新标定增益和频偏。"
    ],
    "answerType": "参考作答",
    "sourceTitle": "第十三届大唐杯组委会赛题附件 · 选题一（常州大学转载，2026 年 2 月）",
    "sourceUrl": "https://jsjx.cczu.edu.cn/_upload/article/files/c0/85/a03405e247cebd2ba1c80d68f202/4f4503c5-0564-4214-b4e2-2d3482e73438.pdf#page=2",
    "answerTitle": "",
    "answerUrl": ""
  },
  {
    "contestId": "craic",
    "edition": "2026 年 · 第二十八届 · ROBAN 机器人挑战赛",
    "title": "双足机器人怎样越过石子路，把药箱送到床边？",
    "prompt": [
      "机器人先识别钟面上 8:00、12:00 或 17:00 的时间并播报对应提醒，再从平坦路或石子路抵达取药区，拿起桌上指定位置的药箱。",
      "携箱通过带减速带的路面，沿弯道走到床边，把药箱放在赛前指定的床头或床尾。五项任务共 35 分，平坦路和石子路得分不同。"
    ],
    "answer": [
      "全国总决赛中型组冠军团队在赛后采访中解释，他们重写局部路径规划模块，把一串航点拟合成连续轨迹。以此减少逐点停顿，再调校弯道、斜坡和石子路上的步态，让携箱行走更平稳。",
      "队员记录的决赛流程包括夹持药箱、播报 17 点提醒、连续通过不同路面并在目标位置放箱。团队用时 58 秒，获得满分。"
    ],
    "answerType": "获奖方案",
    "sourceTitle": "全国大赛组委会 · 第二十八届线下赛规则，ROBAN 任务及分值（正文第 233 页起）",
    "sourceUrl": "https://cxcyglpt.dlutci.edu.cn/static/uploads/res/editor/202604/j0FCFk_20260413161315856.pdf#page=235",
    "answerTitle": "ROBAN 全国冠军队员口述 · 多航点轨迹与决赛操作",
    "answerUrl": "https://news.hubeidaily.net/pc/c_5834702.html"
  },
  {
    "contestId": "iscc",
    "edition": "2026 年 · 第二十三届 · 线上挑战赛 MISC",
    "title": "卜肆残局：从四份离线材料拼出谜底",
    "prompt": [
      "题面给出一个旧卦摊留下的四类线索，分别藏在铜钱卦图、签筒残册、洛书盘位图和节令表里。根据随附的排序与取位提示恢复各部分信息，解开附件中的最终字符串。"
    ],
    "answer": [
      "MillionMind 的题解把整爻和断爻、两类句末标点、节令表里的宜和忌分别读作二进制。结合洛书盘的像素位平面，按题内给出的次序拼出四段文本。",
      "依题解用拼接串的 MD5 值打开第一层附件，再以压缩包注释为索引，从 64 份文本各取一个字符。由这两串数据解开最后的密文，得到 ISCC{cd1e6a3c-8348-4d9e-a26c-59c269004f84}。"
    ],
    "answerType": "公开题解",
    "sourceTitle": "MillionMind · 2026 赛后公开的题面与附件图示",
    "sourceUrl": "https://www.cnblogs.com/MillionMind/p/20082842",
    "answerTitle": "MillionMind ·《MISC-卜肆残局》完整推导",
    "answerUrl": "https://www.cnblogs.com/MillionMind/p/20082842"
  },
  {
    "contestId": "digital-media",
    "edition": "2026 年 · 第十四届 · 命题竞赛",
    "title": "民族文化的数字化表达",
    "prompt": [
      "选取一项民族文化资源，用数字展览、互动影像、VR/AR 等方式呈现其工艺、艺术或生活语境。作品须说明资料来源，并让目标观众理解这些形象或技艺在当地的用途。"
    ],
    "answer": [
      "公开参赛作品「指尖灯影」把皮影戏做成可以亲自操演的网页。观众能先看剧目，再用摄像头手势、鼠标、触控或键盘控制影人，探索关节动作与角色姿态的关系。",
      "作品设有皮影工坊，观众可选择头茬、身段和敷彩，拼好角色后带回舞台。非遗课堂另列地域流派、制作工序及所据资料，让体验者能从操作回到工艺本身。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "大赛组委会 · 2026 参赛指南「民族文化 创新表达」（正文第 7 页）",
    "sourceUrl": "https://static.cmit.cn/uploadfile/2026/0924/%E9%99%84%E4%BB%B61%202026%E5%B9%B4%E7%AC%AC%E5%8D%81%E5%9B%9B%E5%B1%8A%E5%85%A8%E5%9B%BD%E5%A4%A7%E5%AD%A6%E7%94%9F%E6%95%B0%E5%AD%97%E5%AA%92%E4%BD%93%E7%A7%91%E6%8A%80%E4%BD%9C%E5%93%81%E5%8F%8A%E5%88%9B%E6%84%8F%E7%AB%9E%E8%B5%9B%E5%8F%82%E8%B5%9B%E6%8C%87%E5%8D%97.pdf#page=12",
    "answerTitle": "公开参赛作品「指尖灯影」· 源码、演示与资料出处",
    "answerUrl": "https://github.com/imtaotao117/zhijian-dengying"
  },
  {
    "contestId": "global-ai",
    "edition": "2026 年 · 第八届 · 算法挑战赛复赛",
    "title": "从带噪标签学习，识别 750 类动植物",
    "prompt": [
      "复赛提供 750 类动植物的 148,695 张训练图片，标签带有噪声、类别数量不均衡。用当阶段数据微调指定的 CLIP ViT-B/32，在 37,444 张测试图像上进行单标签分类，以准确率评测。",
      "提交 pred_results.csv，逐行给出原文件名与补足四位的类别编号。"
    ],
    "answer": [
      "参赛队 AIC-2026-43080930 先用 CLIP 图像特征训练一个分类头，随后联合微调视觉编码器和分类头。训练保留全部样本，根据历轮预测的置信度调整每张图片的影响，降低错标样本干扰。",
      "推理时用同一个模型从四种视图提取预测分数和特征，再利用相似特征的邻居做图传播。团队公开了复赛实验记录、验证划分、提交脚本及四位类别编号的导出流程。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "大赛组委会 · 赛题四《面向噪声标签数据的细粒度图像识别鲁棒微调》",
    "sourceUrl": "https://www.aicomp.cn/wp-content/uploads/2026/04/%E9%9D%A2%E5%90%91%E5%99%AA%E5%A3%B0%E6%A0%87%E7%AD%BE%E6%95%B0%E6%8D%AE%E7%9A%84%E7%BB%86%E7%B2%92%E5%BA%A6%E5%9B%BE%E5%83%8F%E8%AF%86%E5%88%AB%E9%B2%81%E6%A3%92%E5%BE%AE%E8%B0%83-5.pdf",
    "answerTitle": "参赛队 AIC-2026-43080930 · L35_GRAPH 源码与复赛实验记录",
    "answerUrl": "https://github.com/JRZ1018/AIC-2026-track1"
  },
  {
    "contestId": "outsourcing",
    "edition": "2026 年 · 第十七届 · 企业命题 A02",
    "title": "在家电流水线上核验能效标签",
    "prompt": [
      "在 OpenHarmony 上接入工业相机，读取运动中家电的能效标签，与预设产品型号比对。检测标签破损、污渍、褶皱和贴错位置，实时反馈并保存可追溯记录。",
      "标签信息识别准确率要求达到 99% 以上，同时适应不同光照和混流生产的多种型号。"
    ],
    "answer": [
      "全国三等奖团队「冲锋队」（T2602022）公开了参赛作品 ELDetect2。在 RK3588 边缘设备上，ArkTS 界面通过 NAPI 调用 C++ 推理引擎，由端侧模型定位能效标签及可见缺陷。",
      "他们针对面积小、容易漏检的目标采用切片推理和多尺度特征融合，并用不同增强条件训练模型。仓库列出基线与改进模型在召回率和 mAP 上的对比，便于对照每次改动。"
    ],
    "answerType": "获奖方案",
    "sourceTitle": "中国大学生服务外包创新创业大赛 · 诚迈科技 A02 完整赛题",
    "sourceUrl": "https://www.fwwb.org.cn/topic/show/e16f0072-9bb9-4423-b00e-b885883b06e7",
    "answerTitle": "冲锋队 · 全国三等奖作品 ELDetect2 源码及实验对照",
    "answerUrl": "https://github.com/jun-chy/ELDetect2"
  },
  {
    "contestId": "c4-bigdata",
    "edition": "2026 年 · 第十一届",
    "title": "用历史行情为未来一周选择股票组合",
    "prompt": [
      "根据沪深 300 指数成分股的历史数据提交模拟组合，每次至多选 5 只，权重合计不超过 1。评测按第 T+1 日开盘到第 T+5 日开盘的收益计算各股票对组合的贡献。"
    ],
    "answer": [
      "xiaohe-4 的公开实现读取过去 30 个交易日的量价特征，用 Transformer 提取每只股票的时间序列特征，再用注意力比较同一天的不同股票，给每只股票打分。",
      "训练时同时优化头部排序和组合收益。推理时平均两个独立训练模型的分数，选择排名靠前的五只，并依照比赛格式生成权重。项目附有训练代码与可构建的提交镜像。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "大数据挑战赛比赛平台 · 2026 赛题与数据",
    "sourceUrl": "https://www.heywhale.com/home/competition/69c0dfa34f302f8f0122e1bb/content/2",
    "answerTitle": "xiaohe-4 · stock_train 赛题实现与方案说明",
    "answerUrl": "https://github.com/xiaohe-4/stock_train"
  },
  {
    "contestId": "c4-ai",
    "edition": "2026 年 · 第九届 · 鸿蒙高校创新赛",
    "title": "赛题一：围绕日常场景开发原创鸿蒙应用",
    "prompt": [
      "选择一个高频学习或生活场景，在 HarmonyOS 上完成应用或元服务。赛题鼓励融入 AI，建议采用至少三项鸿蒙特性，并在日常使用流程中体现它们的价值。"
    ],
    "answer": [
      "全国特等奖团队 FlowMind 把应用方向选在漫剧导演的运镜工作上。他们的「智构鸿影」让创作者手持设备在真实场地走位，用 AR 把人的移动转换成虚拟片场里的镜头运动。",
      "队长付子悦在赛后记录了现场演示过程。观众可以自己走几步，现场体验真实走位与虚拟镜头之间的对应关系。"
    ],
    "answerType": "获奖方案",
    "sourceTitle": "华为开发者联盟 · 鸿蒙高校创新赛赛题 1「应用创新」",
    "sourceUrl": "https://developer.huawei.com/consumer/cn/forum/topic/0208215521815824353?fid=0101215456814572136",
    "answerTitle": "FlowMind 队长付子悦 · 全国特等奖作品「智构鸿影」演示回顾",
    "answerUrl": "https://www.view.sdu.edu.cn/info/1012/215371.htm"
  },
  {
    "contestId": "compiler26",
    "edition": "2026 年 · 全国决赛 · RISC-V 赛道",
    "title": "编译器怎样处理张量的逐元素乘法？",
    "prompt": [
      "决赛评测用例 test04_tensor_mul.sy 定义两个整型张量，元素分别为 [1,2,3,4] 和 [5,6,7,8]。程序以 d = a * b 赋值，依次打印 d 的四个元素后换行，从 main 返回 0。编译并运行时，应得到怎样的结果？"
    ],
    "answer": [
      "程序打印 5 12 21 32。四个位置分别取两个张量的同一下标相乘，所得的四个乘积就是结果张量的四个元素。",
      "官方 test04_tensor_mul.out 的下一行为 0，表示 main 的返回值。校验生成的程序时，应分别核对打印内容与退出状态。"
    ],
    "answerType": "官方答案",
    "sourceTitle": "大赛官方仓库 · 2026 决赛 RISC-V 测试用例 h_functional/test04_tensor_mul.sy",
    "sourceUrl": "https://gitlab.eduxiji.net/csc1/nscscc/compiler2026/-/blob/main/2026%E5%86%B3%E8%B5%9Brisc-v%E8%B5%9B%E9%81%93%E6%B5%8B%E8%AF%95%E7%94%A8%E4%BE%8B.tar.gz",
    "answerTitle": "同包官方预期输出 · test04_tensor_mul.out",
    "answerUrl": "https://gitlab.eduxiji.net/csc1/nscscc/compiler2026/-/blob/main/2026%E5%86%B3%E8%B5%9Brisc-v%E8%B5%9B%E9%81%93%E6%B5%8B%E8%AF%95%E7%94%A8%E4%BE%8B.tar.gz"
  },
  {
    "contestId": "cpu26",
    "edition": "2026 年 · 第十届龙芯杯 · 个人赛决赛编程任务",
    "title": "在自己的 CPU 上计算二值点积",
    "prompt": [
      "在自制 LoongArch CPU 上运行程序，计算成对输入的二值向量点积。每个向量的 32 个分量压在一个字里，每一位代表两种相反的符号。依次输出各对向量的点积。"
    ],
    "answer": [
      "参赛者徐光远的实现对每对输入做按位异或。若有 k 位不同，这 k 个位置各贡献 −1，其余 32−k 个位置各贡献 +1，因此点积等于 32−2k。全部相同得到 32，仅一位不同得到 30。",
      "汇编中每次取最低位后右移，统计异或结果中的 1；每轮展开处理四位。数满 32 位后计算点积并写回结果，继续处理下一对输入。"
    ],
    "answerType": "参赛者方案",
    "sourceTitle": "参赛者徐光远 · 2026 个人赛决赛题目记录与参赛工程",
    "sourceUrl": "https://github.com/guyuyv/NSCSCC_2026",
    "answerTitle": "徐光远 · 决赛使用的 LoongArch 汇编程序",
    "answerUrl": "https://github.com/guyuyv/NSCSCC_2026/blob/main/asm/user-sample.s"
  }
];

