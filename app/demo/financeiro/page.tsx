import { AppShell } from '@/components/app-shell';
import { FinanceSections } from '@/components/finance-sections';
import { demoGoods,demoFinance,demoInvestments,demoCar,demoCreditCard,demoToday,demoPortfolio,shiftDate } from '@/lib/demo-sections';
export const dynamic='force-dynamic';
export default function Page(){const live=demoPortfolio();return <AppShell title="Financeiro" active="financeiro" demo><div className="content"><FinanceSections finance={demoFinance()} investments={demoInvestments()} creditCard={demoCreditCard()} car={demoCar()} today={demoToday()} demo holdings={live.holdings} liveRows={live.rows} liveAt={live.updatedAt} assets={demoGoods()} accounts={[{id:'santander-brasil',name:'Santander Brasil (exemplo)',bank:'Santander',country:'Brasil',currency:'BRL',emergency:false,notes:'',history:[{date:shiftDate(demoToday(),-30),balance:8200,notes:''},{date:demoToday(),balance:9350.4,notes:''}]}]} rates={{GBP:1,BRL:0.149}}/></div></AppShell>}
