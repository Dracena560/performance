import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCalendar,normalizeCalendarUrl,parseCalendar } from '../lib/calendar';
import { feedItems,homeDashboard,siteAgenda } from '../lib/home';
import { calendarLinks,readSettings } from '../lib/settings';
import { calendarName } from '../lib/calendar';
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

test('only public calendar links from calendar providers are accepted',()=>{
 assert.equal(normalizeCalendarUrl('webcal://p123-caldav.icloud.com/published/2/abc'),'https://p123-caldav.icloud.com/published/2/abc');
 assert.equal(normalizeCalendarUrl('  '),'');
 assert.throws(()=>normalizeCalendarUrl('https://example.com/cal.ics'),/iCloud/);
 assert.throws(()=>normalizeCalendarUrl('http://169.254.169.254/latest'),/iCloud/);
 assert.throws(()=>normalizeCalendarUrl('não é link'),/link completo/);
});

test('the site calendar is a valid .ics that reads back the same dates',()=>{
 const text=buildCalendar('Teste',[{id:'mot',title:'MOT; Eclipse, renovar',date:'2027-09-01'},{id:'game',title:'Tênis vs Ash',date:'2026-12-16',time:'19:00',minutes:90,location:'Court 6'}]);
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
 assert.ok(!data.agenda.some(item=>item.group==='Gastos fixos'));
 assert.ok(siteAgenda(profile,'2026-12-12').some(item=>item.group==='Gastos fixos'));
 assert.ok(feedItems(profile,'2026-12-12').some(item=>item.title==='Passaporte'&&item.date==='2028-04-23')===false,'deadlines more than a year away stay out');
 assert.ok(feedItems(profile,'2026-12-12').some(item=>item.title==='Fim da temporada da liga'&&item.date==='2026-12-31'));
});

test('several calendars can be connected; the old single link still counts',()=>{
 const settings=readSettings({calendar:{icloudUrl:'https://a.icloud.com/1',icloudUrls:['https://b.icloud.com/2','https://a.icloud.com/1']}});
 assert.deepEqual(calendarLinks(settings),['https://b.icloud.com/2','https://a.icloud.com/1']);
 assert.deepEqual(calendarLinks(readSettings(undefined)),[]);
 assert.equal(calendarName('BEGIN:VCALENDAR\r\nX-WR-CALNAME:Trabalho\\, casa\r\nEND:VCALENDAR'),'Trabalho, casa');
});
