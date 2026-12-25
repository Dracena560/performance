import { AppFrame } from '@/components/app-frame';
import { requireModule } from '@/lib/session';
import { TravelDashboard } from '@/components/personal-dashboard';
import { personalData } from '@/lib/personal-data';
export const dynamic='force-dynamic';
export default async function Page(){await requireModule('viagens');const profile=await personalData();return <AppFrame title="Viagens"><div className="content"><TravelDashboard initial={profile.personal_trips}/></div></AppFrame>}
