import { AssessmentStore, ApiError, defs } from './memory';
export { ApiError };
const moduleURL=new URL(location.href);moduleURL.hash='';moduleURL.search='';
let owner:any=window;
try{if(window.top?.location.origin===location.origin)owner=window.top;else if(window.opener?.location.origin===location.origin)owner=window.opener.top;}catch{}
owner.__portfolioDemoRoot=owner.__portfolioDemoRoot||{state:{},history:{}};
const store:AssessmentStore=owner.__portfolioDemoRoot.assessmentStore||(owner.__portfolioDemoRoot.assessmentStore=new AssessmentStore(moduleURL.href));
store.base=moduleURL.href;
const request=<T,>(method:string,url:string,body?:unknown)=>store.request(method,url,body).then(data=>data as T);
export const api={get:<T,>(u:string)=>request<T>('GET',u),post:<T,>(u:string,b?:unknown)=>request<T>('POST',u,b),put:<T,>(u:string,b?:unknown)=>request<T>('PUT',u,b),patch:<T,>(u:string,b?:unknown)=>request<T>('PATCH',u,b)};
export const assessmentSession=store;
window.GTTestData?.register('avaliacoes-comportamentais',{count:()=>store.apps.filter(a=>a._gtTestData).length,insert:()=>store.insertSamples(),remove:()=>store.removeSamples()});

async function report(id:string,participant:boolean){
  const {Pdf,M,A4,C}=await import('./pdf-kit');
  const app=store.find(id),result=store.result(app);
  const base=new URL('.',moduleURL).href.replace(/\/$/,'');
  const pdf=await Pdf.create({ASSETS:{fetch:(r:Request)=>fetch(r)}},base,participant?'Resumo da avaliação':'Relatório de avaliação comportamental');
  pdf.addPage();pdf.header(participant?'Resumo da avaliação':'Avaliação comportamental',app.participantName,'GT360° / AQUISIÇÃO DE TALENTOS');
  pdf.para('Vaga: '+app.job,M,A4.w-2*M,{gap:8});
  for(const instrument of result.instruments){
    pdf.h2(instrument.name);
    for(const factor of instrument.scores!.factors){
      pdf.para(factor.letter+' · '+factor.name+': '+factor.score.toFixed(1).replace('.',','),M,A4.w-2*M,{font:pdf.fonts.bold,gap:5});
      if(!participant){const content=instrument.content[factor.code];const text=content?.general||content?.tendencies||'';if(text)pdf.para(text,M,A4.w-2*M,{gap:8});}
    }
  }
  if(!participant&&app.hrNotes){pdf.h2('Observações do RH');pdf.para(app.hrNotes,M,A4.w-2*M);}
  pdf.h2('Critérios de leitura');pdf.para('Inventário de autopercepção. A pontuação descreve as respostas informadas e não constitui diagnóstico, laudo psicológico ou decisão de contratação. Considere as entrevistas e as demais etapas do processo.',M,A4.w-2*M,{color:C.mute});
  return new Blob([new Uint8Array(await pdf.finish()).buffer],{type:'application/pdf'});
}
export async function download(url:string,name:string){
  let blob:Blob;
  const u=new URL(url,'https://portfolio.invalid');
  if(u.pathname.endsWith('export.csv')){
    const rows=store.list(u.searchParams),cell=(v:unknown)=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
    blob=new Blob(['\ufeff'+[['Nome','E-mail','Vaga','Unidade','Status','Progresso'],...rows.map(a=>[a.participantName,a.participantEmail,a.job,a.unit,a.status,a.progress])].map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  }else{
    const pub=/\/api\/p\/([^/]+)\/report\.pdf$/.exec(u.pathname),admin=/\/api\/admin\/applications\/([^/]+)\/(report(?:-participante)?\.pdf)$/.exec(u.pathname);
    if(pub){const a=store.publicApp(decodeURIComponent(pub[1]));if(!a.verified||!a.feedbackReleasedAt)throw new ApiError(403,{message:'A devolutiva ainda não foi liberada.'});blob=await report(a.id,true);}
    else if(admin)blob=await report(admin[1],admin[2].includes('participante'));
    else throw new ApiError(404,{message:'Arquivo não encontrado.'});
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
export function errMsg(e:unknown){return e instanceof Error?e.message:'Não foi possível concluir a operação.';}
