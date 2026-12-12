import { AppFrame } from '@/components/app-frame';
import { HomeDashboard,type ICloudState } from '@/components/home-dashboard';
import { fetchCalendar } from '@/lib/calendar';
import { localDate } from '@/lib/domain';
import { homeDashboard,greetingFor } from '@/lib/home';
import { personalData } from '@/lib/personal-data';
import { calendarLinks,readSettings } from '@/lib/settings';
export const dynamic='force-dynamic';

/** Hoje: contas, iCloud and site calendars, tennis and the car. */
export default async function Page(){
 const profile=await personalData();const today=localDate();const settings=readSettings(profile.personal_settings);
 // Every connected calendar is read at once; one that fails does not hide the others.
 const links=calendarLinks(settings),from=new Date(Date.now()-6*3600000),to=new Date(Date.parse(today+'T00:00:00Z')+8*86400000);
 const results=await Promise.all(links.map(url=>fetchCalendar(url,from,to).then(r=>({...r,error:''}),(error:Error)=>({name:'',events:[],error:error.message}))));
 const icloud:ICloudState={connected:links.length>0,calendars:results.map((r,i)=>({name:r.name||`Agenda ${i+1}`,error:r.error,count:r.events.length})),events:results.flatMap((r,i)=>r.events.map(e=>({...e,id:`${i}:${e.id}`,calendar:r.name||`Agenda ${i+1}`}))).filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')).slice(0,20),error:results.length&&results.every(r=>r.error)?results[0].error:'',fetchedAt:new Date().toISOString()};
 return <AppFrame title="Hoje"><div className="content"><HomeDashboard data={homeDashboard(profile,today)} icloud={icloud} feedToken={settings.calendar.feedToken} name={settings.profile.name||'Felipe'} greeting={greetingFor()}/></div></AppFrame>;
}
