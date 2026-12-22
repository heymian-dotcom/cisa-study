// Text only. Question IDs, answer indices, links, input values and user backups stay untouched.
window.StudyLanguage = (() => {
  'use strict';
  let script = /^zh-(CN|SG|Hans)/i.test(navigator.language) ? 'cn' : 'hk';
  try {
    const saved = localStorage.getItem('cisa_script');
    if (['hk','cn'].includes(saved)) script = saved;
  } catch {}
  const original = new WeakMap();
  let toHK, toCN;
  const han = /[\u3400-\u9fff]/;
  function fold(value) {
    const raw = value.trim().toLowerCase();
    if (!han.test(raw) || !window.OpenCC) return raw;
    toCN ||= OpenCC.Converter({ from: 'hk', to: 'cn' });
    return toCN(raw);
  }
  const query=value=>StudyTerms.common(fold(value));
  const labels = ['placeholder','title','aria-label','alt'];
  // The converter splits some words in the wrong place, for example 只有 after
  // 是. Each rule names the wrong form, the right one, and the text before or
  // after which the first form is correct. No lookbehind: older iPhones reject it.
  const swaps=[
    ['隻','只',/[一二兩三四五六七八九十百幾\d] ?$/],
    ['髮','發'],
    ['錶','表',/[電水鐘手氣煤]$/],
    ['蔘','參'],['釦','扣'],['箇','個'],['嚐','嘗'],['齣','出',null,/^[戲劇]/],
    ['併','並',/[合兼一歸吞]$/,/^(購|吞|案|入|發(?![給出佈布送揮放起生]))/],
    ['籤','簽',/[標價書抽]$/],
    ['迴','回',null,/^[避路轉旋廊響]/],
    ['嚮','向',null,/^[往導]/],
    ['里','裏',/[公英海千萬鄰]$/,/^程/],
    ['云','雲',/云$/,/^云/],
    ['后','後',/[皇天王太影歌]$/],
    ['采','採',null,/^(?![用購取集納訪樣證摘])/],
    ['係統','系統',/關$/],
    ['制作','製作',/[控限強抑]$/],
  ].map(([from,to,before,after])=>s=>s.includes(from)?s.replace(new RegExp(from,'g'),(m,i)=>
    before?.test(s.slice(Math.max(0,i-2),i))||after?.test(s.slice(i+from.length))?m:to):s);
  const words=[
    [/([\d十幾數] ?)天后/g,'$1天後'],[/關係統(?![計一])/g,'關系統'],[/繫統/g,'系統'],[/沖突/g,'衝突'],[/曆史/g,'歷史'],[/變幹/g,'變乾'],
    [/準許/g,'准許'],[/準不準(?=把|設備)/g,'准不准'],[/不準(?=把|的連接|重用|下載|批准|員工|數據出|交給|再修改|接入|改動)/g,'不准'],
    [/籤(?=[署名字訂約])/g,'簽'],[/制造/g,'製造'],[/複制/g,'複製'],[/征收/g,'徵收'],[/余(?=[額下數])/g,'餘'],[/占用/g,'佔用'],[/侷限/g,'局限'],[/松耦合/g,'鬆耦合'],[/越松/g,'越鬆'],
    [/舍入/g,'捨入'],[/發布(?!局)/g,'發佈'],[/([寫説說表證註聲])明瞭/g,'$1明了'],[/盡(?=快|量|早)/g,'儘'],
    [/頭發(?![生現展放給布佈出送票起])/g,'頭髮'],[/理發(?=[店師廊])/g,'理髮'],[/染發/g,'染髮'],
    [/后期/g,'後期'],[/麪(?=[容向價對積部談試臨])/g,'面'],[/控製造成/g,'控制造成'],[/自制(?=的|表|工具|程)/g,'自製'],[/摺合/g,'折合'],[/几(?=[周週天個年次小分十百乎])/g,'幾'],[/鍊/g,'鏈'],[/台風/g,'颱風'],[/借此/g,'藉此'],[/覆制/g,'複製'],[/重復/g,'重複'],[/櫃台/g,'櫃枱'],[/([^聯串並]|^)聯系(?!統)/g,'$1聯繫'],[/並聯系(?!統)/g,'並聯繫'],
    [/([^恢修回康反報收])復制(?!度)/g,'$1複製'],[/([^恢修回康反報])復(?=[核雜審測印查評])/g,'$1複'],
    [/([^符組結融整綜聯集配適混場吻契複聚切])合並/g,'$1合併'],
  ];
  function tidy(s){
    for(const swap of swaps)s=swap(s);
    for(const [from,to] of words)s=s.replace(from,to);
    return s;
  }
  function text(value, mode=script) {
    if (mode==='cn' || !han.test(value) || !window.OpenCC) return value;
    toHK ||= OpenCC.Converter({from:'cn',to:'hk'});
    return tidy(toHK(value));
  }
  // Restore from the literal text node, never from a lossy back-conversion.
  // Do not touch input values, IDs, grading keys or candidate records.
  function convert(node) {
    if (!node || !han.test(node.nodeValue)) return;
    const old = original.get(node);
    const prev = old && node.nodeValue===old.display ? old : null;
    const mode = script;
    if (prev?.mode===mode) return;
    const cn=prev?.cn ?? node.nodeValue;
    const display=text(cn,mode);
    if (mode==='cn') original.delete(node);
    else original.set(node,{cn,display,mode});
    if(node.nodeValue!==display) node.nodeValue=display;
  }
  function translate(node) {
    if (node.nodeType === 3) {
      if (!node.parentElement?.matches('script,style,textarea,[data-script]')) convert(node);
    } else if (node.nodeType === 1 && !node.matches('script,style,[data-script]')) {
      for (const key of labels) convert(node.getAttributeNode(key));
      if (node.tagName !== 'TEXTAREA') node.childNodes.forEach(translate);
    }
  }
  function apply() {
    document.documentElement.lang = script==='cn'?'zh-CN':'zh-HK';
    translate(document.body);
    translate(document.querySelector('title'));
  }
  function init() {
    apply();
    new MutationObserver(changes => {
      if (script==='cn') return;
      for (const change of changes) {
        // Text marked as fixed stays as it is, also when it arrives later.
        const at = change.target.nodeType === 1 ? change.target : change.target.parentElement;
        if (at?.closest('[data-script]')) continue;
        if (change.type === 'characterData') translate(change.target);
        else if (change.type === 'attributes') convert(change.target.getAttributeNode(change.attributeName));
        else change.addedNodes.forEach(translate);
      }
    }).observe(document.body, { childList:true, subtree:true, characterData:true, attributeFilter:labels });
  }
  function dialog(C) {
    const root = C.openModal(`
      <h3>阅读与答题语言</h3>
      <p class="muted">切换语言不会改变答案和计时。</p>
      <div class="row" style="justify-content:start">
        ${[['zh','中文'], ['bilingual','中英对照'], ['en','English']].map(([k,v]) =>
          `<button class="btn ${k === C.state.settings.lang ? 'primary' : ''}" data-language="${k}" aria-pressed="${k===C.state.settings.lang}">${v}</button>`).join('')}
      </div>
      <p class="muted">中文显示（本机）</p>
      <div class="row" style="justify-content:start">
        ${[['hk','繁體中文'],['cn','简体中文']].map(([key,name])=>
          `<button data-script="${key}" aria-pressed="${script===key}" class="btn ${script===key?'primary':''}">${name}</button>`).join('')}
      </div>
      <p class="muted" data-script="fixed">${text('例如，审计师怎样评价访问控制？')}</p>
      <p class="muted">日文对照</p>
      <div class="row" style="justify-content:start">
        ${[[true,'显示'],[false,'隐藏']].map(([k,v])=>
          `<button class="btn ${StudyJapanese.on(C)===k?'primary':''}" data-japanese="${k}" aria-pressed="${StudyJapanese.on(C)===k}">${v}</button>`).join('')}
      </div>
      <p class="faint">精讲和解析会附上日文术语，整卷考试中不显示。题目由本站编写，繁简字形由 OpenCC 转换。两地译名不同的术语，可在「两岸三地译名」查到。</p>
      <div class="row"><button class="btn" id="lang-close">完成</button></div>`);
    root.querySelectorAll('[data-language]').forEach(b => b.onclick = () => {
      C.state.settings.lang = b.dataset.language;
      C.touchSettings(); C.saveState(); C.applyLangButtons();
      C.rerender({preserveScroll:true}); dialog(C);
    });
    root.querySelectorAll('[data-japanese]').forEach(b=>b.onclick=()=>{
      if(b.dataset.japanese==='true')delete C.state.settings.ja;else C.state.settings.ja=false;
      C.touchSettings();C.saveState();C.rerender({preserveScroll:true});dialog(C);
    });
    root.querySelectorAll('button[data-script]').forEach(b => b.onclick = () => {
      script = b.dataset.script;
      try { localStorage.setItem('cisa_script', b.dataset.script); } catch {}
      apply();
      dialog(C);
    });
    root.querySelector('#lang-close').onclick = C.closeModal;
  }
  return {query, fold, text, dialog, init, get script(){return script;}};
})();
