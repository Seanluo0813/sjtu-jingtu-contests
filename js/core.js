// 竞途核心：数据准入、筛选状态、赛程计算与本地存储。
(() => {
  'use strict';
  const data = window.CONTEST_DATA;
  const school = window.SJTU_EVIDENCE;
  const ED = window.JINGTU_EDITORIAL;

  // 失败即关闭：只有经核实的 2026 届赛事可以进入任何视图或 CSV。
  const all = data.contests.filter(c => c.registration?.year === 2026 && c.yearVerification?.year === 2026
    && c.yearVerification?.status === 'verified' && c.evidence?.some(e => e.eventYear === 2026)
    && /^https:\/\//.test(c.officialUrl || '') && ['verified','updated'].includes(c.officialLink?.status));

  const CATEGORIES = ['算法编程','数据智能','硬件系统','工程开发','网络安全'];
  const CAT_KEY = {算法编程:'algo',数据智能:'data',硬件系统:'hw',工程开发:'eng',网络安全:'sec'};
  const CAT_EN = {算法编程:'Algorithms',数据智能:'Data & AI',硬件系统:'Hardware',工程开发:'Engineering',网络安全:'Security'};
  const GRADE = ['','大一','大二','大三','大四'];
  const STAGE = ['','大一入门','大二进阶','大三实践','大四综合'];

  // 原站规则：含“待核实/未核实”等字样的分句以“详见赛事通知”代替，不展示未经核实的推测。
  const esc = v => String(v ?? '').replace(/[^；。]*?(?:待核实|未核实|未核验|待核验|未核到)[^；。]*/g,'详见赛事通知')
    .replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeUrl = u => /^https?:\/\//i.test(u || '') ? h(u) : '#sources';
  const link = (url, label, cls='') => /^https?:\/\//i.test(url || '')
    ? `<a class="${cls}" href="${h(url)}" target="_blank" rel="noopener">${h(label)}</a>` : h(label);
  const grades = v => v.map(n => GRADE[n]).join(' / ');
  const recommendedYear = c => c.suggestedStartYear || c.grades[0];
  const byId = id => all.find(c => c.id === id);
  const percentage = rate => new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:2}).format(rate);
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  const shortDate = d => d ? d.slice(5).replace('-', '.') : '待定';
  const evidence = c => school.contests[c.id] || {};
  const sortContests = list => [...list].sort((a,b) => recommendedYear(a)-recommendedYear(b) || a.catalogNumber-b.catalogNumber);

  // ---------- 本地存储 ----------
  const store = {
    get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
  };
  const saved = new Set((store.get('jingtu.saved.v1', []) || []).filter(id => byId(id)));
  let compare = [];
  try { compare = (JSON.parse(sessionStorage.getItem('jingtu.compare.v1')) || []).filter(id => byId(id)).slice(0,3); } catch {}

  // ---------- 事件 ----------
  const listeners = {};
  const on = (type, fn) => (listeners[type] ||= []).push(fn);
  const emit = (type, detail) => (listeners[type] || []).forEach(fn => fn(detail));

  // ---------- 赛事目录筛选 ----------
  const filters = {search:'', category:'', grade:'', format:'', saved:false, course:''};
  function matchParent(c) {
    const text = [c.name,c.catalogName,c.category,c.summary,...c.courses,...(c.tags || []),...(c.searchKeywords || []).map(k=>k.term)].join(' ').toLowerCase();
    return (!filters.search || text.includes(filters.search.toLowerCase())) && (!filters.category || c.category === filters.category)
      && (!filters.grade || c.grades.includes(Number(filters.grade))) && (!filters.format || c.teamFormat.includes(filters.format))
      && (!filters.saved || saved.has(c.id));
  }
  const match = c => (!filters.course || c.courses.includes(filters.course)) && matchParent(c);
  const filtered = () => sortContests(all.filter(match));
  const filtersActive = () => Boolean(filters.search || filters.category || filters.grade || filters.format || filters.saved || filters.course);
  function setFilters(patch) { Object.assign(filters, patch); emit('filters'); }
  function clearFilters() { Object.assign(filters,{search:'',category:'',grade:'',format:'',saved:false,course:''}); emit('filters'); }

  function toggleSave(id) {
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    if (!store.set('jingtu.saved.v1', [...saved])) emit('toast','此浏览器无法保存收藏，当前页面仍可使用。');
    emit('saved', id);
  }
  function toggleCompare(id) {
    if (compare.includes(id)) compare = compare.filter(x => x !== id);
    else if (compare.length < 3) compare.push(id);
    else { emit('toast','最多同时对比 3 项赛事，请先移除一项。'); return; }
    try { sessionStorage.setItem('jingtu.compare.v1', JSON.stringify(compare)); } catch {}
    emit('compare');
  }
  function clearCompare() { compare = []; try { sessionStorage.removeItem('jingtu.compare.v1'); } catch {} emit('compare'); }

  // ---------- 赛程（原 advisor.js，逻辑保持一致） ----------
  function range(s) {
    if (s.notApplicable) return '本赛道无此环节';
    if (s.start && s.end) return s.start === s.end ? s.start : s.start+' 至 '+s.end;
    if (s.start) return s.start+' 起';
    if (s.end) return s.end+' 截止';
    return '日期以赛事通知为准';
  }
  function schedule(c) {
    const r = c.registration;
    const sourceOf = s => s.sourceUrl || c.evidence?.find(e=>s.sourceIds?.includes(e.id))?.url;
    const documented = (evidence(c).stages || []).map(s=>({...s}));
    const stages = [...documented], paired = new Set();
    function add(stage) {
      const sameDates = s => s.start===stage.start && s.end===stage.end || s.end && s.end===stage.end && (!s.start || !stage.start);
      const sameKind = s => s.kind===stage.kind || stage.kind==='competition' && ['final','defense'].includes(s.kind);
      const duplicate = stages.find(s=>s.label===stage.label && sameKind(s) && sameDates(s))
        || documented.find(s=>!paired.has(s) && sameKind(s) && sameDates(s) && (stage.label==='报名' || stage.kind==='competition'));
      if (duplicate) {
        paired.add(duplicate);
        if (!duplicate.start && stage.start) duplicate.start=stage.start;
        if (!duplicate.source) duplicate.source=stage.source;
        if (stage.kind==='competition' && stage.label!==duplicate.label) duplicate.catalogLabel=stage.label;
      } else stages.push(stage);
    }
    if (r.start || r.end || !stages.some(s=>s.kind==='registration')) add({kind:'registration',label:'报名',start:r.start,end:r.end,source:sourceOf(r)});
    for (const w of r.additionalWindows || []) add({kind:'registration',label:w.label || '补充报名',start:w.start,end:w.end,source:sourceOf(w)});
    for (const d of c.competitionDates || []) add({kind:'competition',label:d.label || '比赛',start:d.start,end:d.end,source:d.sourceUrl});
    const dated = stages.filter(s=>s.start || s.end).sort((a,b)=>(a.start||a.end).localeCompare(b.start||b.end));
    return [...dated,...stages.filter(s=>!s.start && !s.end)];
  }
  function stageMilestone(stage, date) {
    if (stage.start === stage.end) return stage.label;
    const starts = date===stage.start;
    if ((starts ? /开始|启动|开放|开赛/ : /截止|结束|收官/).test(stage.label)) return stage.label;
    const suffix = starts ? '开始' : ['registration','submission'].includes(stage.kind) ? '截止' : '结束';
    const [name,...notes] = stage.label.split(' · ');
    return [name+suffix,...notes].join(' · ');
  }
  function stageSummary(stages, t=today()) {
    const dated = stages.filter(s=>!s.notApplicable && (s.start || s.end));
    if (!dated.length) return '暂无明确赛程日期';
    const describe = (status, labels, date) => {
      const names = [...new Set(labels)];
      return status+' · '+date+' · '+names[0]+(names.length>1 ? '（共 '+names.length+' 项）' : '');
    };
    const boundaries = dated.flatMap(s=>[...new Set([s.start,s.end])].filter(Boolean).map(date=>({date,label:stageMilestone(s,date)})))
      .sort((a,b)=>a.date.localeCompare(b.date));
    const onDay = date => boundaries.filter(b=>b.date===date).map(b=>b.label);
    const todayLabels = onDay(t);
    if (todayLabels.length) return describe('今日节点',todayLabels,t);
    const ongoing = dated.filter(s=>s.start && s.end && s.start<t && t<s.end).sort((a,b)=>a.end.localeCompare(b.end));
    if (ongoing.length) return describe('进行中',ongoing.map(s=>s.label),range(ongoing[0]));
    const next = boundaries.find(b=>b.date>t);
    const date = next?.date || boundaries.at(-1).date;
    return describe(next ? '下一节点' : '最近已知节点',onDay(date),date);
  }

  // 赛事状态与关键指标（原 advisor.js wheelMeta）
  function status(c, t=today()) {
    const stages = schedule(c).filter(s => !s.notApplicable);
    const reg = c.registration || {};
    let badge = '2026 届', kind = 'neutral';
    const regOngoing = stages.some(s => s.kind === 'registration' && s.start && s.end && s.start <= t && t <= s.end);
    const anyOngoing = stages.some(s => s.start && s.end && s.start <= t && t <= s.end);
    const regUpcoming = reg.end && reg.end >= t && (!reg.start || reg.start <= t);
    if (regOngoing || regUpcoming) { badge = '报名中'; kind = 'active'; }
    else if (anyOngoing) { badge = '进行中'; kind = 'active'; }
    else if (stages.some(s => (s.start || s.end) > t)) { badge = '备赛中'; kind = 'upcoming'; }
    else if (stages.some(s => s.start || s.end)) { badge = '2026 已结'; kind = 'done'; }
    const deadlineDate = reg.end || reg.start || stages.find(s => s.start || s.end)?.start || stages.find(s => s.end)?.end || '';
    const deadlineLabel = reg.end ? '报名截止' : reg.start ? '报名开启' : '参考时间';
    const deadlineValue = deadlineDate ? shortDate(deadlineDate) : '待公布';
    const s = String(c.teamSize || '');
    const m = s.match(/(\d+(?:\s*[-—–~至]\s*\d+)?)\s*名?(?:学生|人)/);
    const team = m ? m[1].replace(/\s+/g, '') + ' 人团队' : c.teamFormat === '个人' ? '个人赛' : (c.teamFormat || '团队赛');
    return {badge, kind, deadlineLabel, deadlineValue, team, stages};
  }

  // 首页“临近节点”事件（原 home-bento.js）
  function milestones() {
    const events = [];
    for (const c of all) {
      const r = c.registration || {};
      if (r.end) events.push({date:r.end, kind:'报名截止', contest:c});
      else if (r.start) events.push({date:r.start, kind:'报名开启', contest:c});
      for (const d of c.competitionDates || []) {
        const dt = d.start || d.end;
        if (dt) events.push({date:dt, kind:d.label || '比赛日', contest:c});
      }
    }
    return events.sort((a,b) => a.date.localeCompare(b.date));
  }

  // ---------- 获奖稀缺度与雷达（原 advisor.js） ----------
  function awardScore(c) {
    const r = evidence(c).difficulty?.rate;
    if (!r || !Number.isFinite(r.numerator) || !(r.denominator>0) || r.numerator>r.denominator || r.numerator<0) return null;
    const rate = r.numerator/r.denominator;
    return rate <= .01 ? 5 : rate <= .05 ? 4 : rate <= .15 ? 3 : rate <= .30 ? 2 : 1;
  }
  const radarAxes = c => [Math.min(5,c.courses.length), c.category==='算法编程'?5:['数据智能','网络安全'].includes(c.category)?4:2,
    ['硬件系统','工程开发'].includes(c.category)?5:c.category==='数据智能'?3:2, c.teamFormat.includes('团队')?4:1, awardScore(c)];
  function keywords(c) {
    const text = [c.name,c.summary,c.eligibility,c.deliveryMode,...(c.courseRelation||[]).map(r=>r.course+' '+r.use)].join(' ');
    const vocabulary = new Set([...c.courses,...ED.keywordVocabulary]);
    return [...vocabulary].map(word=>({word,n:text.split(word).length-1})).filter(k=>k.n).sort((a,b)=>b.n-a.n).slice(0,20);
  }
  const prepPrompt = c => ED.prepPrompts[c.id] || ED.prepPromptFallback;
  const matchesBeginner = c => new RegExp(ED.beginnerPattern).test(c.name);

  const count = (list, field) => list.reduce((acc,c) => { for (const v of [].concat(c[field] || [])) acc[v] = (acc[v] || 0) + 1; return acc; }, {});
  const allCourses = [...new Set(all.flatMap(c => c.courses))].sort((a,b) => a.localeCompare(b,'zh-CN'));

  // ---------- CSV 导出（列与原站一致） ----------
  function exportCsv(list) {
    const cols=['赛事','榜单序号','方向','级别','建议年级','报名届次','报名窗口','报名补充说明','附加报名记录','开始日期','截止日期','日期核验','建议备赛起点','已收录比赛日期','赛程来源','个人/团队','人数','线上/线下','课程关联','官网','官网状态','官网核查日期','证据链接','2026资料访问日期'];
    const rows=list.map(c=>[c.name,c.catalogNumber,c.category,c.level,grades(c.grades),c.registration.edition,c.registration.windowText,c.registration.note,(c.registration.additionalWindows || []).map(w=>`${w.label}: ${w.start || '开始日待核实'} — ${w.end || '截止日待核实'}`).join('；'),c.registration.start,c.registration.end,c.registration.status,grades([recommendedYear(c)]),(c.competitionDates || []).map(d=>[d.label,d.start,d.end].join(' / ')).join('；'),(c.competitionDates || []).map(d=>d.sourceUrl).join(' | '),c.teamFormat,c.teamSize,c.deliveryMode,c.courses.join('、'),c.officialUrl || '官网暂不可用',c.officialLink?.note || '',c.officialLink?.checkedAt || '',c.evidence.filter(e=>!e.linkUnavailable).map(e=>e.url).join(' | '),data.meta.accessed]);
    const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
    const blob=new Blob(['﻿'+[cols,...rows].map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='竞途-赛事筛选.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    emit('toast',`已导出 ${list.length} 项赛事`);
  }

  window.JT = {
    data, school, ED, all: sortContests(all), CATEGORIES, CAT_KEY, CAT_EN, GRADE, STAGE,
    esc, h, safeUrl, link, grades, recommendedYear, byId, percentage, today, days, shortDate, evidence,
    store, saved, get compare() { return compare; }, on, emit,
    filters, match, matchParent, filtered, filtersActive, setFilters, clearFilters,
    toggleSave, toggleCompare, clearCompare,
    range, schedule, stageSummary, status, milestones, awardScore, radarAxes, keywords, prepPrompt, matchesBeginner,
    count, allCourses, sortContests, exportCsv
  };
})();
