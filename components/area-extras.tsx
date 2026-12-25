'use client';
import dynamic from 'next/dynamic';
import { useEffect,useRef,useState } from 'react';
import { ChevronDown,Settings2 } from 'lucide-react';
import type { DateArea,Deadline } from '@/lib/life';
import { DatesCard } from './life-information';
import { useSettings } from './settings-context';
import { areaOfSettings,settingsArea,type SettingsArea } from './settings-areas';

/** The settings screen is only downloaded when someone opens it. */
const SettingsView=dynamic(()=>import('./settings-view').then(m=>m.SettingsView),{loading:()=><p className="field-help">Carregando…</p>});
const settingsHelp:Record<SettingsArea,string>={saude:'Registrar, vitaminas, remédios, água, metas do dia e treino',financeiro:'Reserva de emergência e nomes das rendas',caju:'Lembretes de cuidados e estoque de remédio',diario:'Tópicos fixos para escolher ao escrever'};

function AreaSettings({area,demo}:{area:SettingsArea;demo:boolean}){
 const settings=useSettings(),ref=useRef<HTMLDetailsElement>(null),[open,setOpen]=useState(false);
 // Links such as /saude#registrar open the card and go to that section.
 useEffect(()=>{const go=()=>{const id=window.location.hash.slice(1);if(id!=='configuracoes'&&settingsArea[id]!==area)return;if(ref.current)ref.current.open=true;setOpen(true);let tries=0;const find=()=>{const target=id==='configuracoes'?ref.current:document.getElementById(id);if(target){target.scrollIntoView();/* charts above may still grow */setTimeout(()=>target.scrollIntoView(),900);}else if(tries++<150)setTimeout(find,100);};find();};go();window.addEventListener('hashchange',go);return()=>window.removeEventListener('hashchange',go);},[area]);
 return <details ref={ref} id="configuracoes" className="information-card tint-settings" onToggle={e=>{if(e.currentTarget.open)setOpen(true);}}><summary><span className="information-icon"><Settings2 strokeWidth={1.9} aria-hidden="true"/></span><span><strong>Configurações desta área</strong><small>{settingsHelp[area]}</small></span><ChevronDown className="expand-arrow" size={20} strokeWidth={1.9} aria-hidden="true"/></summary><div className="information-body">{open&&<SettingsView initial={settings} area={area} demo={demo}/>}</div></details>;
}
/** End of every area's page: its documents and dates, then its settings. */
export function AreaExtras({area,dates,demo=false}:{area:DateArea|'diario';dates?:Deadline[];demo?:boolean}){
 const settings=areaOfSettings(area);
 return <div className="information-sections area-extras">{area!=='diario'&&dates&&<DatesCard area={area} initial={dates}/>}{settings&&<AreaSettings area={settings} demo={demo}/>}</div>;
}
