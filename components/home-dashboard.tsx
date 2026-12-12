'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, CalendarDays, Car, Check, Copy, Link2, RefreshCw, Trophy, Wallet } from 'lucide-react';
import { addCalendarLink, createCalendarFeed, removeCalendarLink } from '@/app/actions';
import type { CalendarEvent } from '@/lib/calendar';
import type { HomeDashboardData } from '@/lib/home';
import { flag } from '@/lib/tennis-league';
import { AssistantBox } from './assistant-box';

export type ICloudState={connected:boolean;calendars:{name:string;error:string;count:number}[];events:(CalendarEvent&{calendar?:string})[];error:string;fetchedAt:string};
const money=(value:number|null|undefined)=>value===null||value===undefined?'—':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'GBP'}).format(value);
const dayLabel=(date:string,today:string)=>{const days=Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000);if(days===0)return 'Hoje';if(days===1)return 'Amanhã';const d=new Date(date+'T12:00:00Z');return days<7?d.toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',timeZone:'UTC'}).replace('.',''):d.toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:date.slice(0,4)===today.slice(0,4)?undefined:'numeric',timeZone:'UTC'}).replace('.','');};
/** Date block of a row: weekday this week, month further ahead (with the year when it is another year). */
const dateBlock=(date:string,today:string)=>{const days=Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000);const d=new Date(date+'T12:00:00Z');const top=days===0?'hoje':days>0&&days<7?d.toLocaleDateString('pt-BR',{weekday:'short',timeZone:'UTC'}).replace('.',''):d.toLocaleDateString('pt-BR',{month:'short',timeZone:'UTC'}).replace('.','')+(date.slice(0,4)!==today.slice(0,4)?` ${date.slice(2,4)}`:'');return {top,day:d.getUTCDate()};};
/** One line per item, whatever its length: date block, title and a detail line, both cut with … when too long. */
function Row({date,today,title,detail,kind='',right}:{date:string;today:string;title:string;detail?:string;kind?:string;right?:React.ReactNode}){
 const d=dateBlock(date,today);
 return <li className={`home-row${kind?` kind-${kind}`:''}`}><span className="home-date"><small>{d.top}</small><b>{d.day}</b></span><span className="home-grow"><b title={title}>{title}</b>{detail&&<small title={detail}>{detail}</small>}</span>{right}</li>;
}
/** A list that scrolls inside its card; fades and says how many are left below when it does not fit. */
function ScrollList({children,count}:{children:React.ReactNode;count:number}){
 const ref=useRef<HTMLUListElement>(null),[hidden,setHidden]=useState(0);
 useEffect(()=>{const el=ref.current;if(!el)return;const update=()=>{const box=el.getBoundingClientRect();setHidden(([...el.children] as HTMLElement[]).filter(row=>{const r=row.getBoundingClientRect();return r.top+r.height/2>box.bottom+1;}).length);};update();el.addEventListener('scroll',update,{passive:true});const observer=new ResizeObserver(update);observer.observe(el);return ()=>{el.removeEventListener('scroll',update);observer.disconnect();};},[count]);
 return <><ul ref={ref} className={`home-list home-scroll${hidden?' has-more':''}`}>{children}</ul>{hidden>0&&<p className="home-more" aria-hidden>+{hidden} {hidden===1?'item':'itens'} · role para ver</p>}</>;
}
const fullDate=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).replace('.','');

function Ring({days,label,date,detail}:{days:number|null;label:string;date:string;detail:string}){
 const tone=days===null?'var(--sys-red)':days<=30?'var(--sys-red)':days<=60?'var(--sys-orange)':'var(--sys-green)';
 const percent=days===null?0:Math.max(4,Math.min(100,100-days/365*100));
 return <div className="home-ring-item"><div className="home-ring" style={{['--ring' as string]:tone,['--p' as string]:`${percent}%`}}><span>{days===null?'?':days<0?'Vencido':`${days}d`}</span></div><strong>{label}</strong><small>{date?fullDate(date):'não cadastrado'}{detail?` · ${detail}`:''}</small></div>;
}

