import { AppFrame } from '@/components/app-frame';
import { AreaExtras } from '@/components/area-extras';
import { JobsSection } from '@/components/jobs-section';
import { readJobs } from '@/lib/jobs';
import { datesOfArea } from '@/lib/life';
import { personalData } from '@/lib/personal-data';
import { requireModule } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Page(){
 await requireModule('trabalho_sara');const profile=await personalData();
 return <AppFrame title="Trabalho Sara"><div className="content"><header className="page-heading"><div><span className="eyebrow">CONTRATOS</span><h1>Trabalho Sara</h1><p>Condições do emprego e arquivos originais.</p></div></header><JobsSection owner="sara" initial={readJobs(profile.personal_jobs_sara)}/><AreaExtras area="trabalho_sara" dates={datesOfArea(profile.personal_dates,'trabalho_sara')}/></div></AppFrame>;
}
