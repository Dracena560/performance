import { AppFrame } from '@/components/app-frame';
import { AreaExtras } from '@/components/area-extras';
import { DogView } from '@/components/dog-view';
import { personalData } from '@/lib/personal-data';
import { readDog } from '@/lib/dog';
import { walksFromWorkouts } from '@/lib/dog-food';
import { localDate } from '@/lib/domain';
import { datesOfArea } from '@/lib/life';
import { requireModule } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Page(){
 const {db,userId}=await requireModule('caju');const profile=await personalData();const today=localDate();const since=new Date(Date.parse(today+'T12:00:00Z')-120*86400000).toISOString().slice(0,10);
 const records=await db.from('health_records').select('id,category,recorded_on,payload').eq('user_id',userId).in('category',['workout','activity']).gte('recorded_on',since);
 return <AppFrame title="Caju"><div className="content"><DogView initial={readDog(profile.personal_dog)} today={today} walks={walksFromWorkouts(records.data??[])}/><AreaExtras area="caju" dates={datesOfArea(profile.personal_dates,'caju')}/></div></AppFrame>;
}
