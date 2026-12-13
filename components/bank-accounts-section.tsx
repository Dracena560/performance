'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Landmark, Plus, Trash2, X } from 'lucide-react';
import { savePersonalSection } from '@/app/actions';
import { assetCurrencies, formatMoney, type AssetCurrency } from '@/lib/assets';
import { bankAccountsInPounds, latestBalance, recordBalance, type BankAccount } from '@/lib/bank-accounts';
import { localDate } from '@/lib/domain';

const pounds=(value:number)=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0}).format(value);
const br=(date:string)=>date?date.split('-').reverse().join('/'):'—';
const num=(value:string)=>{const clean=value.trim().replace(/\s/g,'');if(!clean)return null;const normal=/,\d{1,2}$/.test(clean)?clean.replace(/\./g,'').replace(',','.'):clean.replace(/,/g,'');const n=Number(normal);return Number.isFinite(n)?n:null;};

/** Financeiro › Contas bancárias: balances of accounts such as Santander Brasil, converted to pounds for the net worth. */
export function BankAccountsSection({initial,rates,demo=false}:{initial:BankAccount[];rates:Partial<Record<AssetCurrency,number>>;demo?:boolean}){
 const router=useRouter();const today=localDate();
 const [accounts,setAccounts]=useState(initial);useEffect(()=>setAccounts(initial),[initial]);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[adding,setAdding]=useState(false),[updating,setUpdating]=useState<string|null>(null);
 const [form,setForm]=useState({name:'',bank:'',country:'Brasil',currency:'BRL' as AssetCurrency,balance:'',date:today,emergency:false});
 const [entry,setEntry]=useState({balance:'',date:today});
 const total=bankAccountsInPounds(accounts,rates);
 const persist=async(next:BankAccount[])=>{setBusy(true);setError('');try{if(!demo){await savePersonalSection('bank_accounts',next);router.refresh();}setAccounts(next);return true;}catch(e){setError((e as Error).message);return false;}finally{setBusy(false);}};
 const add=async(e:React.FormEvent)=>{e.preventDefault();const balance=num(form.balance);if(balance===null){setError('Informe o saldo.');return;}
  try{const r=recordBalance(accounts,{name:form.name,bank:form.bank,country:form.country,currency:form.currency,balance,date:form.date});if(!r.created){setError('Já existe uma conta com esse nome.');return;}r.account.emergency=form.emergency;if(await persist(r.accounts.map(a=>a.id===r.account.id?r.account:a))){setAdding(false);setForm({...form,name:'',bank:'',balance:''});}}catch(err){setError((err as Error).message);}};
 const update=async(account:BankAccount)=>{const balance=num(entry.balance);if(balance===null){setError('Informe o saldo.');return;}try{if(await persist(recordBalance(accounts,{id:account.id,balance,date:entry.date}).accounts)){setUpdating(null);setEntry({balance:'',date:today});}}catch(err){setError((err as Error).message);}};
 const remove=(account:BankAccount)=>{if(confirm(`Remover a conta ${account.name} e todo o histórico de saldos?`))persist(accounts.filter(a=>a.id!==account.id));};
 const toggleEmergency=(account:BankAccount)=>persist(accounts.map(a=>a.id===account.id?{...a,emergency:!a.emergency}:a));

 return <details className="information-card finance-expand bank-expand" id="contas-bancarias">
  <summary>
   <span className="finance-expand-heading"><span className="information-icon" aria-hidden><Landmark/></span><strong>Contas bancárias</strong><ChevronDown className="expand-arrow" aria-hidden/></span>
   <span className="finance-expand-stats">
    <span><small>Contas</small><b>{accounts.length}</b></span>
    {accounts.slice(0,2).map(a=>{const last=latestBalance(a);return <span key={a.id}><small>{a.name}</small><b className={(last?.balance??0)<0?'bad':''}>{last?formatMoney(last.balance,a.currency):'—'}</b></span>;})}
    <span><small>Total em libras</small><b className={total.value<0?'bad':''}>{total.count||total.owing?pounds(total.value):'—'}</b></span>
   </span>
  </summary>
  <div className="information-body bank-body">
   <div className="assets-toolbar"><p className="field-help">Contas fora do Santander UK (que fica no plano do cartão). O total entra no patrimônio pela cotação do dia{rates.BRL?` (R$ 1 = £ ${rates.BRL.toLocaleString('pt-BR',{maximumFractionDigits:4})})`:''}.</p>{!adding&&<button className="button primary" onClick={()=>{setError('');setAdding(true);}}><Plus size={17}/>Adicionar conta</button>}</div>
   {adding&&<form className="panel bank-form" onSubmit={add}>
    <label>Nome<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Santander Brasil"/></label>
    <label>Banco<input value={form.bank} onChange={e=>setForm({...form,bank:e.target.value})} placeholder="Santander"/></label>
    <label>País<input value={form.country} onChange={e=>setForm({...form,country:e.target.value})}/></label>
    <label>Moeda<select value={form.currency} onChange={e=>setForm({...form,currency:e.target.value as AssetCurrency})}>{assetCurrencies.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Saldo<input required inputMode="decimal" value={form.balance} onChange={e=>setForm({...form,balance:e.target.value})} placeholder="0,00"/></label>
    <label>Data do saldo<input type="date" required value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label>
    <label className="bank-check"><input type="checkbox" checked={form.emergency} onChange={e=>setForm({...form,emergency:e.target.checked})}/>Contar na reserva de emergência</label>
    <div className="home-actions"><button className="button primary small" disabled={busy}>{busy?'Salvando…':'Salvar conta'}</button><button type="button" className="button secondary small" onClick={()=>setAdding(false)}><X size={14}/>Cancelar</button></div>
   </form>}
   {error&&<p className="error" role="alert">{error}</p>}
   {accounts.length?<div className="assets-grid">{accounts.map(account=>{
    const history=[...account.history].sort((a,b)=>b.date.localeCompare(a.date)),last=history[0],previous=history[1];
    const rate=account.currency==='GBP'?1:rates[account.currency];const delta=last&&previous?last.balance-previous.balance:null;
    return <article key={account.id} className="panel asset-card bank-card">
     <header><span className="asset-icon" aria-hidden><Landmark size={20}/></span><div><h3>{account.name}</h3><small>{[account.bank,account.country,account.currency].filter(Boolean).join(' · ')}</small></div><button type="button" className="icon-button" aria-label={`Remover ${account.name}`} onClick={()=>remove(account)}><Trash2 size={16}/></button></header>
     <div className={`bank-balance${last&&last.balance<0?' negative':''}`}><strong>{last?formatMoney(last.balance,account.currency):'—'}</strong><small>{last?`${last.balance<0?'no negativo · ':''}em ${br(last.date)}`:'sem saldo'}{last&&rate&&account.currency!=='GBP'?` · ≈ ${pounds(last.balance*rate)}`:''}{delta!==null?` · ${delta>=0?'+':'−'}${formatMoney(Math.abs(delta),account.currency)} desde ${br(previous.date)}`:''}</small></div>
     {updating===account.id?<div className="bank-update"><input inputMode="decimal" autoFocus aria-label="Novo saldo" placeholder="Novo saldo" value={entry.balance} onChange={e=>setEntry({...entry,balance:e.target.value})}/><input type="date" aria-label="Data" value={entry.date} onChange={e=>setEntry({...entry,date:e.target.value})}/><button className="button primary small" disabled={busy} onClick={()=>update(account)}>Salvar</button><button className="text-link" onClick={()=>setUpdating(null)}>Cancelar</button></div>
      :<div className="bank-actions"><button className="button secondary small" onClick={()=>{setError('');setEntry({balance:'',date:today});setUpdating(account.id);}}>Atualizar saldo</button><label className="bank-check"><input type="checkbox" checked={account.emergency} onChange={()=>toggleEmergency(account)}/>Reserva de emergência</label></div>}
     {history.length>1&&<ul className="bank-history">{history.slice(0,6).map(h=><li key={h.date}><span>{br(h.date)}</span><b>{formatMoney(h.balance,account.currency)}</b></li>)}</ul>}
    </article>;})}</div>:!adding&&<p className="field-help">Nenhuma conta ainda. Adicione a Santander Brasil ou peça pelo MCP.</p>}
  </div>
 </details>;
}
