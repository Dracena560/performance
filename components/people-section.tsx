'use client';
import { useState } from 'react';
import { Copy,Save,Trash2,UserPlus,UsersRound } from 'lucide-react';
import { createPerson,removePerson,savePerson,type PeopleResult } from '@/app/people-actions';
import { modules,suggestedModules,type Channel,type Grant,type ModuleId } from '@/lib/access';
import type { Person } from '@/lib/people';
import { minPassword } from '@/lib/password';
import { Button } from './ui/button';

const channels:[Channel,string][]=[['site','Site'],['mcp','IA (MCP)']];
/** One row per module, with separate switches for the site and for the person's AI. */
function Modules({value,onChange,who}:{value:Grant;onChange:(value:Grant)=>void;who:string}){
 const set=(channel:Channel,id:ModuleId,on:boolean)=>onChange({...value,[channel]:on?[...value[channel],id]:value[channel].filter(x=>x!==id)});
 return <table className="people-modules"><thead><tr><th scope="col">Área (ler e gravar)</th>{channels.map(([id,label])=><th scope="col" key={id}>{label}</th>)}</tr></thead>
  <tbody>{modules.map(([id,label,help])=><tr key={id}><th scope="row"><b>{label}</b><small>{help}</small></th>{channels.map(([channel,channelLabel])=><td key={channel}><label className="set-toggle"><input type="checkbox" role="switch" aria-label={`${who}: ${label} · ${channelLabel}`} checked={value[channel].includes(id)} onChange={e=>set(channel,id,e.target.checked)}/><span aria-hidden/></label></td>)}</tr>)}</tbody></table>;
}
const grantOf=({name,site,mcp}:Grant):Grant=>({name,site,mcp});
function PersonCard({person,busy,onSave,onRemove}:{person:Person;busy:boolean;onSave:(grant:Grant)=>void;onRemove:()=>void}){
 const [grant,setGrant]=useState<Grant>(grantOf(person));
 const same=(a:string[],b:string[])=>a.length===b.length&&a.every(x=>b.includes(x));
 const dirty=grant.name!==person.name||!same(grant.site,person.site)||!same(grant.mcp,person.mcp);
 return <details className="people-card"><summary><b>{person.name||person.email}</b><small>{person.email} · {person.lastSignIn?`último acesso em ${new Date(person.lastSignIn).toLocaleDateString('pt-BR',{timeZone:'Europe/London'})}`:'ainda não entrou'}</small></summary>
  <label>Nome<input value={grant.name} maxLength={60} onChange={e=>setGrant({...grant,name:e.target.value})}/></label>
  <Modules value={grant} onChange={setGrant} who={person.name}/>
  <div className="set-inline"><Button type="button" disabled={busy||!dirty} onClick={()=>onSave(grant)}><Save size={16}/>Salvar permissões</Button><Button type="button" variant="destructive" disabled={busy} onClick={onRemove}><Trash2 size={16}/>Remover acesso</Button></div>
 </details>;
}

/** Configurações › Pessoas e acessos (owner only). */
export function PeopleSection({initial,loadError='',demo=false}:{initial:Person[];loadError?:string;demo?:boolean}){
 const fresh=():Grant=>({name:'',site:[...suggestedModules],mcp:[...suggestedModules]});
 const [people,setPeople]=useState(initial),[adding,setAdding]=useState(false),[draft,setDraft]=useState<Grant>(fresh),[busy,setBusy]=useState(false),[error,setError]=useState(loadError),[done,setDone]=useState('');
 const run=async(work:()=>Promise<PeopleResult>,message:string)=>{setError('');setDone('');if(demo){setError('Na demonstração as permissões não são salvas.');return false;}setBusy(true);
  try{const result=await work();if(result.error||!result.people){setError(result.error??'Não foi possível concluir.');return false;}setPeople(result.people);setDone(message);return true;}catch{setError('Não foi possível concluir. Tente de novo.');return false;}finally{setBusy(false);}};
 const create=async(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();const data=new FormData(e.currentTarget);
  if(await run(()=>createPerson({...draft,email:data.get('email'),password:data.get('password')}),`Acesso de ${draft.name} criado. Passe o e-mail e a senha para a pessoa.`)){setAdding(false);setDraft(fresh());}};
 const copy=async()=>{try{await navigator.clipboard.writeText(`${window.location.origin}/api/mcp`);setDone('Endereço do MCP copiado.');}catch{setError('Não foi possível copiar.');}};
 return <div className="people">
  {people.map(person=><PersonCard key={`${person.id}-${JSON.stringify(grantOf(person))}`} person={person} busy={busy} onSave={grant=>run(()=>savePerson(person.id,grant),`Permissões de ${grant.name} salvas.`)} onRemove={()=>{if(window.confirm(`Remover o acesso de ${person.name}? O login é apagado e não dá para desfazer. O que a pessoa registrou continua no painel.`))run(()=>removePerson(person.id),`Acesso de ${person.name} removido.`);}}/>)}
  {!people.length&&!adding&&<p className="field-help"><UsersRound size={15} aria-hidden/> Só você tem acesso ao painel.</p>}
  {adding?<form className="people-card open" onSubmit={create}>
   <div className="set-grid"><label>Nome<input required maxLength={60} value={draft.name} autoComplete="off" onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>E-mail<input name="email" type="email" required autoComplete="off"/></label><label>Senha inicial<input name="password" type="password" required minLength={minPassword} autoComplete="new-password"/><small className="field-help">Mínimo de {minPassword} caracteres. A pessoa troca depois em Minhas informações › Senha.</small></label></div>
   <Modules value={draft} onChange={setDraft} who={draft.name||'Nova pessoa'}/>
   <div className="set-inline"><Button type="submit" disabled={busy}><UserPlus size={16}/>{busy?'Criando…':'Criar acesso'}</Button><Button type="button" variant="ghost" onClick={()=>setAdding(false)}>Cancelar</Button></div>
  </form>:<div className="set-inline"><Button type="button" variant="secondary" onClick={()=>{setAdding(true);setError('');setDone('');}}><UserPlus size={16}/>Adicionar pessoa</Button><Button type="button" variant="ghost" onClick={copy}><Copy size={16}/>Copiar endereço do MCP</Button></div>}
  {error?<p className="error" role="alert">{error}</p>:done&&<p className="success" role="status">{done}</p>}
  <p className="field-help">A pessoa entra com o próprio e-mail e senha, no site e ao conectar a IA dela. Ela vê e altera os seus dados nas áreas ligadas. Mudanças aqui valem na hora.</p>
 </div>;
}
