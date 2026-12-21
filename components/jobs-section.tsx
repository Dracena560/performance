'use client';
import { useEffect,useRef,useState } from 'react';
import { Briefcase,ChevronDown,FileText,Pencil,Plus,Trash2,Upload } from 'lucide-react';
import { addJobFile,removeJob,removeJobFile,saveJob } from '@/app/job-actions';
import { maxJobFileBytes,sectionsToText,sortJobs,textToSections,upsertJob,type Job } from '@/lib/jobs';

const br=(date:string)=>date.split('-').reverse().join('/');
const money=(value:number,currency:string)=>new Intl.NumberFormat(currency==='BRL'?'pt-BR':'en-GB',{style:'currency',currency,maximumFractionDigits:0}).format(value);
const kb=(size:number)=>size>=1048576?`${(size/1048576).toFixed(1)} MB`:`${Math.max(1,Math.round(size/1024))} KB`;
const empty=():Job=>({id:crypto.randomUUID(),employer:'',role:'',band:'',start:'',end:'',salary:null,currency:'GBP',hours:'',place:'',issued:'',sections:[],notes:'',files:[]});

function JobForm({job,busy,onSave,onCancel}:{job:Job;busy:boolean;onSave:(job:Job)=>void;onCancel:()=>void}){
 const [value,setValue]=useState(job),[terms,setTerms]=useState(sectionsToText(job.sections));
 const field=(key:'employer'|'role'|'band'|'start'|'end'|'issued'|'hours'|'place',label:string,type='text')=><label>{label}<input type={type} required={key==='employer'} value={value[key]} onChange={e=>setValue({...value,[key]:e.target.value})}/></label>;
 return <form className="panel job-form" onSubmit={e=>{e.preventDefault();onSave({...value,sections:textToSections(terms)});}}>
  <div className="document-fields">
   {field('employer','Empresa')}{field('role','Cargo')}{field('band','Nível')}{field('place','Local de trabalho')}
   {field('start','Início','date')}{field('end','Fim (vazio se atual)','date')}{field('issued','Data do contrato','date')}{field('hours','Jornada')}
   <label>Salário anual no contrato<input type="number" min={0} step="0.01" value={value.salary??''} onChange={e=>setValue({...value,salary:e.target.value===''?null:Number(e.target.value)})}/></label>
   <label>Moeda<select value={value.currency} onChange={e=>setValue({...value,currency:e.target.value as Job['currency']})}>{['GBP','BRL','EUR','USD'].map(c=><option key={c}>{c}</option>)}</select></label>
  </div>
  <label>Termos do contrato<textarea rows={12} value={terms} placeholder={'# Férias\nPor ano: 25 dias'} onChange={e=>setTerms(e.target.value)}/><small className="field-help">Uma linha com # abre uma seção. Depois, um item por linha: “Nome: valor”.</small></label>
  <label>Observações<textarea rows={3} value={value.notes} onChange={e=>setValue({...value,notes:e.target.value})}/></label>
  <div className="home-actions"><button className="button primary small" disabled={busy}>{busy?'Salvando…':'Salvar'}</button><button type="button" className="button secondary small" onClick={onCancel}>Cancelar</button></div>
 </form>;
}

