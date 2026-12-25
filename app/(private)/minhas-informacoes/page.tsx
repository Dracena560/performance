import { AppFrame } from '@/components/app-frame';
import { MyInformation } from '@/components/my-information';
import { personalData } from '@/lib/personal-data';
import { requireViewer } from '@/lib/session';
import { readSettings } from '@/lib/settings';
export const dynamic='force-dynamic';
/** Open to everyone signed in: each person sees only their own details here. */
export default async function Page(){
 const {access}=await requireViewer(),profile=await personalData();
 return <AppFrame title="Minhas informações"><div className="content"><MyInformation profile={{personal_me:profile.personal_me,personal_dates:profile.personal_dates,personal_preferences:profile.personal_preferences}} name={access.owner?readSettings(profile.personal_settings).profile.name||'Felipe':access.name}/></div></AppFrame>;
}
