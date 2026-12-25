'use client';
import { useState } from 'react';
import { HeartHandshake,Pencil,Phone,Plus,Save,Siren,Trash2,UserRound } from 'lucide-react';
import { saveCouplePart } from '@/app/actions';
import { can } from '@/lib/access';
import { ageOn,bloodTypes,careFields,factFields,lifeFields,missingFacts,partnerFacts,partners,sharedFields,type CoupleContact,type CoupleInfo,type CouplePerson,type CoupleShared,type PartnerId } from '@/lib/couple';
import { useAccess } from './settings-context';
import { Button } from './ui/button';

const day=(date:string)=>date.split('-').reverse().join('/');
const Call=({phone}:{phone:string})=>phone?<a className="couple-call" href={`tel:${phone.replace(/[^\d+]/g,'')}`}><Phone size={15} aria-hidden/>{phone}</a>:null;
const Texts=({rows}:{rows:[string,string][]})=><>{rows.filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</>;

function useSave(demo:boolean,onDone:()=>void){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return {busy,error,save:async(part:string,value:unknown)=>{setError('');if(demo){setError('Na demonstração nada é salvo.');return;}setBusy(true);try{await saveCouplePart(part,value);onDone();}catch(e){setError('Não foi salvo: '+(e as Error).message);}finally{setBusy(false);}}};
}
const Actions=({busy,error,onCancel}:{busy:boolean;error:string;onCancel:()=>void})=><>{error&&<p className="error" role="alert">{error}</p>}<div className="personal-actions"><Button type="submit" disabled={busy}><Save size={16}/>{busy?'Salvando…':'Salvar'}</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button></div></>;

function PartnerForm({id,name,info,demo,onClose}:{id:PartnerId;name:string;info:CoupleInfo;demo:boolean;onClose:()=>void}){
 const [value,setValue]=useState<CouplePerson>(info.couple[id]),{busy,error,save}=useSave(demo,onClose),facts=partnerFacts(info,id);
 const set=(key:keyof CouplePerson,next:string)=>setValue({...value,[key]:next});
 return <form className="couple-form" aria-label={`Editar ${name}`} onSubmit={e=>{e.preventDefault();save(id,value);}}>
  {id==='felipe'&&<p className="field-help">O que ficar vazio usa o que já está em Minhas informações e no Perfil de saúde.</p>}
  <div className="document-fields">{factFields.map(([key,label,type])=><label key={key}>{label}{type==='select'?<select value={value[key]} onChange={e=>set(key,e.target.value)}><option value="">{facts[key]&&!value[key]?`${facts[key]} (do perfil)`:'Não informado'}</option>{bloodTypes.map(b=><option key={b}>{b}</option>)}</select>:<input type={type} value={value[key]} placeholder={value[key]?undefined:facts[key]||undefined} onChange={e=>set(key,e.target.value)}/>}</label>)}</div>
  {[...careFields,...lifeFields].map(([key,label,hint])=><label key={key}>{label}<textarea rows={2} value={value[key]} placeholder={hint||undefined} onChange={e=>set(key,e.target.value)}/></label>)}
  <Actions busy={busy} error={error} onCancel={onClose}/>
 </form>;
}
function PartnerCard({id,name,info,today,demo}:{id:PartnerId;name:string;info:CoupleInfo;today:string;demo:boolean}){
 const [editing,setEditing]=useState(false),access=useAccess(),facts=partnerFacts(info,id),missing=missingFacts(info,id),extra=id==='felipe'?info.felipe:null;
 const labels=new Map([...factFields,...careFields].map(([key,label])=>[key,label])),age=ageOn(facts.birth,today);
 const rows=(fields:[keyof CouplePerson,string,string][])=>fields.map(([key,label])=>[label,facts[key]] as [string,string]);
 return <section className="panel couple-card" aria-labelledby={`couple-${id}`}>
  <header><h2 id={`couple-${id}`}><UserRound size={20} aria-hidden/>{name}</h2>{!editing&&<Button type="button" variant="secondary" size="small" aria-label={`Editar ${name}`} onClick={()=>setEditing(true)}><Pencil size={15}/>Editar</Button>}</header>
  {editing?<PartnerForm id={id} name={name} info={info} demo={demo} onClose={()=>setEditing(false)}/>:<>
   <dl className="job-facts">{factFields.filter(([key])=>facts[key]).map(([key,label])=><div key={key} className={key==='blood'?'couple-blood':undefined}><dt>{label}</dt><dd>{key==='birth'?<>{day(facts.birth)}{age!==null&&<small>{` · ${age} anos`}</small>}</>:key==='phone'?<Call phone={facts.phone}/>:facts[key]}</dd></div>)}</dl>
   {missing.length>0&&<p className="couple-missing"><b>Falta preencher:</b> {missing.map((key,i)=><span key={key}>{i>0&&', '}<span>{labels.get(key)}</span></span>)}</p>}
   <dl className="couple-texts"><Texts rows={rows(careFields)}/></dl>
   {extra&&(extra.health.length>0||extra.medicines.length>0)&&<div className="couple-group"><div className="couple-group-head"><h3>Perfil de saúde</h3>{can(access,'saude')&&<a className="text-link" href="/saude#perfil-saude">Editar em Saúde</a>}</div>
    <dl className="couple-texts"><Texts rows={extra.health}/><Texts rows={extra.routines}/>{extra.medicines.length>0&&<div><dt>Remédios que costuma ter</dt><dd><ul>{extra.medicines.map(([medicine,composition])=><li key={medicine}><b>{medicine}</b>{composition&&<small>{composition}</small>}</li>)}</ul></dd></div>}</dl></div>}
   {extra&&extra.documents.length>0&&<div className="couple-group"><h3>Documentos pessoais</h3><dl className="couple-texts">{extra.documents.map(d=><div key={d.id}><dt>{d.name}</dt><dd>{d.number||'Sem número'}{d.date&&<small>{` · vence em ${day(d.date)}`}</small>}</dd></div>)}</dl></div>}
   {rows(lifeFields).some(([,v])=>v)&&<div className="couple-group"><h3>No dia a dia</h3><dl className="couple-texts"><Texts rows={rows(lifeFields)}/></dl></div>}
  </>}
 </section>;
}
function SharedCard({info,demo}:{info:CoupleInfo;demo:boolean}){
 const stored=info.couple.shared,[value,setValue]=useState<CoupleShared|null>(null),{busy,error,save}=useSave(demo,()=>setValue(null));
 const contact=(id:string,patch:Partial<CoupleContact>)=>value&&setValue({...value,contacts:value.contacts.map(c=>c.id===id?{...c,...patch}:c)});
 return <section className="panel couple-card" aria-labelledby="couple-shared">
  <header><h2 id="couple-shared"><HeartHandshake size={20} aria-hidden/>Os dois</h2>{!value&&<Button type="button" variant="secondary" size="small" aria-label="Editar informações dos dois" onClick={()=>setValue(stored)}><Pencil size={15}/>Editar</Button>}</header>
  {value?<form className="couple-form" onSubmit={e=>{e.preventDefault();save('shared',value);}}>
   <h3>Contatos</h3>
   {value.contacts.map(c=><div className="couple-contact-edit" key={c.id}><div className="document-fields"><label>Nome<input required maxLength={200} value={c.name} onChange={e=>contact(c.id,{name:e.target.value})}/></label><label>Quem é<input value={c.relation} placeholder="Ex.: mãe da Sara" onChange={e=>contact(c.id,{relation:e.target.value})}/></label><label>Telefone<input type="tel" value={c.phone} placeholder="+55…" onChange={e=>contact(c.id,{phone:e.target.value})}/></label><label>Observações<input value={c.notes} onChange={e=>contact(c.id,{notes:e.target.value})}/></label></div><Button type="button" variant="ghost" size="small" aria-label={`Remover ${c.name||'contato'}`} onClick={()=>setValue({...value,contacts:value.contacts.filter(x=>x.id!==c.id)})}><Trash2 size={15}/>Remover</Button></div>)}
   <div><Button type="button" variant="secondary" size="small" onClick={()=>setValue({...value,contacts:[...value.contacts,{id:crypto.randomUUID(),name:'',relation:'',phone:'',notes:''}]})}><Plus size={15}/>Adicionar contato</Button></div>
   {sharedFields.map(([key,label,hint])=><label key={key}>{label}<textarea rows={2} value={value[key]} placeholder={key==='address'&&info.address?info.address:hint} onChange={e=>setValue({...value,[key]:e.target.value})}/></label>)}
   <Actions busy={busy} error={error} onCancel={()=>setValue(null)}/>
  </form>:<>
   {sharedFields.some(([key])=>key!=='address'&&stored[key])||info.useful.length>0?<dl className="couple-texts columns"><Texts rows={sharedFields.filter(([key])=>key!=='address').map(([key,label])=>[label,stored[key]])}/>{info.useful.map(([label,detail,phone])=><div key={label}><dt>{label}</dt><dd>{detail}{phone&&<> <Call phone={phone}/></>}</dd></div>)}</dl>:null}
   {!stored.plan&&<p className="couple-missing"><b>Falta preencher:</b> <span>Combinados para emergências</span></p>}
  </>}
 </section>;
}

/** Casal: emergency first, then each one side by side, then what belongs to both. */
export function CoupleView({info,today,demo=false}:{info:CoupleInfo;today:string;demo?:boolean}){
 return <div className="couple">
  <header className="page-heading"><div><span className="eyebrow">UM CUIDA DO OUTRO</span><h1>Casal</h1><p>O que cada um precisa saber sobre o outro, principalmente em uma emergência.</p></div></header>
  <section className="panel couple-emergency" aria-labelledby="couple-emergency"><h2 id="couple-emergency"><Siren size={20} aria-hidden/>Emergência</h2>
   <div className="couple-numbers"><a href="tel:999"><b>999</b><small>Ambulância, polícia e bombeiros</small></a><a href="tel:111"><b>111</b><small>NHS, quando não é risco de vida</small></a></div>
   {info.address&&<p className="couple-address"><small>Endereço de casa</small><strong>{info.address}</strong></p>}
   {info.contacts.length?<ul className="couple-contacts">{info.contacts.map(c=><li key={c.id}><span><b>{c.name}</b>{(c.relation||c.notes)&&<small>{[c.relation,c.notes].filter(Boolean).join(' · ')}</small>}</span><Call phone={c.phone}/></li>)}</ul>:<p className="couple-missing"><b>Falta preencher:</b> <span>contatos para avisar</span></p>}
  </section>
  <div className="couple-pair">{partners.map(([id,name])=><PartnerCard key={id} id={id} name={name} info={info} today={today} demo={demo}/>)}</div>
  <SharedCard info={info} demo={demo}/>
 </div>;
}
