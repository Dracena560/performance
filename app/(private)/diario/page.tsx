import { AppFrame } from '@/components/app-frame';
import { AreaExtras } from '@/components/area-extras';
import { JournalView } from '@/components/journal-view';
import { loadJournal } from '@/lib/journal-data';
import { localDate } from '@/lib/domain';
import { requireModule } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Page(){
 const {db,userId}=await requireModule('diario');
 const entries=await loadJournal(db,userId);
 return <AppFrame title="Diário"><div className="content"><JournalView initial={entries} today={localDate()}/><AreaExtras area="diario"/></div></AppFrame>;
}
