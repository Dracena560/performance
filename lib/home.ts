import { financePlan,parseMoney } from './credit-card';
import { dateArea,datesSchema,nextCarPayment,reminders,type DateArea } from './life';
import { tennisProfileSchema } from './tennis-club';
import { currentSeason,readLeague,seasonStatus,standings } from './tennis-league';
import { occurrences,readCalendar,type CalendarEntry } from './calendar';

const day=(date:string)=>Date.parse(date+'T12:00:00Z');
export const daysUntil=(today:string,date:string)=>Math.round((day(date)-day(today))/86400000);
const nameOf=(text:string)=>text.trim();

export type AgendaItem={id:string;title:string;date:string;time:string;detail:string;kind:'tenis'|'liga'|'carro'|'documento'|'outro'};
export type CarCheck={key:string;label:string;date:string;days:number|null;detail:string};

/** Items the site itself schedules: tennis games, the league calendar and every deadline it knows (a year ahead). */
export function siteAgenda(profile:Record<string,any>,today:string):(AgendaItem&{minutes?:number;location?:string;group:string})[]{
 const items:(AgendaItem&{minutes?:number;location?:string;group:string})[]=[];
 const tennis=tennisProfileSchema.safeParse(profile.personal_tennis??{});
 if(tennis.success)for(const game of tennis.data.upcoming)if(!game.cancelled&&game.date>=today)items.push({id:`tennis-${game.id}`,title:`${game.type} · ${game.opponent||'Tênis'}`,date:game.date,time:game.time,detail:game.location||'Tênis',location:game.location,minutes:game.type==='Treino'||/90 min/i.test(game.notes)?90:60,kind:'tenis',group:'Tênis'});
 const league=readLeague(profile.personal_tennis_league),season=currentSeason(league,today);
 if(season&&season.end>=today)items.push({id:`league-end-${season.id}`,title:'Fim da temporada da liga',date:season.end,time:'',detail:`${season.name}${season.division?` · ${season.division}`:''}`,kind:'liga',group:'Tênis'});
 for(const r of reminders(profile,today,365))items.push({id:r.id,title:r.name,date:r.date,time:'',detail:[r.source,r.amount].filter(Boolean).join(' · '),kind:r.group==='Carro'?'carro':r.group==='Documentos e datas'?'documento':'outro',group:r.group});
 return items.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99').localeCompare(b.time||'99')||a.title.localeCompare(b.title,'pt-BR'));
}

