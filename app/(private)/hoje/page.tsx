import { AppFrame } from '@/components/app-frame';
import { GuestHome,HomeDashboard } from '@/components/home-dashboard';
import { localDate } from '@/lib/domain';
import { homeDashboard,greetingFor,upcomingDates } from '@/lib/home';
import { requireViewer } from '@/lib/session';
import { personalData } from '@/lib/personal-data';
import { readSettings } from '@/lib/settings';
export const dynamic='force-dynamic';

/** Hoje: contas, the agenda, tennis and the car; guests get their own version, without the agenda. */
export default async function Page(){
 const {access}=await requireViewer();const profile=await personalData();const today=localDate();const settings=readSettings(profile.personal_settings);
 if(!access.owner)return <AppFrame title="Hoje"><div className="content"><GuestHome data={upcomingDates(profile,today)} name={access.name} greeting={greetingFor()}/></div></AppFrame>;
 return <AppFrame title="Hoje"><div className="content"><HomeDashboard data={homeDashboard(profile,today)} feedToken={settings.calendar.feedToken} name={settings.profile.name||'Felipe'} greeting={greetingFor()}/></div></AppFrame>;
}
