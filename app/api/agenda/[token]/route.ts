import { timingSafeEqual } from 'node:crypto';
import { buildCalendar } from '@/lib/calendar';
import { localDate } from '@/lib/domain';
import { feedEntries } from '@/lib/home';
import { readCalendar } from '@/lib/calendar';
import { readSettings } from '@/lib/settings';
import { healthService,healthUserId } from '@/lib/supabase/server';
export const dynamic='force-dynamic';

/** The site's own calendar (.ics) for the iPhone/Mac to subscribe to. The secret token in the address is the only key. */
export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
 const {token:raw}=await params;const token=raw.replace(/\.ics$/,'');
 const userId=healthUserId();if(!userId||!process.env.SUPABASE_SERVICE_ROLE_KEY)return new Response('Not found',{status:404});
 const result=await healthService().from('health_profiles').select('profile').eq('user_id',userId).maybeSingle();
 const profile=result.data?.profile??{},saved=readSettings(profile.personal_settings).calendar.feedToken;
 const a=Buffer.from(saved),b=Buffer.from(token);
 if(!saved||a.length!==b.length||!timingSafeEqual(a,b))return new Response('Not found',{status:404});
 return new Response(buildCalendar(readCalendar(profile.personal_calendar).name,feedEntries(profile,localDate())),{headers:{'content-type':'text/calendar; charset=utf-8','cache-control':'private, max-age=900','content-disposition':'inline; filename="agenda.ics"'}});
}
