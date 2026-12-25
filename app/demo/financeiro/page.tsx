import { AppShell } from '@/components/app-shell';
import { AreaExtras } from '@/components/area-extras';
import { FinanceSections } from '@/components/finance-sections';
import { datesOfArea } from '@/lib/life';
import { demoBills,demoDates,demoGoods,demoFinance,demoInvestments,demoCar,demoCreditCard,demoToday,demoPortfolio,shiftDate } from '@/lib/demo-sections';
export const dynamic='force-dynamic';
export default function Page(){const live=demoPortfolio();return <AppShell title="Financeiro" active="financeiro" demo><div className="content"><FinanceSections bills={demoBills()} finance={demoFinance()} investments={demoInvestments()} creditCard={demoCreditCard()} car={demoCar()} today={demoToday()} demo holdings={live.holdings} live={{rows:live.rows,updatedAt:live.updatedAt}} assets={demoGoods()} accounts={[{id:'santander-brasil',name:'Santander Brasil (exemplo)',bank:'Santander',country:'Brasil',currency:'BRL',emergency:false,notes:'',history:[{date:shiftDate(demoToday(),-30),balance:8200,notes:''},{date:demoToday(),balance:9350.4,notes:''}]}]} rates={{GBP:1,BRL:0.149}}/><AreaExtras area="financeiro" dates={datesOfArea(demoDates(),'financeiro')} demo/></div></AppShell>}
