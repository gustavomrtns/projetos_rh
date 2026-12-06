import {useState} from 'react';
import {useParams,useNavigate} from 'react-router-dom';
import {assessmentSession,errMsg} from '../lib/api';
export default function ImportResult(){const {receipt=''}=useParams(),navigate=useNavigate(),[error,setError]=useState('');return <section className="card p-6"><h2 className="text-2xl">Receber avaliação preenchida</h2><p className="my-4">Adicione as respostas recebidas ao painel para consultar os resultados e preparar a devolutiva.</p><button className="btn btn-primary" onClick={()=>{try{const id=assessmentSession.importReceipt(receipt);navigate('/admin/avaliacoes/'+id+'/resultado');}catch(e){setError(errMsg(e));}}}>Adicionar resultado ao painel</button>{error&&<p role="alert">{error}</p>}</section>;}
