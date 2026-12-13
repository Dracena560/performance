import { AppShell } from '@/components/app-shell';
import { HomeDashboard } from '@/components/home-dashboard';
import { greetingFor,homeDashboard } from '@/lib/home';
import { demoProfile,demoTennisLeague,demoToday,shiftDate } from '@/lib/demo-sections';
export const dynamic='force-dynamic';
export default function Page(){
 const today=demoToday(),at=(days:number,time='')=>time?`${shiftDate(today,days)}T${time}`:shiftDate(today,days);
 const event=(uid:string,title:string,start:string,extra:Record<string,unknown>={})=>({uid,title,start,end:'',allDay:!start.includes('T'),location:'',notes:'',url:'',calendar:'Pessoal',rrule:'',exdates:[],alarms:[],status:'CONFIRMED' as const,updatedAt:'',...extra});
 const personal_calendar={name:'Agenda',events:[event('d1','Corte de cabelo (exemplo)',at(0,'10:00'),{end:at(0,'10:45'),location:'Centro'}),event('d2','Reunião de equipe (exemplo)',at(1,'09:30'),{end:at(1,'10:00'),calendar:'Trabalho',rrule:'FREQ=WEEKLY;COUNT=6'}),event('d3','Jantar com amigos (exemplo)',at(5))]};
 return <AppShell title="Hoje" active="hoje" demo><div className="content"><HomeDashboard demo data={homeDashboard({...demoProfile(),personal_tennis_league:demoTennisLeague(),personal_calendar},today)} feedToken="" name="Visitante" greeting={greetingFor()}/></div></AppShell>;
}
