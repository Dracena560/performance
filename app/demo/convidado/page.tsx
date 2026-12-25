import { AppShell } from '@/components/app-shell';
import { GuestHome } from '@/components/home-dashboard';
import { SettingsProvider } from '@/components/settings-context';
import { suggestedModules,type Access } from '@/lib/access';
import { demoProfile,demoToday } from '@/lib/demo-sections';
import { greetingFor,upcomingDates } from '@/lib/home';
import { scopeProfile } from '@/lib/scope';
import { defaultSettings } from '@/lib/settings';
export const dynamic='force-dynamic';
/** What someone invited by the owner sees in Hoje. */
export default function Page(){
 const access:Access={owner:false,id:'demo',name:'Convidada',modules:[...suggestedModules]};
 return <SettingsProvider settings={defaultSettings} access={access}><AppShell title="Hoje" active="hoje" demo><div className="content"><GuestHome data={upcomingDates(scopeProfile(demoProfile(),access),demoToday())} name={access.name} greeting={greetingFor()}/></div></AppShell></SettingsProvider>;
}
