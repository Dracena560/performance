import { AppShell } from '@/components/app-shell';
import { HomeDashboard } from '@/components/home-dashboard';
import { greetingFor,homeDashboard } from '@/lib/home';
import { demoProfile,demoTennisLeague,demoToday,shiftDate } from '@/lib/demo-sections';
export const dynamic='force-dynamic';
export default function Page(){
 const today=demoToday();const at=(days:number,time:string)=>{const date=shiftDate(today,days);return {date,time,start:`${date}T${time||'00:00'}:00Z`,end:`${date}T${time||'00:00'}:00Z`,allDay:!time};};
 const events=[{id:'d1',title:'Corte de cabelo (exemplo)',location:'',...at(0,'10:00')},{id:'d2',title:'Reunião de equipe (exemplo)',location:'',...at(2,'09:30')},{id:'d3',title:'Jantar com amigos (exemplo)',location:'',...at(5,'')}];
 return <AppShell title="Hoje" active="hoje" demo><div className="content"><HomeDashboard demo data={homeDashboard({...demoProfile(),personal_tennis_league:demoTennisLeague()},today)} icloud={{connected:true,calendars:[{name:'Pessoal (exemplo)',error:'',count:2},{name:'Trabalho (exemplo)',error:'',count:1}],events:events.map((e,i)=>({...e,calendar:i===1?'Trabalho (exemplo)':'Pessoal (exemplo)'})),error:'',fetchedAt:new Date().toISOString()}} feedToken="" name="Visitante" greeting={greetingFor()}/></div></AppShell>;
}
