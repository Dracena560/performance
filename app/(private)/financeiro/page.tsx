import { after } from 'next/server';
import { AppFrame } from '@/components/app-frame';
import { AreaExtras } from '@/components/area-extras';
import { FinanceSections } from '@/components/finance-sections';
import { personalData } from '@/lib/personal-data';
import { localDate } from '@/lib/domain';
import { readAssets } from '@/lib/assets';
import { assetRates } from '@/lib/asset-fx';
import { readBankAccounts } from '@/lib/bank-accounts';
import { readHoldings,isoWeek } from '@/lib/holdings';
import { datesOfArea } from '@/lib/life';
import { ensureWeeklySnapshot,livePortfolio } from '@/lib/portfolio-data';
import { requireModule } from '@/lib/session';
export const dynamic='force-dynamic';
export default async function Page(){
 const {db,userId}=await requireModule('financeiro');const profile=await personalData(),holdings=readHoldings(profile.personal_holdings);
 // The weekly snapshot is also taken on the first visit of the week, in case the cron did not run; the page does not wait for it.
 if(holdings.some(h=>h.active)&&!(profile.personal_investments??[]).some((s:{id:string})=>s.id===`auto-${isoWeek(new Date())}`))after(()=>ensureWeeklySnapshot(db,userId).catch(()=>{/* prices unavailable now; try again later */}));
 // Not awaited: the prices reach the open page when the providers answer.
 const live=holdings.length?livePortfolio(holdings).then(({rows,updatedAt})=>({rows,updatedAt})).catch(()=>null):null;
 const assets=readAssets(profile.personal_assets),accounts=readBankAccounts(profile.personal_bank_accounts);const rates=await assetRates([...assets,...accounts]);
 return <AppFrame title="Financeiro"><div className="content"><FinanceSections finance={profile.personal_finance} bills={profile.personal_bills} investments={profile.personal_investments??[]} creditCard={profile.personal_credit_card} car={profile.personal_car} today={localDate()} holdings={holdings} live={live} assets={assets} accounts={accounts} rates={rates}/><AreaExtras area="financeiro" dates={datesOfArea(profile.personal_dates,'financeiro')}/></div></AppFrame>;
}
