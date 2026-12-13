import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCalendar,normalizeEntry,occurrences,parseCalendar,readCalendar,upsertEvents } from '../lib/calendar';
import { feedEntries,homeDashboard,siteAgenda } from '../lib/home';
import { initialTennisLeague } from '../lib/tennis-league';
import { initialFinance } from '../lib/personal';

const ics=`BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Apple Inc.//iCloud//EN
BEGIN:VTIMEZONE
TZID:Europe/London
BEGIN:STANDARD
DTSTART:19701025T020000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
TZOFFSETFROM:+0100
TZOFFSETTO:+0000
TZNAME:GMT
END:STANDARD
BEGIN:DAYLIGHT
DTSTART:19700329T010000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
TZOFFSETFROM:+0000
TZOFFSETTO:+0100
TZNAME:BST
END:DAYLIGHT
END:VTIMEZONE
BEGIN:VEVENT
UID:haircut
DTSTART;TZID=Europe/London:20261212T100000
DTEND;TZID=Europe/London:20261212T103000
SUMMARY:Corte de cabelo
LOCATION:Centro
END:VEVENT
BEGIN:VEVENT
UID:weekly
DTSTART;TZID=Europe/London:20261130T093000
DTEND;TZID=Europe/London:20261130T100000
RRULE:FREQ=WEEKLY;BYDAY=MO
EXDATE;TZID=Europe/London:20261221T093000
SUMMARY:Reunião de equipe
END:VEVENT
BEGIN:VEVENT
UID:weekly
RECURRENCE-ID;TZID=Europe/London:20261214T093000
DTSTART;TZID=Europe/London:20261214T110000
DTEND;TZID=Europe/London:20261214T113000
SUMMARY:Reunião de equipe (adiada)
END:VEVENT
BEGIN:VEVENT
UID:dinner
DTSTART;VALUE=DATE:20261219
DTEND;VALUE=DATE:20261220
SUMMARY:Jantar de Natal
END:VEVENT
BEGIN:VEVENT
UID:old
DTSTART;TZID=Europe/London:20261101T100000
DTEND;TZID=Europe/London:20261101T110000
SUMMARY:Passado
END:VEVENT
BEGIN:VEVENT
UID:cancelled
DTSTART;TZID=Europe/London:20261213T100000
DTEND;TZID=Europe/London:20261213T110000
STATUS:CANCELLED
SUMMARY:Cancelado
END:VEVENT
END:VCALENDAR`.replace(/\n/g,'\r\n');

test('the iCloud calendar lists occurrences in London time, with repeats, exceptions and exclusions',()=>{
 const events=parseCalendar(ics,new Date('2026-12-12T00:00:00Z'),new Date('2026-12-29T00:00:00Z'));
 assert.deepEqual(events.map(e=>[e.date,e.time,e.title]),[
  ['2026-12-12','10:00','Corte de cabelo'],
  ['2026-12-14','11:00','Reunião de equipe (adiada)'],
  ['2026-12-19','','Jantar de Natal'],
  ['2026-12-28','09:30','Reunião de equipe'],
 ]);
 assert.equal(events[0].location,'Centro');
 assert.equal(events[2].allDay,true);
});

test('the site calendar is a valid .ics that reads back the same dates',()=>{
 const text=buildCalendar('Teste',[normalizeEntry({uid:'mot',title:'MOT; Eclipse, renovar',start:'2027-09-01'}),normalizeEntry({uid:'game',title:'Tênis vs Ash',start:'2026-12-16T19:00',end:'2026-12-16T20:30',location:'Court 6'})]);
 assert.match(text,/^BEGIN:VCALENDAR\r\n/);assert.match(text,/SUMMARY:MOT\\; Eclipse\\, renovar/);
 const back=parseCalendar(text,new Date('2026-12-01T00:00:00Z'),new Date('2027-12-01T00:00:00Z'));
 assert.deepEqual(back.map(e=>[e.date,e.time,e.title]),[['2026-12-16','19:00','Tênis vs Ash'],['2027-09-01','','MOT; Eclipse, renovar']]);
});

const profile={
 personal_finance:initialFinance,
 personal_credit_card:{name:'Cartão de crédito',limit:6800,dueDay:5,apr:null,margin:0,checkingBalance:3000,checkingDate:'2026-12-01',history:[{id:'c',date:'2026-12-01',balance:1000,notes:''}]},
 personal_tennis_league:initialTennisLeague(),
 personal_tennis:{upcoming:[{id:'g1',date:'2026-12-16',time:'19:00',opponent:'Ash',location:'Court 6',type:'Simples · Amistoso',notes:'',cancelled:false},{id:'g0',date:'2026-12-01',time:'19:00',opponent:'Velho',location:'',type:'Treino',notes:'',cancelled:false},{id:'g2',date:'2026-12-17',time:'19:00',opponent:'Cancelado',location:'',type:'Treino',notes:'',cancelled:true}]},
 personal_car:{model:'Eclipse Cross',registration:'AB12CDE',insuranceExpiry:'2027-09-18',permitExpiry:'2027-09-18',km:50000,extra:{financing:{agreementDate:'2026-09-15',paymentDay:'15',termMonths:'48',instalment:'£235.93'},mot:{},tax:{}}},
 personal_dates:[{id:'m',name:'MOT Eclipse',kind:'Outro',number:'',issued:'',date:'2027-09-01',url:'',notes:''},{id:'p',name:'Passaporte',kind:'Passaporte',number:'',issued:'',date:'2028-04-23',url:'',notes:''}],
};

