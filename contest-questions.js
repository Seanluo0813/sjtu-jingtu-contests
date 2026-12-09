(() => {
  'use strict';

  function element(tag,text,className) {
    const result=document.createElement(tag);
    if (text) result.textContent=text;
    if (className) result.className=className;
    return result;
  }

  function sourceLink(title,url) {
    const link=element('a',title);
    link.href=url; link.target='_blank'; link.rel='noopener noreferrer';
    return link;
  }

  const dialog=document.getElementById('questionDialog');
  const close=dialog.querySelector('.question-close');
  const body=dialog.querySelector('.question-body');
  const questions=new Map();
  for (const row of window.JINGTU_QUESTIONS) {
    if (!questions.has(row.contestId)) questions.set(row.contestId,[]);
    questions.get(row.contestId).push(row);
  }
  let displayedContest='';
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const rect=dialog.getBoundingClientRect();
    if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) dialog.close();
  });
  window.addEventListener('popstate',()=>{if(dialog.open) dialog.close();});

  function questionCard(row) {
    const card=element('article',null,'question-card');
    card.append(element('p',row.edition,'question-edition'),element('h3',row.title));
    for(const paragraph of row.prompt) card.append(element('p',paragraph,'question-text'));
    const source=element('p',null,'question-source');
    source.append('题目来源 · ',sourceLink(row.sourceTitle,row.sourceUrl));
    const details=element('details',null,'question-answer');
    const toggle=element('summary','查看答案');
    details.addEventListener('toggle',()=>{toggle.textContent=details.open?'收起答案':'查看答案';});
    const attribution=row.answerType==='参考作答' ? '本站参考作答' : row.answerType;
    details.append(toggle,element('p',attribution,'question-attribution'));
    for(const paragraph of row.answer) details.append(element('p',paragraph,'question-text'));
    if(row.answerUrl) {
      const citation=element('p',null,'question-source');
      citation.append('解答来源 · ',sourceLink(row.answerTitle,row.answerUrl));
      details.append(citation);
    }
    card.append(source,details);
    return card;
  }

  function mount(container,contest) {
    if (dialog.open && displayedContest!==contest.id) dialog.close();
    const rows=(questions.get(contest.id) || []).filter(row=>contest.id!=='lanqiao' || !/大学\s*[BC]\s*组|高职|高专|职业院校/.test(row.edition));
    container.replaceChildren(element('h3','赛题与答案'));
    if(!rows.length) {
      container.append(element('p',contest.id==='lanqiao'?'尚未核实适用于交大本科生报名组别（大学A组或对应大学组）的公开题面。':'尚未核实可公开阅读的本届题面。','question-intro'));
      if(contest.officialUrl) container.append(sourceLink('查看赛事官方发布',contest.officialUrl));
      return;
    }
    const description=rows.length===1 ? rows[0].edition : '收录 '+rows.length+' 道赛题 · 核对至 2026 年 12 月 4 日';
    const intro=element('p',description,'question-intro');
    const button=element('button','查看题目与答案','question-open');
    button.type='button'; button.setAttribute('aria-haspopup','dialog'); button.setAttribute('aria-controls','questionDialog');
    button.addEventListener('click',()=>{
      displayedContest=contest.id;
      dialog.querySelector('#questionDialogTitle').textContent=contest.name;
      body.replaceChildren(...rows.map(questionCard));
      dialog.showModal();
      body.scrollTop=0;
      close.focus({preventScroll:true});
    });
    container.append(intro,button);
  }
  window.JingtuQuestions={mount};
})();

