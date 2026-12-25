import { AppShell } from '@/components/app-shell';
import { AreaExtras } from '@/components/area-extras';
import { CoupleView } from '@/components/couple-view';
import { coupleInfo } from '@/lib/couple';
import { demoProfile,demoToday } from '@/lib/demo-sections';
import { datesOfArea } from '@/lib/life';
export const dynamic='force-dynamic';
export default function Page(){
 const profile=demoProfile() as Record<string,any>;
 return <AppShell title="Casal" active="casal" demo><div className="content"><CoupleView demo info={coupleInfo(profile)} today={demoToday()}/><AreaExtras area="casal" dates={datesOfArea(profile.personal_dates,'casal')} demo/></div></AppShell>;
}
