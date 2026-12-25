import { AppShell } from '@/components/app-shell';
import { AreaExtras } from '@/components/area-extras';
import { CarInformation } from '@/components/car-information';
import { demoProfile } from '@/lib/demo-sections';
import { datesOfArea } from '@/lib/life';
export const dynamic='force-dynamic';
export default function Page(){
 const profile=demoProfile() as Record<string,any>;
 return <AppShell title="Carro" active="carro" demo><div className="content"><header className="page-heading"><div><span className="eyebrow">MINHA GARAGEM</span><h1>Carro</h1><p>Seguro, MOT, financiamento, manutenção e documentos.</p></div></header><CarInformation initial={profile.personal_car}/><AreaExtras area="carro" dates={datesOfArea(profile.personal_dates,'carro')} demo/></div></AppShell>;
}
