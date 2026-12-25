import { AppFrame } from '@/components/app-frame';
import { AreaExtras } from '@/components/area-extras';
import { TravelDashboard } from '@/components/personal-dashboard';
import { datesOfArea } from '@/lib/life';
import { personalData } from '@/lib/personal-data';
import { requireModule } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Page(){
 await requireModule('viagens');const profile=await personalData();
 return <AppFrame title="Viagens"><div className="content"><TravelDashboard initial={profile.personal_trips}/><AreaExtras area="viagens" dates={datesOfArea(profile.personal_dates,'viagens')}/></div></AppFrame>;
}
