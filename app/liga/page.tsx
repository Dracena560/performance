import type { Metadata } from 'next';
import { LeagueView } from '@/components/tennis-league-view';
import { PublicFrame } from '@/components/public-frame';
import { loadLeague } from '@/lib/league-data';
import { localDate } from '@/lib/domain';
import { getT } from '@/lib/i18n-server';
export const dynamic='force-dynamic';
/** Title and description follow the language chosen on the page. */
export async function generateMetadata():Promise<Metadata>{const {t}=await getT();return {title:t('league.metaTitle'),description:t('league.metaDescription')};}
export default async function Page({searchParams}:{searchParams:Promise<{season?:string}>}){
 const [league,{season}]=await Promise.all([loadLeague(),searchParams]);
 return <PublicFrame><LeagueView league={league} today={localDate()} initialSeason={season} publicMode/></PublicFrame>;
}
