'use client';
import {FinanceInsights} from './finance-insights';
import {useEffect,useState} from 'react';
import {Wallet,TrendingUp,ChevronDown} from 'lucide-react';
import {financeSchema,initialFinance,moneyTotal} from '@/lib/personal';
import {investmentsSchema} from '@/lib/investments';
import {FinanceDashboard} from './personal-dashboard';
import {InvestmentOverview} from './investment-overview';
import {InvestmentsDashboard} from './investments-dashboard';
import {CreditCardPlan} from './credit-card-plan';
import {NetWorth} from './net-worth';
import {LivePortfolio} from './live-portfolio';
import type {Holding,LiveRow} from '@/lib/holdings';
import {effectiveAssets,type Asset,type AssetCurrency} from '@/lib/assets';
import {AssetsSection} from './assets-section';
import {BankAccountsSection} from './bank-accounts-section';
import type {BankAccount} from '@/lib/bank-accounts';
import {RetirementPlan} from './retirement-plan';
const money=(value:number)=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(value);
export function FinanceSections({finance,investments,creditCard,car,today,holdings=[],liveRows=[],liveAt=null,demo=false,assets=[],rates={},accounts=[]}:{accounts?:BankAccount[];finance:unknown;investments:unknown;creditCard:unknown;car:unknown;today:string;holdings?:Holding[];liveRows?:LiveRow[];liveAt?:string|null;demo?:boolean;assets?:Asset[];rates?:Partial<Record<AssetCurrency,number>>}){
 const parsed=financeSchema.safeParse(finance);const [data,setData]=useState(parsed.success?parsed.data:initialFinance);
 useEffect(()=>{const parsed=financeSchema.safeParse(finance);if(parsed.success)setData(parsed.data);},[finance]);
 const history=investmentsSchema.parse(investments);
 const total=moneyTotal(data.rows);
 const goods=effectiveAssets(assets,today);
 const liveTotal=liveRows.length&&liveRows.every(r=>r.valueGBP!==null)?liveRows.reduce((t,r)=>t+(r.valueGBP??0),0):null;
 const stats:[string,number][]=[['Despesas mensais',total],['Enviar para Wise',moneyTotal(data.rows.filter(r=>r.payment==='Wise Jar'))],['Débito Santander',moneyTotal(data.rows.filter(r=>r.payment==='Direct Debit Santander'))],['Saldo para guardar',data.incomeFelipe+data.incomeSara-total]];
 return <div className="finance-page">
  <header className="page-heading"><div><span className="eyebrow">SEU PATRIMÔNIO</span><h1>Financeiro</h1><p>Resumos à vista. Abra cada seção para consultar os detalhes.</p></div></header>
  <NetWorth investments={history} creditCard={creditCard} car={car} finance={data} goods={goods} rates={rates} liveTotal={liveTotal} accounts={accounts}/>
  <RetirementPlan investments={history} creditCard={creditCard} car={car} finance={data} goods={goods} rates={rates} liveTotal={liveTotal} demo={demo}/>
  <CreditCardPlan initial={creditCard} finance={data} car={car} today={today}/>
  <FinanceInsights data={data} history={history}/>
  <details className="information-card finance-expand">
   <summary>
    <span className="finance-expand-heading"><span className="information-icon" aria-hidden><Wallet/></span><strong>Tabela de gastos</strong><ChevronDown className="expand-arrow" aria-hidden/></span>
    <span className="finance-expand-stats">{stats.map(([name,value])=><span key={name}><small>{name}</small><b>{money(value)}</b></span>)}</span>
   </summary>
   <div className="information-body"><FinanceDashboard initial={finance} embedded hideSummary onChange={setData}/></div>
  </details>
  <details className="information-card finance-expand finance-expand-invest" id="investimentos">
   <summary>
    <span className="finance-expand-heading"><span className="information-icon" aria-hidden><TrendingUp/></span><strong>Investimentos</strong><ChevronDown className="expand-arrow" aria-hidden/></span>
    <InvestmentOverview history={history} compact/>
   </summary>
   <div className="information-body finance-page"><LivePortfolio initial={holdings} rows={liveRows} updatedAt={liveAt} history={history} demo={demo}/><InvestmentOverview history={history} hideTotals/><InvestmentsDashboard initial={history} embedded/></div>
  </details>
  <BankAccountsSection initial={accounts} rates={rates} demo={demo}/>
  <AssetsSection initial={assets} rates={rates} demo={demo}/>
 </div>;
}