function ICloudCard({state,today,demo}:{state:ICloudState;today:string;demo:boolean}){
 const router=useRouter();
 const [editing,setEditing]=useState(!state.connected),[url,setUrl]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const run=async(action:()=>Promise<unknown>,close:boolean)=>{setBusy(true);setError('');try{if(demo)throw new Error('Na demonstração a agenda fica desligada.');await action();setUrl('');if(close)setEditing(false);router.refresh();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const fetched=state.fetchedAt?new Date(state.fetchedAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'}):'';
 const many=state.calendars.length>1,failed=state.calendars.filter(c=>c.error);
 return <section className="panel home-card home-cal" style={{['--home-tint' as string]:'var(--sys-indigo)'}} aria-labelledby="home-icloud">
  <div className="home-card-head"><h2 id="home-icloud"><CalendarDays size={18}/>{many?`Agendas · iCloud · ${state.calendars.length}`:'Agenda · iCloud'}</h2>{state.connected&&<div className="home-head-actions">{!editing&&fetched&&<span className="home-sync" title="Atualiza a cada 15 minutos"><RefreshCw size={12}/>{fetched}</span>}<button className="text-link" onClick={()=>{setEditing(v=>!v);setError('');}}>{editing?'Voltar':'Gerenciar'}</button></div>}</div>
  {state.connected&&!editing&&<>
   {state.error?<p className="error">Não consegui ler a agenda agora: {state.error}</p>:state.events.length?<ScrollList count={state.events.length}>{state.events.map(event=><Row key={event.id} date={event.date} today={today} title={event.title} detail={[event.time||'Dia todo',many?event.calendar:'',event.location].filter(Boolean).join(' · ')} kind="icloud"/>)}</ScrollList>:<p className="field-help home-empty">Nada nos próximos 7 dias.</p>}
   {!state.error&&failed.length>0&&<p className="home-more">Sem acesso agora: {failed.map(c=>c.name).join(', ')}</p>}
  </>}
  {editing&&<div className="home-connect">
   {state.calendars.length>0&&<ul className="home-list home-calendars">{state.calendars.map((c,i)=><li key={i} className="home-row"><span className="home-grow"><b>{c.name}</b><small>{c.error?`Sem acesso: ${c.error}`:`${c.count} ${c.count===1?'evento':'eventos'} nos próximos 7 dias`}</small></span><button type="button" className="text-link danger" disabled={busy} onClick={()=>{if(confirm(`Desconectar ${c.name}?`))run(()=>removeCalendarLink(i),false);}}>Remover</button></li>)}</ul>}
   <form className="home-add" onSubmit={e=>{e.preventDefault();run(()=>addCalendarLink(url),true);}}>
    <ol className="field-help"><li>No Mac: Calendário › botão direito na agenda › <b>Compartilhar agenda…</b> › marque <b>Agenda pública</b>. No iPhone: Calendário › Agendas › ⓘ › <b>Agenda pública</b>.</li><li>Copie o link (<code>webcal://…</code>) e cole aqui. Repita para cada agenda.</li></ol>
    <input type="url" inputMode="url" placeholder="webcal://p…-caldav.icloud.com/published/2/…" value={url} onChange={e=>setUrl(e.target.value)} aria-label="Link da agenda pública do iCloud" required/>
    <div className="home-actions"><button className="button primary small" disabled={busy||!url.trim()}><Link2 size={14}/>{busy?'Conectando…':state.connected?'Adicionar agenda':'Conectar'}</button></div>
    <p className="field-help">O site só lê as agendas. Quem tiver um destes links consegue ver aquela agenda, então não os compartilhe.</p>
   </form>
   {error&&<p className="error" role="alert">{error}</p>}
  </div>}
 </section>;
}

function SiteAgendaCard({data,feedToken,demo}:{data:HomeDashboardData;feedToken:string;demo:boolean}){
 const router=useRouter();
 const [token,setToken]=useState(feedToken),[origin,setOrigin]=useState(''),[copied,setCopied]=useState(false),[error,setError]=useState(''),[sharing,setSharing]=useState(false);
 useEffect(()=>setOrigin(window.location.origin),[]);
 const feed=token&&origin?`${origin}/api/agenda/${token}.ics`:'';
 const create=async()=>{setError('');try{if(demo)throw new Error('Na demonstração o link fica desligado.');if(token&&!confirm('Criar um link novo? O link antigo para de funcionar e será preciso assinar de novo no iPhone.'))return;setToken(await createCalendarFeed());router.refresh();}catch(e){setError((e as Error).message);}};
 const copy=async()=>{await navigator.clipboard.writeText(feed);setCopied(true);setTimeout(()=>setCopied(false),1800);};
 return <section className="panel home-card home-cal" style={{['--home-tint' as string]:'var(--accent)'}} aria-labelledby="home-site-agenda">
  <div className="home-card-head"><h2 id="home-site-agenda"><CalendarDays size={18}/>Agenda do site</h2><div className="home-head-actions"><button type="button" className="text-link" aria-expanded={sharing} onClick={()=>setSharing(v=>!v)}>{sharing?'Voltar':'No iPhone'}</button><a className="text-link" href="/minhas-informacoes">Datas</a></div></div>
  {sharing?<div className="home-feed">
   {feed?<><span>Assine esta agenda no Calendário do iPhone/Mac. MOT, contas, cartão, tênis e documentos aparecem lá e se atualizam sozinhos.</span><div className="home-actions"><a className="button primary small" href={feed.replace(/^https?:/,'webcal:')}>Assinar</a><button type="button" className="button secondary small" onClick={copy}>{copied?<Check size={14}/>:<Copy size={14}/>}{copied?'Copiado':'Copiar link'}</button><button type="button" className="text-link" onClick={create}>Gerar novo link</button></div></>
   :<><span>Crie um link secreto e assine no Calendário do iPhone/Mac. MOT, contas, cartão, tênis e documentos aparecem lá e se atualizam sozinhos.</span><button type="button" className="button primary small" onClick={create}><Link2 size={14}/>Criar link da agenda</button></>}
   {error&&<p className="error" role="alert">{error}</p>}
  </div>:data.agenda.length?<ScrollList count={data.agenda.length}>{data.agenda.map(item=><Row key={item.id} date={item.date} today={data.today} title={item.title} detail={[item.time,item.detail].filter(Boolean).join(' · ')} kind={item.kind}/>)}</ScrollList>:<p className="field-help home-empty">Nenhuma data cadastrada.</p>}
 </section>;
}

/** Hoje: contas and both calendars on top, a full tennis section, then the car. */
export function HomeDashboard({data,icloud,feedToken,name,greeting,demo=false}:{data:HomeDashboardData;icloud:ICloudState;feedToken:string;name:string;greeting:string;demo?:boolean}){
 const {finance,tennis,car}=data;
 const card=finance.card;
 return <div className="home-dashboard">
  <div className="page-heading"><div><h1>{greeting}, {name}</h1><p>{new Intl.DateTimeFormat('pt-BR',{dateStyle:'full',timeZone:'UTC'}).format(new Date(data.today+'T12:00:00Z'))}</p></div></div>
  <AssistantBox demo={demo}/>
  <div className="home-top">
   <section className="panel home-card" style={{['--home-tint' as string]:'var(--tint-finance)'}} aria-labelledby="home-bills">
    <div className="home-card-head"><h2 id="home-bills"><Wallet size={18}/>Contas</h2><a className="text-link" href="/financeiro">Financeiro <ArrowUpRight size={14}/></a></div>
    <div className="home-figures"><div><small>Ter na conta (10 dias)</small><strong>{money(finance.needed)}</strong></div><div><small>Pagar no cartão agora</small><strong className="accent">{money(finance.payNow)}</strong></div></div>
    <ScrollList count={finance.debits.length}>
     {finance.debits.map(debit=><Row key={debit.id+debit.date} date={debit.date} today={data.today} title={debit.name} detail={debit.payment} right={<b>{money(debit.value)}</b>}/>)}
     {card.balance>0&&card.dueDate&&(()=>{const d=dateBlock(card.dueDate,data.today);return <li className="home-row"><span className="home-date"><small>{d.top}</small><b>{d.day}</b></span><span className="home-grow"><b>Fatura do {card.name.toLowerCase()==='cartão de crédito'?'cartão':card.name}</b><span className="home-bar"><i style={{width:`${Math.min(100,Math.round((card.usage??0)*100))}%`,background:'var(--tint-invest)'}}/></span><small>{Math.round((card.usage??0)*100)}% do limite de {money(card.limit)}{finance.paidOff?` · quitado em ${new Date(finance.paidOff+'T12:00:00Z').toLocaleDateString('pt-BR',{month:'short',year:'2-digit',timeZone:'UTC'}).replace('.','')}`:''}</small></span><b>{money(card.balance)}</b></li>;})()}
     {!finance.debits.length&&!(card.balance>0)&&<li className="field-help home-empty">Nenhum débito nos próximos 10 dias.</li>}
    </ScrollList>
    <p className="home-foot">Sobra no mês: <b>{money(finance.surplus)}</b>{finance.reserveYear?<> · reserva em {finance.reserveYear.label}: <b>{money(finance.reserveYear.reserve)}</b></>:null}</p>
   </section>
   <div className="home-stack"><div className="home-stack-inner"><ICloudCard state={icloud} today={data.today} demo={demo}/><SiteAgendaCard data={data} feedToken={feedToken} demo={demo}/></div></div>
  </div>

  <div className="home-section-title"><h2><Trophy size={20}/>Tênis</h2><a className="text-link" href="/tenis">Abrir Tênis <ArrowUpRight size={14}/></a></div>
  <section className="panel home-card home-tennis" style={{['--home-tint' as string]:'var(--tint-tennis)'}} aria-label="Tênis">
   {tennis.season&&tennis.status?<>
    <div className="home-stats">
     <div><small>Posição na liga</small><strong>{tennis.me?`${tennis.me.position}º`:'—'}</strong><span>{[tennis.season.division,tennis.season.name].filter(Boolean).join(' · ')}</span></div>
     <div><small>Pontos</small><strong>{tennis.me?.points??0}</strong><span>{tennis.me?`${tennis.me.won}V · ${tennis.me.lost}D · sets ${tennis.me.setsWon}–${tennis.me.setsLost}`:'—'}</span></div>
     <div><small>Seus jogos pendentes</small><strong className={tennis.pendingWith.length?'warn':''}>{tennis.pendingWith.length}</strong><span>{tennis.status.state==='finished'?'temporada encerrada':`em ${tennis.status.daysLeft} dias`}</span></div>
     <div><small>Temporada</small><strong>{tennis.status.percent}%</strong><span className="home-bar"><i style={{width:`${tennis.status.percent}%`,background:'var(--tint-tennis)'}}/></span><span>{tennis.status.played} de {tennis.status.total} jogos</span></div>
    </div>
    <div className="home-tennis-grid">
     <div className="home-sub"><h3>Classificação</h3><table className="home-table"><thead><tr><th>#</th><th>Jogador</th><th className="n">J</th><th className="n">Pts</th></tr></thead><tbody>{tennis.table.map((row,i)=><tr key={row.id} className={row.me?'me':''}><td>{i+1}</td><td><span className="home-cut">{flag(row.country)} {row.name}</span></td><td className="n">{row.played}</td><td className="n">{row.points}</td></tr>)}</tbody></table><a className="text-link home-sub-foot" href="/liga">Tabela completa</a></div>
     <div className="home-sub"><h3>Próximos jogos</h3>{tennis.nextGames.length?<ul className="home-list">{tennis.nextGames.map(game=><Row key={game.id} date={game.date} today={data.today} title={game.title} detail={[game.time,game.detail].filter(Boolean).join(' · ')} kind="tenis"/>)}</ul>:<p className="field-help home-empty">Nenhum jogo marcado.</p>}<a className="text-link home-sub-foot" href="/tenis">{tennis.nextGames.length?'Ver agenda de tênis':'Marcar jogo'}</a></div>
     <div className="home-sub"><h3>Últimos resultados</h3>{tennis.results.length?<ul className="home-list">{tennis.results.map(r=><li key={r.id} className="home-result"><span className={r.won?'win':'loss'}>{r.won?'V':'D'}</span><span className="home-grow"><b title={r.opponent}>{r.opponent}</b></span><span className="home-score">{r.score||r.sets}</span></li>)}</ul>:<p className="field-help home-empty">Nenhum jogo nesta temporada ainda.</p>}<a className="text-link home-sub-foot" href="/liga">Ver liga</a></div>
    </div>
    {tennis.pendingWith.length>0&&<div className="home-pending"><h3>Falta jogar com · {tennis.pendingWith.length}</h3><div className="home-chips">{tennis.pendingWith.map(p=><span key={p.id}>{flag(p.country)} {p.name}</span>)}</div></div>}
   </>:<p className="field-help">Nenhuma temporada da liga cadastrada.</p>}
  </section>

  <div className="home-section-title"><h2><Car size={20}/>Carro{car.model?` · ${car.model}`:''}{car.registration?` ${car.registration}`:''}</h2><a className="text-link" href="/minhas-informacoes">Abrir Carro <ArrowUpRight size={14}/></a></div>
  <section className="panel home-card" style={{['--home-tint' as string]:'var(--sys-orange)'}} aria-label="Carro">
   <div className="home-rings">{car.checks.map(c=><Ring key={c.key} days={c.days} label={c.label} date={c.date} detail={c.detail}/>)}</div>
   <div className="home-car-rows">
    <div className="home-row"><span className="home-ico">£</span><span className="home-grow"><b>Financiamento</b>{car.financing?<><span className="home-bar"><i style={{width:`${Math.round(car.financing.paid/car.financing.term*100)}%`,background:'var(--tint-finance)'}}/></span><small>{car.financing.paid} de {car.financing.term} parcelas{car.financing.next?` · próxima ${dayLabel(car.financing.next,data.today)}`:''}{car.financing.instalment?` · ${money(car.financing.instalment)}`:''}</small></>:<small>Sem financiamento cadastrado</small>}</span></div>
    <div className="home-row"><span className="home-ico">P</span><span className="home-grow"><b>Estacionamento e pedágios</b>{car.parking.length?<small>{car.parking.map(p=>`${p.name}${p.value!==null?` ${money(p.value)}`:''}${p.day?` · dia ${p.day}`:''}`).join(' · ')}</small>:<small>Nenhum gasto registrado no Financeiro</small>}</span><a className="text-link" href="/financeiro">{car.parking.length?'Ver':'Adicionar'}</a></div>
    <div className="home-row"><span className="home-ico">🔧</span><span className="home-grow"><b>Manutenção</b><small>{car.mileage?`${car.mileage.toLocaleString('pt-BR')} mi · `:''}{car.maintenance?`última: ${car.maintenance.title} em ${fullDate(car.maintenance.date)}`:'nenhuma revisão registrada'}</small></span><a className="text-link" href="/minhas-informacoes">{car.maintenance?'Ver':'Adicionar'}</a></div>
   </div>
  </section>
 </div>;
}
