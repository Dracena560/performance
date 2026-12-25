import { AppShell } from '@/components/app-shell';
import { AreaExtras } from '@/components/area-extras';
import { TravelDashboard } from '@/components/personal-dashboard';
import { demoProfile } from '@/lib/demo-sections';
import { datesOfArea } from '@/lib/life';
export const dynamic='force-dynamic';
export default function Page(){
 const profile=demoProfile() as Record<string,any>;
 return <AppShell title="Viagens" active="viagens" demo><div className="content"><TravelDashboard initial={profile.personal_trips}/><AreaExtras area="viagens" dates={datesOfArea(profile.personal_dates,'viagens')} demo/></div></AppShell>;
}
