// A four-function practice keypad. Inputs live only for the current question.
(function(root) {
  'use strict';
  const symbols={'+':'+','-':'−','*':'×','/':'÷'};
  const number=x=>String(+x.toPrecision(13));
  const empty=()=>({text:'0',trace:'',op:'',stored:0,fresh:true,error:''});
  function input(state,key) {
    let s={...state};
    if (key==='clear') return empty();
    const digit=/^\d$/.test(key);
    if(s.error){
      if(!digit && key!=='.' && key!=='back') return s;
      s=empty();
    }
    if(digit || key==='.'){
      if (s.fresh || s.text.includes('e')) {
        s.text='0';
        if(!s.op) s.trace='';
      }
      if (digit) {
        if (s.text.replace(/\D/g,'').length>=13) return s;
        s.text=s.text.replace(/^(-?)0$/,'$1')+key;
      } else if (!s.text.includes('.')) s.text+='.';
      s.fresh=false;
      return s;
    }
    if(key==='back'){
      if(s.fresh || s.text.includes('e')) return s;
      s.text=s.text.slice(0,-1);
      if(!s.text || s.text==='-') s.text='0';
      return s;
    }
    if(key==='sign'){
      if (s.fresh && s.op) s.text='0';
      if (!s.op) s.trace='';
      s.text=s.text.startsWith('-') ? s.text.slice(1) : '-'+s.text;
      s.fresh=false;
      return s;
    }
    if(key==='%'){
      if(s.fresh && s.op) return s;
      if(!s.op) s.trace=s.text+' ÷ 100 =';
      s.text=number(Number(s.text)/100);
      // Pending binary operations need an operand, not a replacement operator.
      s.fresh=!s.op;
      return s;
    }
    if (key!=='=' && !Object.hasOwn(symbols,key)) return s;
    if (s.op && !s.fresh) {
      const a=s.stored,b=Number(s.text);
      s.trace=number(a)+' '+symbols[s.op]+' '+s.text+' =';
      if (s.op==='/' && b===0) return {...empty(),error:'不能除以零',trace:s.trace};
      const result=s.op==='+'?a+b:s.op==='-'?a-b:s.op==='*'?a*b:a/b;
      if(!Number.isFinite(result)) return {...empty(),error:'超出范围'};
      s.text=number(result);
      s.op='';
      s.fresh=true;
    }
    if(key!=='='){
      s.stored=Number(s.text);
      s.op=key;
      s.trace=number(s.stored)+' '+symbols[key];
      s.fresh=true;
    }
    return s;
  }

  const keys=['clear','sign','%','back','7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+'];
  const names={clear:'AC',sign:'±','%':'÷100',back:'⌫',...symbols};
  const titles={clear:'清空',sign:'正负切换','%':'除以一百',back:'退格','=':'计算结果'};
  const states=new WeakMap();
  function markup(){
    return `<details class="keypad" id="keypad">
      <summary title="键盘 K 展开或收起，Esc 收起">
        <svg aria-hidden="true" width="15" height="17" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <rect x="1.5" y="1" width="13" height="16" rx="2"/><path d="M4.5 5h7M5 9h.1M8 9h.1M11 9h.1M5 13h.1M8 13h.1M11 13h.1"/>
        </svg> 计算器
      </summary>
      <div class="pad-panel">
        <div class="pad-screen"><small></small><output aria-live="polite">0</output></div>
        <div class="pad-grid">${keys.map(key=>`<button type="button" class="btn" data-calc="${key}" aria-label="${titles[key]||names[key]||key}">${names[key]||key}</button>`).join('')}</div>
        <div class="row between"><small>逐步运算 · K 开关</small><button class="btn sm ghost" data-fold>收起</button></div>
      </div>
    </details>`;
  }
  function bind(el,session) {
    const box=el.querySelector('#keypad');
    if(!box) return;
    const prev=states.get(session);
    const current=prev?.index===session.idx ? prev : {index:session.idx,value:empty()};
    states.set(session,current);
    const output=box.querySelector('output'),trace=box.querySelector('.pad-screen small');
    function show() {
      const s=current.value;
      output.textContent=s.error||s.text;
      output.classList.toggle('long',output.textContent.length>13);
      trace.textContent=s.trace;
    }
    show();
    box.addEventListener('toggle',()=>{
      if(box.open) box.querySelector('.pad-panel').scrollIntoView({block:'nearest'});
    });
    box.addEventListener('pointerdown',()=>{ delete box.dataset.typing; });
    box.querySelectorAll('[data-calc]').forEach(b=>b.onclick=()=>{
      current.value=input(current.value,b.dataset.calc);
      show();
    });
    box.querySelector('[data-fold]').onclick=()=>{
      box.open=false;
      box.querySelector('summary').focus({preventScroll:true});
    };
  }
  function keyboard(event) {
    const box=document.getElementById('keypad');
    if (!box) return false;
    const key=event.key;
    if(key.toLowerCase()==='k' || (key==='Escape' && box.open)){
      event.preventDefault();
      box.open=!box.open;
      box.querySelector('summary').focus({preventScroll:true});
      return true;
    }
    if(!box.open) return false;
    if (key==='Tab') delete box.dataset.typing;
    if(key==='Enter' && !box.dataset.typing && box.contains(event.target) && event.target.matches('button,summary')) return true;
    const code=({Enter:'=',Backspace:'back',Delete:'clear',',':'.'})[key] || key;
    if(keys.includes(code)){
      event.preventDefault();
      box.dataset.typing='1';
      box.querySelector(`[data-calc="${code}"]`).click();
    }
    return true;
  }
  const api={empty,input,markup,bind,keyboard};
  if(typeof module!=='undefined') module.exports=api;
  else root.PracticeCalculator=api;
})(globalThis);
