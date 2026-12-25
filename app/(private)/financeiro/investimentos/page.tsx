import { AppFrame } from '@/components/app-frame';
import { requireModule } from '@/lib/session';
import { InvestmentsDashboard } from '@/components/investments-dashboard';
import { personalData } from '@/lib/personal-data';
export const dynamic='force-dynamic';
export default async function Page(){await requireModule('financeiro');const profile=await personalData();return <AppFrame title="Investimentos"><div className="content"><InvestmentsDashboard initial={profile.personal_investments??[]}/></div></AppFrame>}
