import { AppFrame } from '@/components/app-frame';
import { HomeDashboard,type ICloudState } from '@/components/home-dashboard';
import { fetchCalendar } from '@/lib/calendar';
import { localDate } from '@/lib/domain';
import { homeDashboard,greetingFor } from '@/lib/home';
import { personalData } from '@/lib/personal-data';
import { readSettings } from '@/lib/settings';
export const dynamic='force-dynamic';

/** Hoje: contas, iCloud and site calendars, tennis and the car. */
export default async function Page(){
 const profile=await personalData();const today=localDate();const settings=readSettings(profile.personal_settings);
 const icloud:ICloudState={connected:!!settings.calendar.icloudUrl,events:[],error:'',fetchedAt:''};
 if(icloud.connected){const from=new Date(Date.now()-6*3600000),to=new Date(Date.parse(today+'T00:00:00Z')+8*86400000);try{icloud.events=(await fetchCalendar(settings.calendar.icloudUrl,from,to)).filter(e=>e.date>=today).slice(0,8);icloud.fetchedAt=new Date().toISOString();}catch(error){icloud.error=(error as Error).message;}}
 return <AppFrame title="Hoje"><div className="content"><HomeDashboard data={homeDashboard(profile,today)} icloud={icloud} feedToken={settings.calendar.feedToken} name={settings.profile.name||'Felipe'} greeting={greetingFor()}/></div></AppFrame>;
}
