import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bankAccountsInPounds,latestBalance,readBankAccounts,recordBalance } from '../lib/bank-accounts';
import { emergencyFund,netWorth } from '../lib/net-worth';
import { readCreditCard } from '../lib/credit-card';
import { initialFinance } from '../lib/personal';

test('a balance creates the account by name, then updates it; the same date replaces the old value',()=>{
 let r=recordBalance(readBankAccounts(undefined),{name:'Santander Brasil',bank:'Santander',country:'Brasil',balance:1000,date:'2026-12-01'});
 assert.equal(r.created,true);assert.equal(r.account.id,'santander-brasil');assert.equal(r.account.currency,'BRL');
 r=recordBalance(r.accounts,{name:'santander brasil',balance:1500.5,date:'2026-12-13'});assert.equal(r.created,false);
 r=recordBalance(r.accounts,{id:'santander-brasil',balance:1400,date:'2026-12-13'});
 assert.equal(r.accounts.length,1);assert.deepEqual(r.account.history.map(h=>[h.date,h.balance]),[['2026-12-01',1000],['2026-12-13',1400]]);
 assert.equal(latestBalance(r.account)?.balance,1400);
 assert.throws(()=>recordBalance([],{balance:1,date:'2026-12-13'}),/nome/);
 assert.throws(()=>recordBalance([],{name:'X',balance:1,date:'13/12/2026'}));
});

test('accounts enter the net worth in pounds and, when marked, the emergency fund',()=>{
 const {accounts}=recordBalance([],{name:'Santander Brasil',balance:10000,date:'2026-12-13'});
 assert.deepEqual(bankAccountsInPounds(accounts,{}).missing,['Santander Brasil']);
 const n=netWorth({investments:[],card:readCreditCard({}),car:{},accounts,rates:{BRL:0.14}});
 assert.deepEqual(n.assets.find(l=>l.label==='Contas bancárias')?.value,1400);
 const red=recordBalance(accounts,{id:'santander-brasil',balance:-3297.41,date:'2026-12-14'}).accounts;
 const m=netWorth({investments:[],card:readCreditCard({}),car:{},accounts:red,rates:{BRL:0.14}});
 assert.equal(m.assets.some(l=>l.label==='Contas bancárias'),false);assert.equal(m.liabilities.find(l=>l.label==='Contas no negativo')?.value,461.64);
 const card=readCreditCard({});
 assert.equal(emergencyFund({investments:[],card,finance:initialFinance,accounts,rates:{BRL:0.14}}).other,0);
 assert.equal(emergencyFund({investments:[],card,finance:initialFinance,accounts:[{...accounts[0],emergency:true}],rates:{BRL:0.14}}).other,1400);
});
