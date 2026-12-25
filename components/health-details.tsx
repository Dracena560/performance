'use client';
import { HeartPulse } from 'lucide-react';
import type { Deadline } from '@/lib/life';
import { AreaExtras } from './area-extras';
import { HealthProfile } from './health-profile';
import { InfoCard } from './life-information';

/** End of Saúde: the health profile, then the area's documents and settings. */
export function HealthDetails({profile,measurements,dates,demo=false}:{profile:Record<string,unknown>;measurements:Parameters<typeof HealthProfile>[0]['measurements'];dates:Deadline[];demo?:boolean}){
 return <><div className="information-sections area-extras"><InfoCard id="perfil-saude" tint="tint-health" icon={HeartPulse} title="Perfil de saúde" help="Medidas corporais, histórico e observações"><HealthProfile initial={profile} measurements={measurements}/></InfoCard></div><AreaExtras area="saude" dates={dates} demo={demo}/></>;
}
