import { isTennis } from '@/lib/exercise-records';
import { tennisProfileSchema } from '@/lib/tennis-club';
import { AreaExtras } from '@/components/area-extras';
import { TennisDashboard } from '@/components/tennis-dashboard';
import { AppFrame } from '@/components/app-frame';
import { datesOfArea } from '@/lib/life';
import { requireModule,visibleProfile } from '@/lib/session';
import { readLeague } from '@/lib/tennis-league';
export const dynamic='force-dynamic';
export default async function Page(){
 const viewer=await requireModule('tenis'),{db,userId}=viewer;
 const [result,profile]=await Promise.all([db.from('health_records').select('id,category,recorded_on,recorded_at,payload,source').eq('user_id',userId).in('category',['tennis','workout','activity']).order('recorded_on'),visibleProfile(viewer)]);
 const parsed=tennisProfileSchema.safeParse(profile.personal_tennis??{});
 return <AppFrame title="Tênis"><div className="content"><TennisDashboard league={readLeague(profile.personal_tennis_league)} records={(result.data??[]).filter(isTennis)} profile={parsed.success?parsed.data:tennisProfileSchema.parse({})}/><AreaExtras area="tenis" dates={datesOfArea(profile.personal_dates,'tenis')}/></div></AppFrame>;
}