test('the Hoje dashboard gathers money, tennis and car from the profile',()=>{
 const data=homeDashboard(profile,'2026-12-12');
 const mot=data.car.checks.find(c=>c.key==='mot')!;assert.equal(mot.date,'2027-09-01');assert.equal(mot.days,263);
 assert.equal(data.car.checks.find(c=>c.key==='tax')!.days,null);
 assert.deepEqual(data.car.financing,{paid:2,term:48,next:'2026-12-15',instalment:235.93});
 assert.equal(data.tennis.season?.id,'2026-q4');
 assert.deepEqual(data.tennis.nextGames.map(g=>g.date),['2026-12-16']);
 assert.ok(data.finance.debits.every(d=>d.date>='2026-12-12'&&d.date<='2026-12-22'));
 // The site agenda card skips bills (they are in Contas); the feed keeps everything.
 assert.ok(data.agenda.some(item=>item.title==='MOT Eclipse'));
 assert.ok(!data.agenda.some(item=>/Gastos fixos|Contas/.test(item.calendar)));
 assert.ok(siteAgenda(profile,'2026-12-12').some(item=>item.group==='Gastos fixos'));
 assert.ok(feedEntries(profile,'2026-12-12').some(item=>item.title==='Passaporte')===false,'deadlines more than a year away stay out');
 assert.ok(feedEntries(profile,'2026-12-12').some(item=>item.title==='Fim da temporada da liga'&&item.start==='2026-12-31'&&item.allDay));
 const game=data.agenda.find(item=>item.title.includes('Ash'))!;assert.equal(game.time,'19:00');assert.equal(game.endTime,'20:00');
});

test('the site calendar keeps Apple-style events, merges by uid and expands repeats in London time',()=>{
 const now=new Date('2026-12-13T10:00:00Z');
 let {calendar,created}=upsertEvents(readCalendar(undefined),[
  {uid:'ABC-123',title:'Dentista',start:'2027-03-30T09:00',end:'2027-03-30T09:45',calendar:'Casa',alarms:[30]},
  {uid:'W-1',title:'Inglês',start:'2026-12-14T18:00',end:'2026-12-14T19:00',rrule:'RRULE:FREQ=WEEKLY;COUNT=3',exdates:['2026-12-21T18:00']},
  {uid:'F-1',title:'Férias',start:'2026-12-24',end:'2026-12-26',allDay:true},
 ],now);
 assert.deepEqual(created,['ABC-123','W-1','F-1']);assert.equal(calendar.events[1].rrule,'FREQ=WEEKLY;COUNT=3');assert.equal(calendar.events[0].updatedAt,now.toISOString());
 const again=upsertEvents(calendar,[{uid:'ABC-123',title:'Dentista (remarcado)',start:'2027-03-31T10:00'}],now);
 assert.deepEqual([again.created,again.updated,again.calendar.events.length],[[],['ABC-123'],3]);
 const list=occurrences(again.calendar.events,new Date('2026-12-13T00:00:00Z'),new Date('2027-04-30T00:00:00Z'));
 assert.deepEqual(list.map(o=>[o.uid,o.date,o.time,o.endTime]),[['W-1','2026-12-14','18:00','19:00'],['F-1','2026-12-24','',''],['W-1','2026-12-28','18:00','19:00'],['ABC-123','2027-03-31','10:00','11:00']]);
 const text=buildCalendar('Agenda',again.calendar.events,now);
 assert.match(text,/BEGIN:VTIMEZONE/);assert.match(text,/DTEND;VALUE=DATE:20261227/);assert.match(text,/RRULE:FREQ=WEEKLY;COUNT=3/);assert.match(text,/EXDATE;TZID=Europe\/London:20261221T180000/);
 // Summer time: 09:00 in London is 08:00 UTC.
 const summer=occurrences([normalizeEntry({uid:'s',title:'Verão',start:'2027-07-01T09:00'})],new Date('2027-06-30T00:00:00Z'),new Date('2027-07-02T00:00:00Z'));
 assert.equal(summer[0].start,'2027-07-01T08:00:00.000Z');
 assert.throws(()=>normalizeEntry({uid:'x',start:'14/12/2026'}));
});
