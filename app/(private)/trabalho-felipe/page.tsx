import { AppFrame } from '@/components/app-frame';
import { AreaExtras } from '@/components/area-extras';
import { JobsSection } from '@/components/jobs-section';
import { readJobs } from '@/lib/jobs';
import { datesOfArea } from '@/lib/life';
import { personalData } from '@/lib/personal-data';
import { requireModule } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Page(){
 await requireModule('trabalho');const profile=await personalData();
 return <AppFrame title="Trabalho Felipe"><div className="content"><header className="page-heading"><div><span className="eyebrow">CONTRATOS</span><h1>Trabalho Felipe</h1><p>Condições do emprego e arquivos originais.</p></div></header><JobsSection owner="felipe" initial={readJobs(profile.personal_jobs)}/><AreaExtras area="trabalho" dates={datesOfArea(profile.personal_dates,'trabalho')}/></div></AppFrame>;
}