const plusDays=(date:string,days:number)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
/** Dates the site schedules by itself (tennis, league, car, documents), written as calendar events. Bills stay in Contas. */
export function siteEntries(profile:Record<string,any>,today:string):CalendarEntry[]{
 return siteAgenda(profile,today).filter(item=>!['Contas','Gastos fixos','Cartão de crédito'].includes(item.group)&&item.id!=='car-payment').map(item=>{
  const time=/^\d{2}:\d{2}$/.test(item.time)?item.time:'';let end='';
  if(time){const total=Number(time.slice(0,2))*60+Number(time.slice(3))+(item.minutes??60),next=Math.floor(total/1440),t=total%1440;end=`${plusDays(item.date,next)}T${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;}
  return {uid:`site-${item.id}-${item.date}`.replace(/[^\w.-]/g,'-'),title:item.title,start:time?`${item.date}T${time}`:item.date,end,allDay:!time,location:item.location??'',notes:item.detail,url:'',calendar:`Site · ${item.group}`,rrule:'',exdates:[],alarms:[],status:'CONFIRMED',updatedAt:''};
 });
}
/** What the published .ics carries: the calendar plus the site's own dates. */
export function feedEntries(profile:Record<string,any>,today:string):CalendarEntry[]{return [...readCalendar(profile.personal_calendar).events,...siteEntries(profile,today)];}

export type AgendaRow={id:string;title:string;date:string;time:string;endTime:string;allDay:boolean;location:string;calendar:string;site:boolean};
/** The one agenda of the Hoje card: calendar events and site dates, from today on. */
export function calendarAgenda(profile:Record<string,any>,today:string,days=365):AgendaRow[]{
 const from=new Date(Date.parse(today+'T00:00:00Z')-3600000),to=new Date(Date.parse(plusDays(today,days)+'T23:59:00Z'));
 const own=occurrences(readCalendar(profile.personal_calendar).events,from,to,300).filter(o=>o.date>=today).map(o=>({id:o.id,title:o.title,date:o.date,time:o.time,endTime:o.endTime,allDay:o.allDay,location:o.location,calendar:o.calendar,site:false}));
 const site=siteEntries(profile,today).filter(e=>e.start.slice(0,10)>=today&&e.start.slice(0,10)<=plusDays(today,days)).map(e=>({id:e.uid,title:e.title,date:e.start.slice(0,10),time:e.allDay?'':e.start.slice(11),endTime:e.allDay?'':e.end.slice(11),allDay:e.allDay,location:e.location,calendar:e.calendar,site:true}));
 return [...own,...site].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')||a.title.localeCompare(b.title,'pt-BR'));
}

/** Everything the Hoje dashboard shows, computed from the stored profile. */
export function homeDashboard(profile:Record<string,any>,today:string){
 const finance=financePlan(profile,today);

 // Tennis: the current league season, my games still to play and the next scheduled game.
 const league=readLeague(profile.personal_tennis_league),season=currentSeason(league,today);
 const table=season?standings(league,season):[],status=season?seasonStatus(season,today):null;
 const me=league.players.find(p=>p.me),mine=table.find(r=>r.player.me)??null;
 const byId=new Map(league.players.map(p=>[p.id,p]));
 const pendingWith=me&&status?status.pending.filter(pair=>pair.includes(me.id)).map(pair=>byId.get(pair[0]===me.id?pair[1]:pair[0])).filter(p=>!!p).map(p=>({id:p!.id,name:p!.name,country:p!.country})):[];
 const results=me&&season?season.matches.filter(m=>m.home===me.id||m.away===me.id).map(m=>{const home=m.home===me.id,mineSets=home?m.homeSets:m.awaySets,theirs=home?m.awaySets:m.homeSets;return {id:m.id,opponent:byId.get(home?m.away:m.home)?.name??'?',won:mineSets>theirs,sets:`${mineSets}–${theirs}`,score:m.score,date:m.date};}).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,5):[];
 const agenda=siteAgenda(profile,today);
 const nextGames=agenda.filter(item=>item.kind==='tenis').slice(0,3);

 // Car: dates kept on the car itself, or in Documentos e datas (e.g. "MOT Eclipse").
 const car=profile.personal_car??{},extra=car.extra??{},financing=extra.financing??{};
 const parsedDates=datesSchema.safeParse(profile.personal_dates??[]),dates=parsedDates.success?parsedDates.data:[];
 const findDate=(pattern:RegExp)=>dates.filter(d=>d.date&&pattern.test(d.name)).sort((a,b)=>a.date.localeCompare(b.date)).find(d=>d.date>=today)?.date??'';
 const check=(key:string,label:string,date:string,detail=''):CarCheck=>({key,label,date,days:date?daysUntil(today,date):null,detail});
 const checks=[
  check('mot','MOT',extra.mot?.next||findDate(/\bmot\b/i)),
  check('insurance','Seguro',car.insuranceExpiry||extra.insurance?.renewal||'',extra.insurance?.monthly?`${extra.insurance.monthly}/mês`:''),
  check('permit','Permit de estacionamento',car.permitExpiry||findDate(/permit|estacionamento/i)),
  check('tax','Road tax',extra.tax?.renewal||findDate(/road tax|vehicle tax|\bved\b/i),extra.tax?.amount||''),
 ];
 const term=Number(financing.termMonths)||0,paymentDay=Number(financing.paymentDay)||0,agreement=String(financing.agreementDate??'');
 let paid=0;
 if(term&&paymentDay&&/^\d{4}-\d{2}-\d{2}$/.test(agreement)){let y=Number(agreement.slice(0,4)),m=Number(agreement.slice(5,7));for(let i=0;i<term;i++){m++;if(m>12){m=1;y++;}const last=new Date(Date.UTC(y,m,0)).getUTCDate();const date=`${y}-${String(m).padStart(2,'0')}-${String(Math.min(paymentDay,last)).padStart(2,'0')}`;if(date<=today)paid++;else break;}}
 const instalment=parseMoney(financing.instalment);
 const maintenance=[...(extra.maintenance??[])].filter((r:any)=>r?.date).sort((a:any,b:any)=>b.date.localeCompare(a.date))[0]??null;
 const rows:any[]=Array.isArray(profile.personal_finance?.rows)?profile.personal_finance.rows:[];
 const parking=rows.filter(r=>typeof r.item==='string'&&/park|estacion|ringgo|paybyphone|toll|ped[aá]gio|dart charge|congestion/i.test(r.item)).map(r=>({id:String(r.id),name:nameOf(r.item),value:typeof r.value==='number'?r.value:null,day:Number.isInteger(r.day)?r.day:null}));

 return {
  today,
  finance:{needed:finance.ter_na_conta_10_dias,payNow:finance.pagar_no_cartao_agora,debits:finance.debitos_10_dias,card:finance.cartao,surplus:finance.mensal.receita-finance.mensal.fixos-finance.mensal.variaveis,paidOff:finance.cartao_quitado_em,reserveYear:finance.previsao_12_meses.at(-1)??null,checking:finance.saldo_conta_corrente,checkingDate:finance.saldo_conta_data},
  tennis:season&&status?{season:{id:season.id,name:season.name,division:season.division,end:season.end},status:{played:status.played,total:status.total,percent:status.percent,daysLeft:status.daysLeft,state:status.state},me:mine?{position:mine.position,points:mine.points,won:mine.won,lost:mine.lost,setsWon:mine.setsWon,setsLost:mine.setsLost}:null,table:table.slice(0,5).map(r=>({id:r.player.id,name:r.player.name,country:r.player.country,played:r.played,points:r.points,me:r.player.me})),pendingWith,results,nextGames}:{season:null,status:null,me:null,table:[],pendingWith:[],results:[],nextGames},
  car:{model:String(car.model??''),registration:String(car.registration??''),checks,financing:term?{paid,term,next:nextCarPayment(financing,today),instalment}:null,maintenance:maintenance?{title:String(maintenance.title),date:String(maintenance.date),km:String(maintenance.km??'')}:null,mileage:typeof car.km==='number'?car.km:null,parking},
  agenda:calendarAgenda(profile,today).slice(0,40),
 };
}
const billGroups=['Contas','Gastos fixos','Cartão de crédito'];
const groupArea:Record<string,DateArea>={Carro:'carro',Pet:'caju',Exames:'saude',Bens:'financeiro'};
/** Next bills and next important dates, from a profile already limited to what the person may see. Tennis games stay in the owner's agenda. */
export function upcomingDates(profile:Record<string,any>,today:string,billDays=30,dateDays=365){
 const parsed=datesSchema.safeParse(profile.personal_dates??[]),areas=new Map((parsed.success?parsed.data:[]).map(d=>[`date-${d.id}`,dateArea(d)]));
 const all=reminders(profile,today,Math.max(billDays,dateDays)).map(r=>({id:r.id,name:r.name,date:r.date,days:r.days,amount:r.amount,source:r.source,area:areas.get(r.id)??groupArea[r.group]??'financeiro' as DateArea,bill:billGroups.includes(r.group)||r.id==='car-payment'}));
 return {today,bills:all.filter(r=>r.bill&&r.days<=billDays),dates:all.filter(r=>!r.bill&&r.days<=dateDays)};
}
export type UpcomingDates=ReturnType<typeof upcomingDates>;
export type HomeDashboardData=ReturnType<typeof homeDashboard>;
export function greetingFor(now=new Date()){const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',hourCycle:'h23'}).format(now));return hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite';}
