// Text only. Question IDs, answer indices, links, input values and user backups stay untouched.
window.StudyLanguage = (() => {
  'use strict';
  let script = /^zh-(CN|SG|Hans)/i.test(navigator.language) ? 'cn' : 'hk';
  try {
    const saved = localStorage.getItem('cia_script');
    if (['hk','cn','outline'].includes(saved)) script = saved;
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
  // This optional display uses whole expressions from the Traditional
  // syllabus. Include context where 确认 is a verb. Do not replace single
  // ambiguous words such as 业务, 确认, 接受, 目标 or 任务 in isolation.
  const vocabulary={
    '全球内部审计准则':'全球內部稽核準則','内部审计师':'內部稽核人員','内部审计人员':'內部稽核人員',
    '内部审计职能':'內部稽核職能','内部审计章程':'內部稽核規程','内审章程':'內部稽核規程',
    '审计章程':'稽核規程','内部审计授权':'內部稽核權責','内审授权':'內部稽核權責',
    '审计授权':'稽核權責','首席审计执行官':'稽核長','高级管理层':'管理高層',
    '高级管理人员':'高階管理人員','内部审计业务':'內部稽核專案','审计业务':'稽核專案',
    '审计项目':'稽核專案','内部审计':'內部稽核','外部审计':'外部審計',
    '审计师':'稽核人員','审计员':'稽核人員','内部审计战略':'內部稽核策略',
    '内审战略':'內部稽核策略','审计战略':'稽核策略','内部审计计划':'內部稽核計畫',
    '审计计划':'稽核計畫','内审计划':'內部稽核計畫','内审职能':'內部稽核職能',
    '内审部门':'內部稽核部門','内审人员':'內部稽核人員','内审团队':'內部稽核團隊',
    '内审':'內部稽核','审计总体':'稽核體系','审计周期':'稽核周期',
    '审计工作底稿':'稽核工作底稿','审计报告':'稽核報告','审计小组':'稽核小組',
    '审计团队':'稽核團隊','审计范围限制':'查核範圍限制','审计程序':'稽核程序',
    '审计委员会':'審計委員會','审计组':'稽核小組','审计目标':'稽核目標',
    '审计证据':'稽核證據','审计经理':'稽核經理','审计发现':'稽核發現',
    '审计结论':'稽核結論','审计督导':'稽核督導','确认服务提供者':'確信服務提供者',
    '确认提供者':'確信服務提供者','确认提供方':'確信服務提供者','确认服务':'確信服務',
    '确认业务':'確信專案','确认审计':'確信專案','确认结论':'確信結論',
    '提供确认':'提供確信','合理保证':'合理確信','有限保证':'有限確信',
    '确认和咨询':'確信和諮詢','确认与咨询':'確信與諮詢','确认及咨询':'確信及諮詢',
    '咨询服务':'諮詢服務','咨询业务':'諮詢專案','三道线模型':'三道模型',
    '利益相关者':'利害關係人','利益相关方':'利害關係人','应有的职业审慎':'專業上應有之注意',
    '职业审慎':'專業上應有之注意','职业怀疑态度':'專業上應有之懷疑','职业怀疑':'專業上應有之懷疑',
    '职业勇气':'專業勇氣','持续职业发展':'持續專業發展','熟悉度偏见':'熟悉度偏誤',
    '自我复核偏差':'自我評估偏誤','批判性思维':'批判性思考','披露':'揭露',
    '信息安全':'資訊安全','信息技术':'資訊科技','信息所有权':'資訊擁有權',
    '数据隐私':'資料隱私','保密性':'機密性','外包':'委外',
    '风险偏好':'風險胃納','风险容忍度':'風險容忍程度','风险管理框架':'風險管理架構',
    '合规风险':'遵循風險','战略风险':'策略風險','运营风险':'營運風險',
    '内部控制框架':'內部控制架構','职责分离':'權責分立','检查性控制':'偵測性控制',
    '侦察性控制':'偵測性控制','侦查性控制':'偵測性控制','发现性控制':'偵測性控制',
    '纠正性控制':'矯正性控制','举报热线':'吹哨者專線','舞弊警号':'紅旗警訊',
    '舞弊红旗':'舞弊紅旗警訊','专题要求':'主題要求','业务目标和范围':'專案目標和範圍',
    '业务目标与范围':'專案目標與範圍','业务工作方案':'專案工作程式','审计工作方案':'稽核工作程式',
    '业务督导人员':'專案督導主管','业务督导':'專案督導','业务结论':'專案結論',
    '业务发现':'專案發現','评价标准':'評估標準','评价准据':'評估標準',
    '被审查活动':'受查活動','被审计活动':'受查活動','被审计单位':'受查單位',
    '网络安全':'網路安全','业务连续性':'營運持續','业务影响分析':'營運衝擊分析',
    '灾难恢复':'災害復原','远程审计':'遠端稽核','敏捷审计':'敏捷式稽核',
    '整合审计':'整合式稽核','运行有效性':'作業有效性','穿行测试':'走穿測試',
    '检查清单':'檢核表','人工智能':'人工智慧','仪表盘':'儀表板',
    '异常检测':'異常偵測','文本分析':'文字分析','嵌入式审计模块':'嵌入式稽核模組',
    '分析性复核':'分析性複核','质量保证与改进程序':'品質確信與改進計畫','质量保证和改进程序':'品質確信與改進計畫',
    '外部质量评估':'外部品質評估','内部质量评估':'內部品質評估','外部质量评价':'外部品質評估',
    '内部质量评价':'內部品質評估','质量评估':'品質評估','最终业务沟通':'專案結果的最終溝通',
    '结束会议':'結案會議','行动计划':'行動計畫','评级量表':'評等量表',
    '风险接受':'風險承受','升级报告':'向上呈報','后续跟进':'後續追蹤',
    '已确认业务未遵循':'已確認專案未遵循','确认服务合法':'確認服務合法','确认服务保障':'確認服務保障',
    '确认审计范围已满足':'確認稽核範圍已滿足','确认审计目标完成':'確認稽核目標完成','并确认结论获':'並確認結論獲',
    '收入确认':'收入認列','被审计总体':'受查母體','所审计业务部门':'受查業務部門',
    '内部审计项目':'內部稽核專案','内部审计总体':'內部稽核體系','提供确认业务':'提供確信專案',
    '应有职业审慎':'專業上應有之注意','三道防线模型':'三道模型','适当的职业审慎':'專業上應有之注意',
    '专业判断':'專業上應有之判斷','处方性分析':'規範分析','规范性分析':'規範分析',
    '描述性分析':'描述性分析','预测性分析':'預測分析','外部审计师':'外部審計師',
    '审计人员':'稽核人員','审计职能':'稽核職能','组织文化':'組織文化',
    '信息系统':'資訊系統','合约合规审计':'契約遵循稽核','合同合规审计':'契約遵循稽核'
  };
  const phrases=new RegExp(Object.keys(vocabulary).sort((a,b)=>b.length-a.length).join('|'),'g');
  // 天后 is also a name, so the converter leaves "30 天后" as it is.
  const days=s=>s.replace(/([\d十幾數] ?)天后/g,'$1天後');
  function text(value, mode=script) {
    if (mode==='cn' || !han.test(value) || !window.OpenCC) return value;
    toHK ||= OpenCC.Converter({from:'cn',to:'hk'});
    if(mode!=='outline')return days(toHK(value));
    let result='',i=0;
    for(const m of value.matchAll(phrases)){
      result+=toHK(value.slice(i,m.index))+vocabulary[m[0]];
      i=m.index+m[0].length;
    }
    return result+toHK(value.slice(i));
  }
  // Restore from the literal text node, never from a lossy back-conversion.
  // Do not touch input values, IDs, grading keys or candidate records.
  function convert(node) {
    if (!node || !han.test(node.nodeValue)) return;
    const old = original.get(node);
    const prev = old && node.nodeValue===old.display ? old : null;
    const mode = script!=='outline' || node.parentElement?.closest('[data-question-text]') ? script : 'hk';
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
        ${[['hk','繁體中文'],['outline','繁體 · 考綱用詞'],['cn','简体中文']].map(([key,name])=>
          `<button data-script="${key}" aria-pressed="${script===key}" class="btn ${script===key?'primary':''}">${name}</button>`).join('')}
      </div>
      <p class="muted" data-script="fixed">${text('例如，内部审计如何评价风险偏好？')}</p>
      <p class="faint">考纲用词模式会把部分中文题干及选项换成繁体考纲常用词。解析仍用通用译法。题目由本站编写，繁简字形由 OpenCC 转换。</p>
      <div class="row"><button class="btn" id="lang-close">完成</button></div>`);
    root.querySelectorAll('[data-language]').forEach(b => b.onclick = () => {
      C.state.settings.lang = b.dataset.language;
      C.touchSettings(); C.saveState(); C.applyLangButtons();
      C.rerender({preserveScroll:true}); dialog(C);
    });
    root.querySelectorAll('button[data-script]').forEach(b => b.onclick = () => {
      script = b.dataset.script;
      try { localStorage.setItem('cia_script', b.dataset.script); } catch {}
      apply();
      dialog(C);
    });
    root.querySelector('#lang-close').onclick = C.closeModal;
  }
  return {query, fold, text, dialog, init, get script(){return script;}};
})();
