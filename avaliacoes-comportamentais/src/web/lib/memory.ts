import disc from '../../shared/instruments/disc-v1.json';
import sab from '../../shared/instruments/sabotadores-v1.json';
import { scoreInstrument, isValidValue } from '../../shared/engine';
import type { ApplicationRow, CreateApplicationInput, InstrumentDef } from '../../shared/types';

export class ApiError extends Error {constructor(public status:number,public data:any){super(data?.message??data?.error??`Erro ${status}`);}}
export type App=ApplicationRow&{answers:Record<number,number>;nonce:string;verified:boolean;_gtTestData?:string};
export const defs=[disc,sab] as InstrumentDef[];
const copy=<T,>(x:T):T=>JSON.parse(JSON.stringify(x));
const iso=()=>new Date().toISOString();
const encode=(data:unknown)=>btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=(text:string)=>JSON.parse(decodeURIComponent(escape(atob(text.replace(/-/g,'+').replace(/_/g,'/')))));
const fail=(message:string,status=422,data:any={})=>{throw new ApiError(status,{message,...data});};
export class AssessmentStore {
  apps:App[]=[];
  events:any[]=[];
  settings={defaultDeadlineHours:168,retentionMonths:24};
  constructor(public base=''){}
  audit(action:string,id:string|null=null){this.events.unshift({id:this.events.length+1,at:iso(),actorType:'admin',actor:'Equipe de Pessoas',action,entityType:'application',entityId:id});}
  row(app:App):ApplicationRow{
    const n=this.questions(app).length,answered=Object.keys(app.answers).length;
    return {...copy(app),status:['pendente','em_andamento'].includes(app.storedStatus)&&Date.parse(app.expiresAt)<Date.now()?'expirada':app.storedStatus,answeredCount:answered,totalCount:n,progress:n?Math.round(answered/n*100):0};
  }
  rekey(a:App,id:string){const previous=a.id;a.id=id;this.events.forEach(e=>{if(e.entityId===previous)e.entityId=id;});}
  find(id:string){const a=this.apps.find(a=>a.id===id);if(!a)fail('Avaliação não encontrada.',404);return a!;}
  questions(app:App){return app.instruments.flatMap(i=>defs.find(d=>d.code===i.code)!.items.map(item=>({item,def:defs.find(d=>d.code===i.code)!}))).map(({item,def},index)=>({n:index+1,section:def.name,kind:def.itemKind,poles:item.poles??null,prompt:item.prompt??null,scale:def.scale.values,shared:def.scale.sharedDescriptors??null,labels:def.scale.labels??null,instrument:def.code,item:item.code}));}
  expiry(deadline:any){const hours:{[key:string]:number}={'24h':24,'48h':48,'72h':72,'7d':168};const value=deadline?.preset==='custom'?Date.parse(deadline.at):Date.now()+(hours[deadline?.preset]||this.settings.defaultDeadlineHours)*3600000;if(!Number.isFinite(value)||value<=Date.now())fail('Escolha um prazo futuro.');return new Date(value).toISOString();}
  create(body:CreateApplicationInput,previous:string|null=null){
    const errors:Record<string,string>={};
    if(!body.fullName?.trim()||body.fullName.length>160)errors.fullName='Informe o nome completo.';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email||''))errors.email='Informe um e-mail válido.';
    if(!body.job?.trim())errors.job='Informe a vaga ou finalidade.';
    const codes=body.instruments??['disc','sabotadores'];if(!codes.length||codes.some(c=>!defs.some(d=>d.code===c)))errors.instruments='Selecione os instrumentos.';
    if(Object.keys(errors).length)fail('Revise os campos.',422,{errors});
    const a:App={id:crypto.randomUUID(),participantName:body.fullName.trim(),participantEmail:body.email.trim().toLowerCase(),registration:body.registration||null,currentRole:body.currentRole||null,phone:body.phone||null,job:body.job,unit:body.unit||null,internalNotes:body.internalNotes||null,hrNotes:null,status:'pendente',storedStatus:'pendente',createdAt:iso(),expiresAt:this.expiry(body.deadline),startedAt:null,completedAt:null,archivedAt:null,feedbackReleasedAt:null,previousApplicationId:previous,answeredCount:0,totalCount:0,progress:0,instruments:defs.filter(d=>codes.includes(d.code)).map(d=>({code:d.code,name:d.name,shortName:d.shortName,version:d.version,completedAt:null})),isDemo:false,anonymized:false,answers:{},nonce:crypto.randomUUID(),verified:false};
    this.apps.unshift(a);this.audit(previous?'application_reapplied':'application_created',a.id);return this.created(a);
  }
  token(a:App){return encode({v:1,id:a.id,nonce:a.nonce,name:a.participantName,email:a.participantEmail,job:a.job,unit:a.unit,expires:a.expiresAt,codes:a.instruments.map(i=>i.code)});}
  created(a:App){const link=this.base+'#/avaliacao/'+this.token(a);return{application:this.row(a),link,expiresAt:a.expiresAt,message:`Olá, ${a.participantName}! Acesse sua avaliação para ${a.job}: ${link}`};}
  publicApp(token:string){
    let p:any;try{if(token.length>10000)throw 0;p=decode(token);}catch{fail('Link inválido.',404,{state:'invalid'});}
    if(p?.v!==1||!Array.isArray(p.codes)||!p.codes.length||p.codes.some((c:string)=>!defs.some(d=>d.code===c))||typeof p.id!=='string'||p.id.length>100||typeof p.nonce!=='string'||p.nonce.length>100||typeof p.name!=='string'||p.name.length>160||typeof p.email!=='string'||p.email.length>180||typeof p.job!=='string'||p.job.length>240||(p.unit!==null&&p.unit!==undefined&&(typeof p.unit!=='string'||p.unit.length>180))||!Number.isFinite(Date.parse(p.expires)))fail('Link inválido.',404,{state:'invalid'});
    let a=this.apps.find(x=>x.id===p.id);
    if(a&&a.nonce!==p.nonce)fail('Este link foi substituído.',410,{state:'revoked'});
    if(!a){
      const made=this.create({fullName:p.name,email:p.email,job:p.job,unit:p.unit,deadline:{preset:'7d'},instruments:p.codes});a=this.find(made.application.id);this.rekey(a,p.id);a.nonce=p.nonce;a.expiresAt=p.expires;
    }
    return a;
  }
  info(a:App){return{state:a.storedStatus==='concluida'?'completed':a.storedStatus==='cancelada'?'revoked':Date.parse(a.expiresAt)<Date.now()?'expired':'open',org:{name:'GT360°',unit:'Aquisição de Talentos'},expiresAt:a.expiresAt,participantName:a.participantName,job:a.job,resuming:a.storedStatus==='em_andamento',feedbackReleased:!!a.feedbackReleasedAt,totalQuestions:this.questions(a).length,instruments:a.instruments.map(i=>i.name)};}
  finish(a:App){
    const qs=this.questions(a);if(qs.some(q=>!isValidValue(defs.find(d=>d.code===q.instrument)!,a.answers[q.n])))fail('Responda todas as questões antes de enviar.');
    a.storedStatus='concluida';a.status='concluida';a.completedAt=iso();a.instruments.forEach(i=>i.completedAt=a.completedAt);this.audit('assessment_completed',a.id);
  }
  result(a:App){
    if(a.storedStatus!=='concluida')fail('O resultado estará disponível após a conclusão.',409);
    const qs=this.questions(a);
    return{application:this.row(a),instruments:a.instruments.map(i=>{const def=defs.find(d=>d.code===i.code)!;const answers=Object.fromEntries(qs.filter(q=>q.instrument===i.code).map(q=>[q.item,a.answers[q.n]]));return{code:def.code,name:def.name,shortName:def.shortName,version:def.version,source:def.source,contentLabels:def.contentLabels??null,scale:def.scale,threshold:def.scoring.threshold,intensityLabels:def.scoring.intensityLabels??null,intensityNoun:def.scoring.intensityNoun??null,scores:scoreInstrument(def,answers),content:def.content};})};
  }
  receipt(a:App){return this.base+'#/admin/receber/'+encode({v:1,token:this.token(a),answers:a.answers});}
  importReceipt(encoded:string){let r:any;try{if(encoded.length>40000)throw 0;r=decode(encoded);}catch{fail('Retorno inválido.');}if(r?.v!==1||typeof r.token!=='string'||!r.answers||typeof r.answers!=='object')fail('Retorno inválido.');const a=this.publicApp(r.token),qs=this.questions(a);const next:Record<number,number>={};for(const q of qs){const value=r.answers[q.n];if(!isValidValue(defs.find(d=>d.code===q.instrument)!,value))fail('O retorno contém respostas inválidas.');next[q.n]=value;}if(a.storedStatus==='concluida'){if(JSON.stringify(a.answers)!==JSON.stringify(next))fail('Esta avaliação já foi concluída.',409);return a.id;}a.answers=next;this.finish(a);return a.id;}
  list(p:URLSearchParams){return this.apps.map(a=>this.row(a)).filter(a=>!!a.archivedAt===(p.get('archived')==='1')).filter(a=>!p.get('q')||[a.participantName,a.participantEmail,a.registration,a.job].join(' ').toLocaleLowerCase().includes(p.get('q')!.toLocaleLowerCase())).filter(a=>!p.get('job')||a.job===p.get('job')).filter(a=>!p.get('unit')||a.unit===p.get('unit')).filter(a=>!p.get('status')||a.status===p.get('status')).filter(a=>!p.get('from')||a.createdAt.slice(0,10)>=p.get('from')!).filter(a=>!p.get('to')||a.createdAt.slice(0,10)<=p.get('to')!);}
  insertSamples(){
    ['Ana Ribeiro','Bruno Almeida','Camila Rocha'].forEach((name,i)=>{
      if(this.apps.some(a=>a.id==='gt-sample-assessment-'+i))return;
      const r=this.create({fullName:name,email:['ana','bruno','camila'][i]+'.teste@example.invalid',job:['Analista de Comunicação','Analista de Tecnologia','Analista de Gestão de Pessoas'][i],unit:'UNIDADE '+(i+1),deadline:{preset:'7d'},instruments:['disc','sabotadores']});const a=this.find(r.application.id);this.rekey(a,'gt-sample-assessment-'+i);a._gtTestData='avaliacoes-comportamentais';
      if(i<2){a.verified=true;a.startedAt=iso();a.storedStatus='em_andamento';this.questions(a).forEach(q=>{if(i===0||q.n<=8)a.answers[q.n]=q.scale[(q.n+i)%q.scale.length];});if(i===0)this.finish(a);}
    });
  }
  removeSamples(){const ids=new Set(this.apps.filter(a=>a._gtTestData).map(a=>a.id));this.apps=this.apps.filter(a=>!a._gtTestData);this.events=this.events.filter(e=>!ids.has(e.entityId));}
  async request(method:string,url:string,body:any={}){
    const u=new URL(url,'https://portfolio.invalid'),path=u.pathname,p=u.searchParams;
    if(path==='/api/admin/me')return{admin:{name:'Equipe de Pessoas',email:'pessoas@example.invalid'},org:{name:'GT360°',unit:'Aquisição de Talentos'}};
    if(path==='/api/admin/settings'){if(method==='PUT'){if(!Number.isFinite(body.defaultDeadlineHours)||body.defaultDeadlineHours<1||body.defaultDeadlineHours>8760||!Number.isFinite(body.retentionMonths)||body.retentionMonths<1||body.retentionMonths>120)fail('Revise os parâmetros.');this.settings=copy(body);this.audit('settings_updated');}return copy(this.settings);}
    if(path==='/api/admin/instruments')return{instruments:defs.map(d=>({...d,itemCount:d.items.length,factorCount:d.factors.length}))};
    if(path==='/api/admin/suggestions')return{jobs:[...new Set(this.apps.map(a=>a.job))],units:[...new Set(this.apps.map(a=>a.unit).filter(Boolean))],roles:[...new Set(this.apps.map(a=>a.currentRole).filter(Boolean))]};
    if(path==='/api/admin/audit')return{events:copy(this.events.slice(0,30))};
    if(path==='/api/admin/retention')return{months:this.settings.retentionMonths,candidates:this.apps.filter(a=>Date.parse(a.createdAt)<Date.now()-this.settings.retentionMonths*30*86400000).map(a=>({id:a.id,name:a.participantName,job:a.job,createdAt:a.createdAt}))};
    if(path==='/api/admin/overview'){const rows=this.apps.filter(a=>!a.archivedAt);return{total:rows.length,pendente:rows.filter(a=>this.row(a).status==='pendente').length,em_andamento:rows.filter(a=>this.row(a).status==='em_andamento').length,concluida:rows.filter(a=>a.storedStatus==='concluida').length};}
    if(path==='/api/admin/applications'){if(method==='POST')return this.create(body);const rows=this.list(p),offset=Math.max(0,Number(p.get('offset'))||0),limit=Math.min(100,Math.max(1,Number(p.get('limit'))||20));return{rows:rows.slice(offset,offset+limit),total:rows.length};}
    const admin=/^\/api\/admin\/applications\/([^/]+)(?:\/(.+))?$/.exec(path);
    if(admin){const a=this.find(admin[1]),action=admin[2];if(!action)return{application:this.row(a),history:this.apps.filter(b=>b.participantEmail===a.participantEmail&&b.id!==a.id).map(b=>this.row(b)),events:copy(this.events.filter(e=>e.entityId===a.id))};
      if(action==='result')return this.result(a);
      if(action==='link'){if(['concluida','cancelada'].includes(a.storedStatus))fail('Esta avaliação não possui link ativo.',409);return this.created(a);}
      if(action==='extend'){if(!['pendente','em_andamento'].includes(a.storedStatus))fail('Esta avaliação não pode ser prorrogada.',409);a.expiresAt=this.expiry(body);this.audit('deadline_extended',a.id);return{application:this.row(a)};}
      if(action==='revoke'){if(!['pendente','em_andamento'].includes(a.storedStatus))fail('Esta avaliação não pode ser revogada.',409);a.storedStatus='cancelada';this.audit('access_revoked',a.id);}
      else if(action==='new-link'){if(a.storedStatus==='concluida')fail('Avaliação já concluída.',409);a.nonce=crypto.randomUUID();a.storedStatus='pendente';a.verified=false;this.audit('link_regenerated',a.id);return this.created(a);}
      else if(action==='reapply')return this.create({fullName:a.participantName,email:a.participantEmail,job:a.job,unit:a.unit||'',instruments:a.instruments.map(i=>i.code),deadline:body.deadline},a.id);
      else if(action==='archive')a.archivedAt=iso();
      else if(action==='unarchive')a.archivedAt=null;
      else if(action==='notes')a.hrNotes=String(body.hrNotes||'').slice(0,6000);
      else if(action==='release-feedback'){if(a.storedStatus!=='concluida')fail('Conclua a avaliação antes de liberar a devolutiva.',409);a.feedbackReleasedAt=body.release?iso():null;}
      else if(action==='anonymize'){if(!body.confirm)fail('Confirme a anonimização.');a.participantName='Participante anonimizado';a.participantEmail=a.id+'@anonimizado.invalid';a.registration=a.currentRole=a.phone=a.internalNotes=a.hrNotes=null;a.anonymized=true;a.nonce=crypto.randomUUID();}
      else fail('Operação não encontrada.',404);
      this.audit(action,a.id);return{application:this.row(a),ok:true};
    }
    const pub=/^\/api\/p\/([^/]+)(?:\/(.+))?$/.exec(path);
    if(pub){const a=this.publicApp(decodeURIComponent(pub[1])),action=pub[2],info=this.info(a);if(!action)return info;
      if(action==='start'){if(info.state==='expired'||info.state==='revoked')fail('Acesso encerrado.',410,{state:info.state});if(String(body.email).trim().toLowerCase()!==a.participantEmail)fail('O e-mail não corresponde ao informado no convite.',422);if(info.state!=='completed'&&!body.acceptPrivacy)fail('Leia e confirme as orientações.');a.verified=true;if(info.state!=='completed'){a.startedAt=a.startedAt||iso();a.storedStatus='em_andamento';}return{ok:true};}
      if(!a.verified)fail('Confirme seu e-mail para continuar.',401);
      if(info.state==='expired'||info.state==='revoked')fail('Acesso encerrado.',410,{state:info.state});
      if(action==='session')return{questions:this.questions(a).map(({instrument,item,...q})=>q),answers:copy(a.answers)};
      if(action==='finish'){this.finish(a);return{ok:true};}
      const answer=/^answers\/(\d+)$/.exec(action||'');if(answer){if(a.storedStatus==='concluida')fail('Avaliação já concluída.',409);const n=Number(answer[1]),q=this.questions(a).find(q=>q.n===n);if(!q||!q.scale.includes(body.value))fail('Resposta inválida.');a.answers[n]=body.value;return{ok:true};}
    }
    fail('Operação não encontrada.',404);
  }
}
