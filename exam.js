// Pure exam and study rules. Loaded by the offline app and by the Node tests.
(function (root) {
  'use strict';

  // id | stem zh | stem en | zh ~ en ~ reasoning (key first) | ...three alternatives
  // IDs and storage indices are stable. Display order is randomized per attempt.
  function parseBank(sources) {
    const seen = new Set();
    const items = [];
    for (const source of sources) {
      for (const line of source.split('\n')) {
        if (!line.trim() || line.startsWith('#')) continue;
        const [id, stemZh, stemEn, ...fields] = line.trim().split('|');
        const match = /^([123][A-D]\d)-([ABCT]|S[a-h])([1-9]\d*)$/.exec(id);
        const opts = fields.map(o => o.split('~'));
        if (!match || seen.has(id) || !stemZh || !stemEn || opts.length !== 4 ||
            opts.some(o => o.length !== 3 || o.some(v => !v.trim()))) {
          throw new Error('题目格式错误 ' + id);
        }
        seen.add(id);
        const [, topicId, code] = match;
        const extra = code[0] === 'S';
        // Avoid revealing the key in the unshuffled notebook.
        const answer = (Number(match[3]) + topicId.charCodeAt(1) + Number(topicId[2]) + code.charCodeAt(0) + (extra?code.charCodeAt(1):0)) % 4;
        const explanationZh = opts[0][2];
        opts.unshift(...opts.splice(4 - answer));
        items.push({
          id, topicId, stemZh, stemEn, answer, explanationZh,
          ...(extra ? {objectiveId:topicId+code[1],supplement:true,difficulty:2} : {form:code}),
          options: opts.map(([zh, en]) => ({ zh, en })),
          whyWrongZh: opts.map(o => o[2]),
        });
      }
    }
    return items;
  }

  // Hamilton apportionment minimizes the rounding error for a fixed length.
  function quotas(part, size) {
    const rows = part.sections.map(s => ({
      id: s.id, n: Math.floor(s.weight * size / 100), rest: s.weight * size % 100
    }));
    const left = size - rows.reduce((sum, r) => sum + r.n, 0);
    rows.slice().sort((a, b) => b.rest - a.rest).slice(0, left).forEach(r => r.n++);
    return rows;
  }

  const forms = ['A','B','C'];
  const modeName = { A: '模拟卷 A', B: '模拟卷 B', C: '模拟卷 C', T: '考点诊断', quick: '50 题练习', sprint:'限时短测', archive:'旧版计时记录' };
  const isPractice = mode => mode === 'quick' || mode === 'sprint';
  function paperSize(part,mode) {
    if (mode === 'T') return part.topicIds.length;
    if (mode === 'sprint') return 25;
    if (mode === 'quick') return Math.round(part.questions*.4);
    return part.questions;
  }
  function paper(C, part, mode) {
    const p = C.PART_MAP[part];
    if (!p || mode==='archive' || !Object.hasOwn(modeName,mode)) throw new Error('无此试卷');
    const full = forms.includes(mode);
    const size = paperSize(p,mode);
    const ids = [];
    if (isPractice(mode)) {
      for (const {id, n} of quotas(p, size)) {
        const pool = C.shuffle(C.SECTION_MAP[id].questionIds);
        const priority = qid => {
          const prev=C.state.qStats[qid];
          const exposed=prev?.attempts || C.state.exposed[qid];
          return (exposed ? prev?.lastCorrect && !prev.uncertain ? 10 : 5 : 0) - C.Q_MAP[qid].difficulty;
        };
        const used=new Map();
        // Short practice should sample different decisions in a section, even
        // if several hard questions happen to share a learning objective.
        for(let i=0;i<n;i++) {
          const score=qid=>priority(qid)+Math.min(2,(used.get(C.Q_MAP[qid].topicId)||0)*.8);
          const best=pool.reduce((a,b)=>score(a)<=score(b)?a:b);
          const topic=C.Q_MAP[best].topicId;
          used.set(topic,(used.get(topic)||0)+1);
          ids.push(best);
          pool.splice(pool.indexOf(best),1);
        }
      }
    } else {
      for (const q of C.QUESTIONS) if (q.part === part && q.form === mode) ids.push(q.id);
    }
    if (ids.length !== size || new Set(ids).size !== size) throw new Error('试卷题数异常，请联网刷新题库');
    const fresh = ids.filter(id => !C.state.exposed[id] && !C.state.qStats[id]?.attempts);
    const totalSec = Math.round(size * 60 * p.minutes / p.questions);
    return { part, mode, full, size, totalSec, fresh, qids: C.shuffle(ids) };
  }

  // Map back to source indices before recording. Replaying a report uses its saved permutation.
  const canonical = [0, 1, 2, 3];
  function shuffled(q, shuffle) {
    return shuffle(canonical.slice());
  }
  function isOrder(v) {
    return Array.isArray(v) && v.length === 4 && canonical.every(x => v.includes(x));
  }
  function display(q, order = canonical) {
    return {
      ...q, answer: order.indexOf(q.answer),
      options: order.map(i => q.options[i]),
      whyWrongZh: order.map(i => q.whyWrongZh[i]),
      ...(q.whyWrongEn?{whyWrongEn:order.map(i=>q.whyWrongEn[i])}:{}),
    };
  }
  function remaining(s, now) {
    return Math.max(0, Math.min(s.leftSec, Math.ceil((s.startedAt + s.totalSec * 1000 - now) / 1000)));
  }

  function summarize(s, lookup) {
    const bySection = {}, byTopic = {};
    let correct = 0, unanswered = 0, doubts = 0, freshRight = 0;
    const fresh = new Set(s.fresh);
    s.qids.forEach((qid,i) => {
      const q = lookup[qid];
      const answer = s.answers[i];
      const ok = answer === q.answer;
      if (ok) correct++;
      if (ok && fresh.has(qid)) freshRight++;
      if (answer == null) unanswered++;
      if (s.doubts[i] && ok) doubts++;
      for (const [map,key] of [[bySection,q.sectionId], [byTopic,q.topicId]]) {
        const r = map[key] ||= { correct: 0, total: 0, uncertain: 0, sec: 0 };
        r.total++;
        if (ok) r.correct++;
        if (ok && s.doubts[i]) r.uncertain++;
        r.sec += s.spent[i] || 0;
      }
    });
    return {
      part: s.part, mode: s.mode, total: s.qids.length, correct, unanswered, doubts,
      rawPct: Math.round(100 * correct / s.qids.length), freshRight, freshTotal: fresh.size,
      secSpent: s.totalSec - s.leftSec, bySection, byTopic,
    };
  }


  // The clock follows the order of first selections, even when a learner skips
  // a question or changes their answer later. Older reports have no timeline.
  function paceRows(r) {
    const log=r?.detail?.picks, answers=r?.detail?.answers;
    if (!Array.isArray(log) || !answers || !Number.isFinite(r.secSpent) ||
        log.length!==Object.keys(answers).length || log.length!==r.total-r.unanswered) return [];
    const done=new Set(), rows=[];
    const step=r.total>=40 ? 25 : 10;
    let last=0,previous=0;
    for(const pair of log){
      if(!Array.isArray(pair)) return [];
      const [i,elapsed]=pair;
      if (!Number.isInteger(i) || i<0 || i>=r.total || done.has(i) || answers[i]==null ||
          !Number.isInteger(elapsed) || elapsed<last || elapsed>r.secSpent) return [];
      done.add(i);
      last=elapsed;
      const n=done.size;
      if(n%step===0 || n===log.length){
        rows.push({n,elapsed,split:elapsed-previous,delta:elapsed-n*72});
        previous=elapsed;
      }
    }
    return rows;
  }

  const languages={bilingual:'中英对照', zh:'中文', en:'English', mixed:'曾切换语言'};
  function languageLabel(code) {
    return Object.hasOwn(languages,code) ? languages[code] : '';
  }
  // Exclude repeats and mixed sessions from comparisons. A paired comparison
  // shows observations, never a preferred exam language or a pass prediction.
  function languageTrials(history,part) {
    const rows={zh:[],en:[]};
    for (const r of history) {
      if (r.mode!=='sprint' || !Object.hasOwn(rows,r.language) || r.part!==part ||
          r.total!==25 || r.freshTotal!==25 || !r.detail || r.unanswered!==0 ||
          !Number.isInteger(r.doubts) || r.doubts<0 || r.doubts>r.correct ||
          !Number.isInteger(r.secSpent) || r.secSpent<0 || r.secSpent>1800) continue;
      if(rows[r.language].length<3) rows[r.language].push(r);
    }
    return Object.entries(rows).map(([lang,sessions])=>{
      const count=sessions.length,total=25*count;
      const right=sessions.reduce((a,r)=>a+r.correct-r.doubts,0);
      const avg=count? Math.round(sessions.reduce((a,r)=>a+r.secSpent,0)/total):0;
      return {lang,count,total,right,avg};
    });
  }
  // A repeated answer cannot replace fresh evidence on a different example.
  // The study target is a coaching rule, not an estimate of passing probability.
  const foundationTarget = 3;
  const transferTarget = 2;
  function priorities(C, part) {
    return C.PART_MAP[part].topicIds.map(tid => {
      const t = C.TOPIC_MAP[tid];
      const all = t.questionIds.concat(t.testIds);
      const stats = all.map(id => C.state.qStats[id]).filter(Boolean);
      const base = t.questionIds.map(id=>C.state.qStats[id]).filter(x=>x?.attempts);
      const count = stats.filter(s => s.attempts > 0).length;
      const misses = stats.filter(s => s.lastCorrect === false && s.lastAns !== -1).length;
      const skipped = stats.filter(s => s.lastAns === -1).length;
      const doubtful = stats.filter(s => s.lastCorrect && s.uncertain).length;
      const lastGap = Math.max(0,...stats.map(s => s.gapAt || (s.lastCorrect === false || s.uncertain ? s.lastAt : 0) || 0));
      const freshChecks = base.filter(s=>s.firstAt>lastGap && s.firstCorrect && !s.firstUnsure && !s.firstSeen).length;
      const unseen = t.questionIds.filter(id=>!C.state.qStats[id]?.attempts && !C.state.exposed[id]).length;
      const needsBase = base.length < Math.min(foundationTarget,t.questionIds.length);
      const needsTransfer = !!lastGap && freshChecks < transferTarget;
      const open = !!(misses || doubtful || skipped);
      const needsWork = needsBase || open || needsTransfer;
      const weight = t.sectionWeight / C.SECTION_MAP[t.sectionId].topics.length;
      const risk = (misses + skipped + .7*doubtful + 1) / (count + skipped + 2);
      const score = weight * (risk + (open ? .85 : 0) + (needsBase ? .45 : 0) + (needsTransfer ? .6 : 0));
      return {t,count,misses,skipped,doubtful,weight,score,base:base.length,
        unseen,lastGap,freshChecks,open,needsBase,needsTransfer,needsWork};
    }).sort((a,b) => Number(b.needsWork)-Number(a.needsWork) ||
      Number(!!b.unseen)-Number(!!a.unseen) || b.score-a.score);
  }

  // A day of reading should have matching, bounded practice. Previously seen
  // questions count for coverage here, independently of the stricter mastery test.
  function assignments(C,part,topicIds){
    const rows=[];
    for(const id of new Set(topicIds)) {
      const t=C.TOPIC_MAP[id];
      if(!t || t.part!==part) continue;
      const unused=t.questionIds.filter(qid=>!C.state.qStats[qid]?.attempts);
      const missing=t.objectiveIds.filter(key=>!C.OBJECTIVES[key].base.some(qid=>C.state.qStats[qid]?.attempts));
      const needed=Math.max(missing.length,Math.min(foundationTarget,t.questionIds.length)-(t.questionIds.length-unused.length));
      rows.push({id,unused,missing,needed});
    }
    return rows;
  }
  function lessonSet(C,part,topicIds,limit=15) {
    const rows=assignments(C,part,topicIds);
    const pool=ids=>C.shuffle(ids).sort((a,b)=>Number(!!C.state.exposed[a])-Number(!!C.state.exposed[b]));
    const groups=rows.map(row=>{
      const ids=C.shuffle(row.missing).map(key=>pool(C.OBJECTIVES[key].base)[0]);
      const extra=pool(row.unused.filter(id=>!ids.includes(id)));
      return [...ids,...extra].slice(0,row.needed);
    });
    const set=[];
    while(set.length<limit && groups.some(g=>g.length)) {
      for(const g of groups) if(g.length && set.length<limit) set.push(g.shift());
    }
    if(set.length || !rows.length) return C.shuffle(set);
    return drill(C,part,rows.map(t=>t.id),Math.min(10,limit));
  }

  function drill(C, part, targetIds, size=12, exclude=[]) {
    const targets = targetIds?.length ? new Set(targetIds) : null;
    const skip = new Set(exclude);
    const ranks = priorities(C, part).filter(({t})=>!targets || targets.has(t.id));
    // Start with fresh examples. If that pool runs out, fill from earlier
    // mistakes and only then from familiar material. Never mix in exam IDs.
    const bins = [[],[],[]];
    for (const {t} of ranks) {
      const groups = [[],[],[]];
      const ids = C.shuffle(t.questionIds.filter(id=>!skip.has(id)));
      ids.sort((a,b)=>C.Q_MAP[b].difficulty - C.Q_MAP[a].difficulty);
      for (const id of ids) {
        const s=C.state.qStats[id];
        const fresh = !s?.attempts && !C.state.exposed[id];
        groups[fresh ? 0 : (!s?.lastCorrect || s.uncertain ? 1 : 2)].push(id);
      }
      groups.forEach((g,i)=>{ if(g.length) bins[i].push(g); });
    }
    const result=[];
    for (const pool of bins) {
      while(result.length<size && pool.length) {
        const groups=pool.splice(0,5);
        while(result.length<size && groups.some(g=>g.length)){
          for(const g of groups) if(g.length && result.length<size) result.push(g.shift());
        }
      }
    }
    return C.shuffle(result);
  }

  // Count additional confident correct answers needed, allowing one answer
  // to contribute to both the section and overall targets. Skips are a
  // separate condition since filling a blank need not improve the score.
  function targets(p,r) {
    if (!r || !forms.includes(r.mode) || r.part!==p.part || r.total!==p.questions ||
        !Number.isInteger(r.doubts) || r.doubts<0 || r.doubts>r.correct ||
        !Number.isInteger(r.unanswered) || r.unanswered<0 || r.unanswered>r.total-r.correct) return null;
    const bySection={}, confident=r.correct-r.doubts;
    let floorGap=0, sum=0;
    for (const {id,n} of quotas(p,p.questions)){
      const a=r.bySection?.[id];
      if(a?.total!==n || !Number.isInteger(a.correct) || !Number.isInteger(a.uncertain) ||
          a.uncertain<0 || a.uncertain>a.correct || a.correct>n)return null;
      const right=a.correct-a.uncertain;
      const target=Math.ceil(7*n/10), gap=Math.max(0,target-right);
      bySection[id]={right,total:n,target,gap};
      sum+=right;
      floorGap+=gap;
    }
    if(sum!==confident)return null;
    const overall=Math.ceil(4*r.total/5);
    const overallGap=Math.max(0,overall-confident);
    const gap=Math.max(floorGap,overallGap);
    return {bySection,overall,confident,overallGap,floorGap,gap,met:!gap && !r.unanswered && r.freshTotal===r.total};
  }
  const reached=(p,r)=>!!targets(p,r)?.met;

  // Preserve v1 summaries and the first independent achievement for each
  // paper, even after a long run of short or repeated practice tests.
  function history(records, limit=Infinity) {
    const keep = new Map(), first = new Map();
    for(const r of Array.isArray(records) ? records : []) {
      if(!r || typeof r.id!=='string' || !r.id || ![1,2,3].includes(r.part) ||
        !Number.isInteger(r.total) || r.total<=0 || !Number.isInteger(r.correct) ||
        r.correct<0 || r.correct>r.total) continue;
      if(!keep.has(r.id) || (!keep.get(r.id).detail && r.detail)) keep.set(r.id,r);
    }
    const rows=[...keep.values()].sort((a,b)=>String(b.id).localeCompare(String(a.id), 'en', {numeric:true}));
    for(const r of rows) if(r.detail && (r.mode==='T' || forms.includes(r.mode))) first.set(r.part+r.mode,r.id);
    let retained=0;
    return rows.filter(r=>!r.detail || retained++ < limit || first.get(r.part+r.mode)===r.id);
  }

  const api = { parseBank, quotas, forms, modeName, paperSize, isPractice, paper, shuffled, display, isOrder, remaining, summarize,
    foundationTarget, transferTarget, priorities, assignments, lessonSet, drill, targets, reached, history,
    paceRows, languageLabel, languageTrials };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Exam = api;
})(globalThis);
