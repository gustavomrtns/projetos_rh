/* Each adapter owns only its module's records and uses the existing render/save paths. */
(function(w,d){
  'use strict';
  const T=w.GTTestData,id=d.body.dataset.unifiedModule;if(!T||!id)return;
  const people=w.PortfolioDemo.copyPeople(),date='2026-12-03',stamp=date+'T12:00:00.000Z';
  const tagged=rows=>T.tagged(id,rows),add=(rows,samples,key)=>T.merge(rows,tagged(samples),key),drop=rows=>T.remove(id,rows);
  const count=rows=>rows.filter(r=>r._gtTestData===id).length;
  const report=(name,title,result)=>'<div class="phdr"><div class="phdr-title">'+title+'</div></div><div class="pbody"><h2>'+name+'</h2><p>Data: 03/12/2026</p><p>'+result+'</p><p>Responsável: Equipe de Gestão de Pessoas</p></div>';
  if(id==='onboarding'){
    const refresh=()=>{salvarBase();renderCollabList();popularGerarSelect();atualizarSetoresDash();renderDash();};
    T.register(id,{count:()=>count(colaboradores),insert(){
      colaboradores=add(colaboradores,people.map((p,i)=>({id:-100-i,colaborador:p.nome,matricula:'GT-'+(101+i),setor:p.setor,cargo:p.cargo,contato:p.email,datainicio:p.admissao,unidade:p.unidade,integracao:'sim',condutor:'Equipe de Pessoas',st_envio:'Enviado',st_assinatura:i<3?'Assinado':'Pendente',st_uniglobo:'Cadastrado',st_cursos:i<3?'Realizados completamente':'Em andamento',parecer_data:date,parecer_obs:'Acompanhamento da integração e validação das etapas.',salvo_em:stamp})));refresh();
    },remove(){const ids=colaboradores.filter(r=>r._gtTestData===id).map(r=>r.id);colaboradores=drop(colaboradores);ids.forEach(key=>delete termosMap[key]);if(editIndex>=colaboradores.length)editIndex=-1;refresh();}});
  }else if(id==='avaliacao-clt'){
    const refresh=()=>{renderHistoricoCLT();renderDashboardCLT();};
    T.register(id,{count:()=>count(carregarHistoricoCLT()),insert(){salvarHistoricoCLT(add(carregarHistoricoCLT(),people.slice(0,3).map((p,i)=>({id:-200-i,nome:p.nome,cargo:p.cargo,praca:p.unidade,setor:p.setor,data:date,resultado:['Aprovado','Com ressalvas','Não aprovado'][i],resultadoCls:['aprovado','ressalvas','reprovado'][i],pct:[90,65,40][i],salvoEm:stamp,html:report(p.nome,'Parecer de período de experiência',['Efetivação recomendada.','Acompanhamento do plano de desenvolvimento.','Revisão dos requisitos da posição.'][i])}))));refresh();},remove(){salvarHistoricoCLT(drop(carregarHistoricoCLT()));refresh();}});
  }else if(id==='avaliacao-pj'){
    const refresh=()=>{reconstruirPjsDoHistorico();renderHistoricoPJ();renderDashboardPJ();};
    T.register(id,{count:()=>count(carregarHistoricoPJ()),insert(){salvarHistoricoPJ(add(carregarHistoricoPJ(),['Comunicação','Tecnologia','Projetos'].map((area,i)=>({id:-300-i,empresa:area+' Serviços',cnpj:'',representante:people[i].nome,praca:people[i].unidade,setor:area,segmentacao:'servicos',notas:[5,4,4,5,4,5],nomeAvaliador:'Equipe de Pessoas',dataAvaliacao:date,dataCiencia:date,resultadoPct:[94,80,65][i]+'%',resultadoTag:'Avaliação concluída',salvoEm:stamp}))));refresh();},remove(){salvarHistoricoPJ(drop(carregarHistoricoPJ()));refresh();}});
  }else if(id==='tempo-casa'){
    const refresh=()=>{save();renderPainel();renderColaboradores();renderEnvios();};
    T.register(id,{count:()=>count(DB.colaboradores)+count(DB.envios),insert(){DB.colaboradores=add(DB.colaboradores,seedDB().colaboradores.map((p,i)=>({...p,id:-400-i})));refresh();},remove(){DB.colaboradores=drop(DB.colaboradores);DB.envios=drop(DB.envios);refresh();}});
  }else if(id==='desligamento'){
    const refresh=()=>{salvarBase();renderDash();};
    T.register(id,{count:()=>count(respostas),insert(){respostas=add(respostas,people.slice(0,3).map((p,i)=>({id:-500-i,nome:p.nome,matricula:'GT-'+(101+i),setor:p.setor,data_desligamento:date,email_colaborador:p.email,tempo_empresa:'1 a 2 anos',motivo_tipo:i===0?'empresa':'pediu',soube_motivo:'sim',motivos_empresa:i===0?['Reestruturação']:[],motivos_pediu:i?['Nova oportunidade']:[],pediu_porque:i?'Novo projeto profissional.':'',nome_superior:'Gestão da unidade',av_superior:{imparcialidade:'bom',comunicacao:'bom',postura:'otimo',relacionamento_equipe:'otimo',coleguismo:'bom',reconhecimento:'regular'},av_ambiente:{elementos_5s:'bom',ferramentas:'bom',relacionamento_equipe:'otimo',relacionamento_superior:'bom'},recebeu_feedback:'sim',indicaria:'sim',desenvolveu:'sim',voltaria:'sim',chegada:'anuncio',sugestoes:'Ampliar os encontros de desenvolvimento.',enviado_em:stamp})));refresh();},remove(){respostas=drop(respostas);refresh();}});
  }else if(id==='engajamento'){
    const refresh=()=>{salvarTudo();renderPesquisa();renderRespostas();renderDashboard();renderHomePublic();};
    T.register(id,{count:()=>count(blocos)+count(perguntas)+count(respostas),insert(){
      const oldB=blocos,oldP=perguntas;seedDefaults();
      const sampleB=tagged(blocos),sampleP=tagged(perguntas);
      blocos=T.merge(oldB,sampleB);perguntas=T.merge(oldP,sampleP);
      respostas=add(respostas,criarRespostasFicticias());refresh();
    },remove(){
      respostas=drop(respostas);
      const referenced=new Set(respostas.flatMap(r=>Object.keys(r.valores||{})));
      perguntas=perguntas.filter(p=>p._gtTestData!==id||referenced.has(p.id));
      perguntas.forEach(p=>{if(referenced.has(p.id))delete p._gtTestData;});
      const usedBlocks=new Set(perguntas.map(p=>p.blocoId));
      blocos=blocos.filter(b=>b._gtTestData!==id||usedBlocks.has(b.id));
      blocos.forEach(b=>{if(usedBlocks.has(b.id))delete b._gtTestData;});
      blocoSelecionadoId=blocos[0]?.id||null;refresh();
    }});
  }else if(id==='riscos'){
    const refresh=async()=>{await salvarDados();renderTudoAdmin();};
    T.register(id,{count:()=>count(RESPOSTAS)+count(ACOES),async insert(){
      const samples=people.slice(0,3).map((p,i)=>({id:'GT-TEST-RISCO-'+i,dataEnvioISO:date,dataEnvio:'03/12/2026',horaEnvio:'08:00',praca:p.unidade,setor:p.setor,gestor:p.nome,cargo:p.cargo,email:p.email,dataPreenchimento:date,status:'Respondido'}));
      RESPOSTAS=add(RESPOSTAS,samples);
      ACOES=T.merge(ACOES,tagged(samples.map((r,i)=>({idAcao:r.id+'-org',idResposta:r.id,dimKey:'org',dimNome:'Organização do Trabalho',nota:3.2,classificacao:'medio',objetivo:'Organizar demandas e melhorar a distribuição do trabalho.',acaoProposta:'Revisar prioridades com a equipe.',comoRealizada:'Reunião semanal de acompanhamento.',prioridade:['Alta','Média','Baixa'][i],areaApoio:'RH',responsavel:r.gestor,prazoInicio:date,prazoConclusao:'2027-02-28',status:['pendente','em_andamento','concluida'][i]}))),'idAcao');await refresh();
    },async remove(){ACOES=drop(ACOES);const refs=new Set(ACOES.map(a=>a.idResposta));RESPOSTAS=RESPOSTAS.filter(r=>r._gtTestData!==id||refs.has(r.id));RESPOSTAS.forEach(r=>{if(refs.has(r.id))delete r._gtTestData;});await refresh();}});
  }else if(id==='treinamentos'){
    const refresh=()=>{salvarBase();salvarTurmas();popularSelects();popularDatalists();renderLista();renderFluxoLista();renderDash();renderTurmas();calcMensuracao();};
    T.register(id,{count:()=>[treinamentos,impactos,questionarios,inscricoes,turmas].reduce((n,a)=>n+count(a),0),insert(){
      treinamentos=add(treinamentos,['Integração e Cultura','Comunicação e Colaboração','Desenvolvimento de Lideranças'].map((nome,i)=>({id:-600-i,nome,modalidade:'Presencial',categoria:i?'Desenvolvimento':'Onboarding',inicio:date,termino:'2026-12-10',carga:'4',facilitador:'Equipe de Pessoas',publico:'Todas as unidades',participantes:'5',descricao:'Desenvolvimento das competências da equipe.',responsavel:people[2].nome,st_treinamento:['Concluído','Em andamento','Planejado'][i],st_comunicacao:'Enviado',st_material:'Pronto',st_certificado:i?'Não emitido':'Emitido',st_avaliacao:i?'Pendente':'Avaliado',realizados:i?'':'5',conclusao_real:i?'':date,fluxo_obs:''})));
      const index=treinamentos.findIndex(t=>t.id===-600);
      questionarios=add(questionarios,[{id:-650,treino_idx:String(index),treino_nome:treinamentos[index].nome,titulo:'Aproveitamento da integração',perguntas:[{id:'gt-q1',texto:'Qual prática fortalece a integração?',opcoes:['Compartilhar os fluxos e os contatos de apoio.','Concentrar todas as informações em uma pessoa.'],correta:0}],salvo_em:stamp}]);
      impactos=add(impactos,[{id:-660,treino_idx:String(index),treino_nome:treinamentos[index].nome,questionario_id:-650,nome:people[0].nome,setor:people[0].setor,avaliador:people[2].nome,data:date,respostas:{'gt-q1':{idx:0,pct:100}},comentario:'Conteúdo aplicado na rotina.',score:100,salvo_em:stamp}]);
      inscricoes=add(inscricoes,people.map((p,i)=>({id:-680-i,treinoId:String(treinamentos[index].id),nome:p.nome,matricula:'GT-'+(101+i),cargo:p.cargo,setor:p.setor,unidade:p.unidade,email:p.email,presenca:i<4,data:stamp})));
      turmas=add(turmas,[{id:-670,data:date,qtd:5,desc:'Integração e Cultura'}]);refresh();
    },remove(){
      impactos=drop(impactos);questionarios=drop(questionarios);inscricoes=drop(inscricoes);turmas=drop(turmas);
      const old=treinamentos,required=new Set([...impactos,...questionarios].map(r=>old[Number(r.treino_idx)]?.id));
      inscricoes.forEach(r=>required.add(r.treinoId));
      treinamentos=treinamentos.filter(t=>t._gtTestData!==id||required.has(t.id));
      treinamentos.forEach(t=>{if(required.has(t.id))delete t._gtTestData;});
      [...impactos,...questionarios].forEach(r=>{const oldId=old[Number(r.treino_idx)]?.id;r.treino_idx=String(treinamentos.findIndex(t=>t.id===oldId));});
      ['fluxo-select','impacto-treino-sel'].forEach(key=>{const el=d.getElementById(key);if(el)el.value='';});refresh();
    }});
  }else if(id==='checklist-5s'){
    const refresh=()=>{salvarAgendamentos();renderPainel();renderHistoricoAuditorias();};
    T.register(id,{count:()=>count(carregarAuditorias())+count(agendamentos),insert(){
      const audits=people.slice(0,2).map((p,i)=>{const checks={};SS.forEach(s=>s.itens.forEach((item,j)=>checks['s'+s.id+'_i'+j]=j%5===i?'nok':'ok'));const values=Object.values(checks);return{id:-700-i,salvoEm:stamp,area:p.setor,resp:p.nome,data:date,turno:'Manhã',conformidade:Math.round(SS.reduce((total,s)=>total+Math.round(s.itens.filter((_,j)=>checks['s'+s.id+'_i'+j]==='ok').length/s.itens.length*100),0)/SS.length),state:{checks,notas:{s1:'Organização dos itens de uso diário.'}}};});
      salvarAuditorias(add(carregarAuditorias(),audits));
      agendamentos=add(agendamentos,[{id:-710,area:'Gestão de Pessoas',responsavel:people[2].nome,data:'2026-12-10',turno:'Tarde',status:'pendente'}]);refresh();
    },remove(){salvarAuditorias(drop(carregarAuditorias()));agendamentos=drop(agendamentos);refresh();}});
  }
})(window,document);
