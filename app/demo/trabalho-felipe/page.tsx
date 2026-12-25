import { AppShell } from '@/components/app-shell';
import { AreaExtras } from '@/components/area-extras';
import { JobsSection } from '@/components/jobs-section';
import { readJobs } from '@/lib/jobs';
import { demoProfile } from '@/lib/demo-sections';
import { datesOfArea } from '@/lib/life';
export const dynamic='force-dynamic';
export default function Page(){
 const profile=demoProfile() as Record<string,any>;
 return <AppShell title="Trabalho Felipe" active="trabalho-felipe" demo><div className="content"><header className="page-heading"><div><span className="eyebrow">CONTRATOS</span><h1>Trabalho Felipe</h1><p>Condições do emprego e arquivos originais.</p></div></header><JobsSection owner="felipe" initial={readJobs(profile.personal_jobs)} demo/><AreaExtras area="trabalho" dates={datesOfArea(profile.personal_dates,'trabalho')} demo/></div></AppShell>;
}
