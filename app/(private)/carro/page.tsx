import { AppFrame } from '@/components/app-frame';
import { AreaExtras } from '@/components/area-extras';
import { CarInformation } from '@/components/car-information';
import { datesOfArea } from '@/lib/life';
import { personalData } from '@/lib/personal-data';
import { requireModule } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Page(){
 await requireModule('carro');const profile=await personalData();
 return <AppFrame title="Carro"><div className="content"><header className="page-heading"><div><span className="eyebrow">MINHA GARAGEM</span><h1>Carro</h1><p>Seguro, MOT, financiamento, manutenção e documentos.</p></div></header><CarInformation initial={profile.personal_car}/><AreaExtras area="carro" dates={datesOfArea(profile.personal_dates,'carro')}/></div></AppFrame>;
}