/** Minhas informações › Trabalho: contract terms at a glance and the original PDF. */
export function JobsSection({initial,demo=false}:{initial:Job[];demo?:boolean}){
 const [jobs,setJobs]=useState(initial);useEffect(()=>setJobs(initial),[initial]);
 const [editing,setEditing]=useState<Job|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const picker=useRef<HTMLInputElement>(null),target=useRef('');
 const run=async(action:()=>Promise<Job[]>)=>{setBusy(true);setError('');try{setJobs(await action());return true;}catch(e){setError((e as Error).message);return false;}finally{setBusy(false);}};
 const save=async(job:Job)=>{if(await run(async()=>demo?upsertJob(jobs,job):saveJob(job)))setEditing(null);};
 const upload=(file:File)=>{if(demo){setError('Na demonstração não dá para enviar arquivos.');return;}if(file.size>maxJobFileBytes){setError('O PDF passa de 4 MB.');return;}const form=new FormData();form.set('file',file);run(()=>addJobFile(target.current,form));};
 const current=sortJobs(jobs)[0];
 return <details className="information-card tint-work" id="trabalho">
  <summary><span className="information-icon"><Briefcase strokeWidth={1.9} aria-hidden="true"/></span><span><strong>Trabalho</strong><small>{current?[current.employer,current.role].filter(Boolean).join(' · '):'Contratos, condições e documentos do emprego'}</small></span><ChevronDown className="expand-arrow" size={20} strokeWidth={1.9} aria-hidden="true"/></summary>
  <div className="information-body job-body">
   <input ref={picker} type="file" accept="application/pdf,.pdf" hidden aria-label="Arquivo PDF do contrato" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)upload(file);}}/>
   {error&&<p className="error" role="alert">{error}</p>}
   {sortJobs(jobs).map(job=>editing?.id===job.id?<JobForm key={job.id} job={job} busy={busy} onSave={save} onCancel={()=>setEditing(null)}/>:<article key={job.id} className="job-card">
    <header><div><h3>{job.employer}</h3><p>{[job.role,job.band].filter(Boolean).join(' · ')}</p></div><span className="job-status">{job.end?'Encerrado':'Atual'}</span></header>
    <dl className="job-facts">
     {job.start&&<div><dt>Início</dt><dd>{br(job.start)}</dd></div>}
     {job.end&&<div><dt>Fim</dt><dd>{br(job.end)}</dd></div>}
     {job.salary!==null&&<div><dt>Salário no contrato</dt><dd>{money(job.salary,job.currency)}</dd><small>por ano</small></div>}
     {job.hours&&<div><dt>Jornada</dt><dd>{job.hours}</dd></div>}
     {job.place&&<div><dt>Local de trabalho</dt><dd>{job.place}</dd></div>}
    </dl>
    <div className="job-files">
     {job.files.map(file=><div key={file.id}><a href={`/api/documentos/${file.id}`} target="_blank" rel="noreferrer"><FileText size={18} aria-hidden="true"/><span><b data-no-translate>{file.name}</b><small>{kb(file.size)}</small></span></a><button type="button" className="document-remove" disabled={busy} aria-label={`Remover ${file.name}`} onClick={()=>{if(confirm(`Apagar o arquivo ${file.name}? Não dá para desfazer.`))run(()=>removeJobFile(file.id));}}><Trash2 size={16}/></button></div>)}
     <button type="button" className="button secondary small" disabled={busy} onClick={()=>{target.current=job.id;picker.current?.click();}}><Upload size={14}/>{busy?'Aguarde…':'Enviar PDF'}</button>
    </div>
    {job.sections.length>0&&<div className="job-sections">{job.sections.map((section,i)=><section key={i}><h4>{section.title}</h4><dl>{section.items.map(([label,text],j)=><div key={j}>{label&&<dt>{label}</dt>}<dd>{text}</dd></div>)}</dl></section>)}</div>}
    {job.notes&&<p className="field-help job-notes">{job.notes}</p>}
    <footer>{job.issued&&<small>Contrato de {br(job.issued)}</small>}<button type="button" className="text-link" onClick={()=>{setError('');setEditing(job);}}><Pencil size={14}/>Editar</button><button type="button" className="text-link danger" disabled={busy} onClick={()=>{if(confirm(`Remover ${job.employer} e os arquivos dele? Não dá para desfazer.`))run(async()=>demo?jobs.filter(j=>j.id!==job.id):removeJob(job.id));}}><Trash2 size={14}/>Remover</button></footer>
   </article>)}
   {editing&&!jobs.some(j=>j.id===editing.id)?<JobForm job={editing} busy={busy} onSave={save} onCancel={()=>setEditing(null)}/>:!editing&&<button type="button" className="button secondary small job-add" onClick={()=>{setError('');setEditing(empty());}}><Plus size={14}/>Adicionar trabalho</button>}
  </div>
 </details>;
}
