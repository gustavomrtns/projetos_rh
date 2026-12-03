/* Module-scoped example data controls. No storage or network side effects. */
(function(w,d){
  'use strict';
  const adapters=new Map(), moduleId=d.body?.dataset.unifiedModule||(/\/headcount\//.test(location.pathname)?'headcount':/\/carreira\//.test(location.pathname)?'carreira':null);
  let busy=false, observer;
  const copy=value=>JSON.parse(JSON.stringify(value));
  const tagged=(module,rows)=>rows.map((row,index)=>({id:'gt-test-'+module+'-'+index,...copy(row),_gtTestData:module}));
  const merge=(current,samples,key='id')=>current.concat(samples.filter(sample=>!current.some(row=>String(row[key])===String(sample[key]))));
  const remove=(module,rows)=>rows.filter(row=>row._gtTestData!==module);
  function current(){return adapters.get(moduleId);}
  function state(){const a=current();return {module:moduleId,count:a?.count()||0,active:a?.active?a.active():!!a?.count(),busy};}
  function update(){
    const s=state();
    d.querySelectorAll('.gt-test-data').forEach(el=>{
      if(el.dataset.testCount!==String(s.count))el.dataset.testCount=String(s.count);
      if(el.dataset.testActive!==String(s.active))el.dataset.testActive=String(s.active);
      el.querySelectorAll('[data-test-action]').forEach(button=>{button.disabled=busy||(button.dataset.testAction==='remove'&&!s.active);});
    });
  }
  async function act(action){
    const a=current();if(!a||busy)return;
    busy=true;update();
    try{
      await a[action]();
      const status=d.querySelector('.gt-test-status');
      if(status)status.textContent=action==='insert'?'Dados de teste inseridos.':'Dados de teste removidos. Registros manuais preservados.';
      d.dispatchEvent(new CustomEvent('gt:test-data-changed',{detail:{module:moduleId,action}}));
    }catch(error){
      console.error('Não foi possível atualizar os dados de teste',error);
      const status=d.querySelector('.gt-test-status');if(status)status.textContent='Não foi possível atualizar a base. Tente novamente.';
    }finally{busy=false;update();}
  }
  function mount(){
    if(!current()||/^#(av=|responder|gestor|\/avaliacao\/)/.test(location.hash))return;
    let host=d.querySelector('.erp-unified-tools');
    if(!host){
      const head=d.querySelector('#process-shell .erp-unified-head');
      if(head){host=d.createElement('div');host.className='erp-unified-tools';head.append(host);}
    }
    if(!host){
      host=d.querySelector('body>header .topbar-right,body>header .header-actions,body>header');
    }
    if(!host)return;
    const existing=d.querySelector('.gt-test-data');
    if(existing){if(existing.parentElement!==host)host.append(existing);return;}
    const menu=d.createElement('details');menu.className='gt-test-data';menu.dataset.module=moduleId;
    const summary=d.createElement('summary');summary.textContent='Dados de teste';
    const panel=d.createElement('div');panel.className='gt-test-menu';
    [['insert','Inserir dados para teste'],['remove','Remover dados de teste']].forEach(([action,label])=>{
      const button=d.createElement('button');button.type='button';button.dataset.testAction=action;button.textContent=label;
      button.addEventListener('click',()=>act(action));panel.append(button);
    });
    const status=d.createElement('p');status.className='gt-test-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    panel.append(status);menu.append(summary,panel);host.append(menu);update();
  }
  function register(module,adapter){
    adapters.set(module,adapter);mount();
    if(!observer&&d.body){observer=new MutationObserver(()=>{mount();update();});observer.observe(d.body,{subtree:true,childList:true});}
  }
  function planning(module,adapter){
    const app=d.getElementById('app');
    const empty=d.createElement('section');empty.className='gt-test-empty-state panel';empty.setAttribute('aria-label','Base de dados');
    const title=d.createElement('h2');title.textContent='Comece pela base de dados';
    const p=d.createElement('p');p.textContent=module==='headcount'?'Insira a base para explorar o quadro, os custos e as movimentações.':'Insira a base para explorar os cargos, as trilhas e a sucessão.';
    const button=d.createElement('button');button.type='button';button.className='primary';button.textContent='Inserir dados para teste';button.addEventListener('click',()=>act('insert'));
    empty.append(title,p,button);app.prepend(empty);
    let active=false;
    const visibility=()=>{d.documentElement.classList.toggle('gt-test-empty',!active);empty.hidden=active;};
    register(module,{
      active:()=>active,count:()=>active?(adapter.count?.()||5):0,
      insert:async()=>{if(!active)await adapter.insert?.();active=true;visibility();},
      remove:async()=>{await adapter.remove?.();active=false;visibility();}
    });visibility();
  }
  d.addEventListener('click',event=>d.querySelectorAll('.gt-test-data[open]').forEach(menu=>{if(!menu.contains(event.target))menu.open=false;}));
  d.addEventListener('keydown',event=>{if(event.key==='Escape')d.querySelectorAll('.gt-test-data[open]').forEach(menu=>{menu.open=false;menu.querySelector('summary').focus();});});
  w.GTTestData={register,planning,state,act,tagged,merge,remove,copy};
})(window,document);
