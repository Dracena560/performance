import { AppFrame } from '@/components/app-frame';
import { ExerciseDashboard } from '@/components/exercise-dashboard';
import { requireModule,visibleProfile } from '@/lib/session';
import { localDate } from '@/lib/domain';
import { readDog } from '@/lib/dog';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{date?:string}>}){
 const params=await searchParams,date=params.date&&/^\d{4}-\d{2}-\d{2}$/.test(params.date)?params.date:localDate();
 const viewer=await requireModule('saude'),{db,userId}=viewer;
 const [result,profile]=await Promise.all([db.from('health_records').select('id,category,recorded_on,recorded_at,payload,source').eq('user_id',userId).in('category',['activity','workout','tennis','daily_metrics']).order('recorded_on',{ascending:false}).order('recorded_at',{ascending:false}).limit(1000),visibleProfile(viewer)]);
 const dog=readDog(profile.personal_dog);
 return <AppFrame title="Exercícios"><div className="content"><ExerciseDashboard dogName={dog.name} dogActivities={dog.activities} date={date} records={result.data??[]}/></div></AppFrame>;
}
