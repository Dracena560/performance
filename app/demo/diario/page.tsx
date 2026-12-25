import { AppShell } from '@/components/app-shell';
import { AreaExtras } from '@/components/area-extras';
import { JournalView } from '@/components/journal-view';
import { demoJournal,demoToday } from '@/lib/demo-sections';
export const dynamic='force-dynamic';
export default function Page(){return <AppShell title="Diário" active="diario" demo><div className="content"><JournalView demo initial={demoJournal()} today={demoToday()}/><AreaExtras area="diario" demo/></div></AppShell>;}
