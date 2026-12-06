import {useEffect,useState,Suspense} from 'react';
import {NavLink,Outlet,useLocation,useNavigate} from 'react-router-dom';
import {MeProvider} from './shared';
const NAV=[{to:'/admin',label:'Dashboard',end:true},{to:'/admin/avaliacoes',label:'Aplicações',end:false},{to:'/admin/configuracoes',label:'Configurações',end:false}];
export default function AdminLayout(){
 const [version,setVersion]=useState(0),location=useLocation(),navigate=useNavigate();
 useEffect(()=>{window.GTModuleBoot?.ready();const refresh=(event:Event)=>{setVersion(v=>v+1);if((event as CustomEvent).detail?.action==='remove'&&location.pathname.includes('/resultado'))navigate('/admin');};document.addEventListener('gt:test-data-changed',refresh);return()=>document.removeEventListener('gt:test-data-changed',refresh);},[location.pathname,navigate]);
 return <MeProvider me={{admin:{name:'Equipe de Pessoas',email:'pessoas@example.invalid'},org:{name:'GT360°',unit:'Aquisição de Talentos'}}}>
  <div className="assessment-workspace">
   <section className="erp-unified-shell" aria-label="Navegação do módulo">
    <div className="erp-unified-head"><div className="erp-unified-text"><div className="erp-unified-caption">GT360° / Aquisição de Talentos</div><h1 className="erp-unified-title">Avaliações Comportamentais</h1><p className="erp-unified-subtitle">Aplicações, acompanhamento, resultados e devolutivas.</p></div><div className="erp-unified-tools"><a className="assessment-portfolio-link" href="../../../#projetos">Voltar ao portfólio</a></div></div>
    <nav className="erp-unified-tabs" aria-label="Etapas e seções de Avaliações Comportamentais">{NAV.map(n=><NavLink key={n.to} to={n.to} end={n.end} className={({isActive})=>'erp-unified-tab'+(isActive?' active':'')}>{n.label}</NavLink>)}</nav>
   </section>
   <main id="conteudo" tabIndex={-1}><div id="assessment-content" key={version}><Suspense fallback={<p role="status">Abrindo seção…</p>}><Outlet /></Suspense></div></main>
  </div>
 </MeProvider>;
}
