import { AppFrame } from '@/components/app-frame';
import { AreaExtras } from '@/components/area-extras';
import { CoupleView } from '@/components/couple-view';
import { coupleInfo } from '@/lib/couple';
import { localDate } from '@/lib/domain';
import { datesOfArea } from '@/lib/life';
import { scopeProfile } from '@/lib/scope';
import { requireModule,storedProfile } from '@/lib/session';
export const dynamic='force-dynamic';
/** Casal gathers health, documents and contacts for both, whatever other areas the person may open. */
export default async function Page(){
 const viewer=await requireModule('casal'),profile=await storedProfile(viewer);
 return <AppFrame title="Casal"><div className="content"><CoupleView info={coupleInfo(profile)} today={localDate(new Date())}/><AreaExtras area="casal" dates={datesOfArea(scopeProfile(profile,viewer.access).personal_dates,'casal')}/></div></AppFrame>;
}
