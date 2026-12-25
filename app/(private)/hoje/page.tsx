import { AppFrame } from '@/components/app-frame';
import { HomeDashboard } from '@/components/home-dashboard';
import { localDate } from '@/lib/domain';
import { homeDashboard,greetingFor } from '@/lib/home';
import { requireViewer } from '@/lib/session';
import { personalData } from '@/lib/personal-data';
import { readSettings } from '@/lib/settings';
export const dynamic='force-dynamic';

/** Hoje: contas, the agenda, tennis and the car. */
export default async function Page(){
 const {access}=await requireViewer();const profile=await personalData();const today=localDate();const settings=readSettings(profile.personal_settings);
 return <AppFrame title="Hoje"><div className="content"><HomeDashboard data={homeDashboard(profile,today)} feedToken={settings.calendar.feedToken} name={access.owner?settings.profile.name||'Felipe':access.name} greeting={greetingFor()}/></div></AppFrame>;
}
