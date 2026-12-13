import { z } from 'zod';
import { assetCurrencies,type AssetCurrency } from './assets';

/** Financeiro › Contas bancárias: accounts outside the UK current account (e.g. Santander Brasil), each with its balance history. */
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/,'Use a data YYYY-MM-DD.');
export const balanceEntrySchema=z.object({date,balance:z.number().finite(),notes:z.string().trim().max(500).default('')});
export const bankAccountSchema=z.object({
 id:z.string().min(1).max(100),
 name:z.string().trim().min(1).max(120),
 bank:z.string().trim().max(120).default(''),
 country:z.string().trim().max(60).default(''),
 currency:z.enum(assetCurrencies).default('BRL'),
 /** Counted in the emergency fund (money you can reach right away). */
 emergency:z.boolean().default(false),
 history:z.array(balanceEntrySchema).max(2000).default([]),
 notes:z.string().trim().max(2000).default(''),
});
export const bankAccountsSchema=z.array(bankAccountSchema).max(50);
export type BankAccount=z.infer<typeof bankAccountSchema>;
export function readBankAccounts(value:unknown):BankAccount[]{const parsed=bankAccountsSchema.safeParse(value??[]);return parsed.success?parsed.data:[];}

/** Latest balance of the account (by date). */
export function latestBalance(account:BankAccount){return [...account.history].sort((a,b)=>a.date.localeCompare(b.date)).at(-1)??null;}

const slug=(text:string)=>text.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'conta';
/** Records a balance: finds the account by id or name (creating it when new) and replaces any balance of the same date. */
export function recordBalance(accounts:BankAccount[],input:{id?:string;name?:string;bank?:string;country?:string;currency?:AssetCurrency;balance:number;date:string;notes?:string}){
 const entry=balanceEntrySchema.parse({date:input.date,balance:input.balance,notes:input.notes??''});
 const key=(input.name??'').trim().toLowerCase();
 let account=accounts.find(a=>(input.id&&a.id===input.id)||(key&&a.name.toLowerCase()===key));
 const created=!account;
 if(!account){if(!input.name?.trim())throw new Error('Informe o nome da conta.');let id=slug(input.name);while(accounts.some(a=>a.id===id))id+='-2';account=bankAccountSchema.parse({id,name:input.name,bank:input.bank??'',country:input.country??'',currency:input.currency??'BRL'});}
 const next={...account,history:[...account.history.filter(h=>h.date!==entry.date),entry].sort((a,b)=>a.date.localeCompare(b.date))};
 return {created,account:next,accounts:created?[...accounts,next]:accounts.map(a=>a.id===next.id?next:a)};
}

/** Sum of the latest balances in pounds; accounts whose currency has no rate are listed in `missing`. */
export function bankAccountsInPounds(accounts:BankAccount[],rates:Partial<Record<AssetCurrency,number>>,onlyEmergency=false){
 let value=0,positive=0,overdrawn=0,count=0,owing=0;const missing:string[]=[];
 for(const account of accounts){if(onlyEmergency&&!account.emergency)continue;const last=latestBalance(account);if(!last)continue;const rate=account.currency==='GBP'?1:rates[account.currency];if(!rate){missing.push(account.name);continue;}const pounds=last.balance*rate;value+=pounds;if(pounds>=0){positive+=pounds;count++;}else{overdrawn-=pounds;owing++;}}
 const round=(n:number)=>Math.round(n*100)/100;
 /** positive: accounts in credit; overdrawn: what negative balances (overdraft) owe, as a positive number. */
 return {value:round(value),positive:round(positive),overdrawn:round(overdrawn),count,owing,missing};
}
