// Never reload the learner's current question, draft or notes on activation.
(function(){
  'use strict';
  const el=document.getElementById('offline-state');
  if(!el)return;
  if(window.StudyCloud?.hosted){el.hidden=true;return;}
  const page=document.querySelector('meta[name="cisa-build"]')?.content;
  function show(message,status,version=''){
    el.textContent=message;
    el.dataset.status=status;
    el.dataset.revision=version;
    el.title=version?'离线版本 '+version:message;
    document.querySelectorAll('[data-copy-offline]').forEach(out=>out.textContent=message);
  }
  if(location.protocol==='file:'){show('本机离线版','local');return;}
  if(!('serviceWorker' in navigator)||!window.isSecureContext){
    show('此环境未能安装离线版','unsupported');return;
  }

  let request=0;
  function check(reg,repair=false){
    const sw=reg.active;
    if(!sw||sw.state!=='activated'||reg.waiting||reg.installing)return;
    const channel=new MessageChannel(),number=++request;
    const stop=setTimeout(()=>{
      channel.port1.close();
      if(number===request&&sw===reg.active&&!reg.installing&&!reg.waiting){
        show('未能确认离线版，联网后请再检查','incomplete');
      }
    },15000);
    channel.port1.onmessage=e=>{
      clearTimeout(stop);channel.port1.close();
      if(number!==request||sw!==reg.active)return;
      const {complete,assets,revision,build}=e.data;
      if(!complete){
        try{localStorage.removeItem('cisa_pwa_cached_v1');}catch{}
        show('离线资料未齐，联网后请重新检查','incomplete');return;
      }
      const current=page===build&&[...document.querySelectorAll('script[src][integrity],link[href][integrity]')].every(tag=>{
        const url=new URL(tag.src||tag.href);
        const id=url.href.slice(reg.scope.length).split('?')[0];
        return assets?.[id]===tag.integrity;
      });
      show(!current?'有更新，重新载入后生效':navigator.onLine?'离线版已就绪':'正在离线学习',current?'ready':'update',revision);
      try{localStorage.setItem('cisa_pwa_cached_v1','1');}catch{}
    };
    sw.postMessage({type:'CISA_CHECK_OFFLINE',repair},[channel.port2]);
  }
  async function init(){
    try{
      const fromOffline=!navigator.onLine;
      const scope=new URL('./',location.href).href;
      const installed=async()=>{
        const registration=await navigator.serviceWorker.getRegistration(scope);
        if(registration?.scope===scope&&registration.active)return registration;
      };
      let reg;
      try{
        if(!navigator.onLine)reg=await installed();
        if(!reg)reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      }catch(error){
        // An existing local installation still works without a network.
        reg=await installed();
        if(!reg)throw error;
      }
      const watched=new WeakSet(),activated=new WeakSet();
      let updating=false,queued=false;
      // A connection may come back while a previous installation is still
      // running. Coalesce network changes and check once more after it ends.
      function refresh(){
        if(!queued||updating||!navigator.onLine||reg.waiting||reg.installing||reg.active?.state!=='activated')return;
        queued=false;
        updating=true;
        el.setAttribute('aria-busy','true');
        reg.update().catch(()=>{}).finally(()=>{
          updating=false;el.removeAttribute('aria-busy');refresh();
        });
      }
      // Registration can resolve in any of these states during the upgrade
      // from the single-file app. Observe the actual lifecycle, never issue
      // duplicate updates or address an installation check to the old worker.
      function inspect(repair=false){
        for(const sw of [reg.installing,reg.waiting,reg.active]){
          if(!sw||watched.has(sw))continue;
          watched.add(sw);
          sw.addEventListener('statechange',()=>inspect());
        }
        const waiting=reg.waiting;
        if(waiting&&waiting.state==='installed'&&!activated.has(waiting)){
          activated.add(waiting);
          waiting.postMessage({type:'CISA_ACTIVATE'});
        }
        if(reg.installing||waiting){
          show(reg.active?'正在更新离线版':'正在保存离线版','installing');
          return;
        }
        if(!reg.active){
          show('离线资料未齐，联网后请重新检查','incomplete');return;
        }
        if(reg.active.state==='activated'){
          check(reg,repair);
          refresh();
        }
      }
      const update=event=>{
        if(!updating||event?.type==='online')queued=true;
        inspect(navigator.onLine);
      };
      reg.addEventListener('updatefound',()=>inspect());
      navigator.serviceWorker.addEventListener('controllerchange',()=>inspect());
      window.addEventListener('online',update);
      window.addEventListener('offline',()=>inspect());
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
      // A connection may have returned before register() resolved.
      if(!fromOffline&&(reg.installing||reg.waiting))inspect(navigator.onLine);
      else update();
      el.onclick=()=>{
        if(el.dataset.status==='update'&&!window.CISA?.hasActiveStudySession())location.reload();
        else{
          update();
          window.CISA?.toast(el.title||'正在检查离线版');
        }
      };
    }catch{
      show('离线版未能安装，联网后重试','unavailable');
      el.onclick=()=>init();
    }
  }
  window.addEventListener('load',init);
})();
