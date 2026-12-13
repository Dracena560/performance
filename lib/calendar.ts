import ICAL from 'ical.js';
import { z } from 'zod';

/** One occurrence of a calendar event, in London local time. */
export type CalendarEvent={id:string;uid:string;endTime:string;title:string;location:string;start:string;end:string;allDay:boolean;date:string;time:string};

const londonDate=(date:Date)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
const londonTime=(date:Date)=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
const allDayDate=(time:ICAL.Time)=>`${time.year}-${String(time.month).padStart(2,'0')}-${String(time.day).padStart(2,'0')}`;

/** Reads an .ics file and lists the occurrences between `from` and `to`, repeating events included. */
export function parseCalendar(text:string,from:Date,to:Date,limit=200):CalendarEvent[]{
 const root=new ICAL.Component(ICAL.parse(text));
 for(const zone of root.getAllSubcomponents('vtimezone'))try{ICAL.TimezoneService.register(new ICAL.Timezone(zone));}catch{/* a broken zone falls back to floating time */}
 const masters=new Map<string,ICAL.Event>(),exceptions:ICAL.Event[]=[];
 for(const component of root.getAllSubcomponents('vevent')){const event=new ICAL.Event(component);if(event.isRecurrenceException())exceptions.push(event);else masters.set(event.uid,event);}
 for(const exception of exceptions){const master=masters.get(exception.uid);if(master)master.relateException(exception);}
 const out:CalendarEvent[]=[];
 const push=(event:ICAL.Event,start:ICAL.Time,end:ICAL.Time,key:string)=>{
  const allDay=start.isDate,startDate=start.toJSDate(),endDate=end.toJSDate();
  if(endDate<=from||startDate>=to)return;
  if((event.component.getFirstPropertyValue('status') as string|null)?.toUpperCase()==='CANCELLED')return;
  out.push({id:key,uid:event.uid,endTime:allDay?'':londonTime(endDate),title:event.summary||'(sem título)',location:event.location||'',start:startDate.toISOString(),end:endDate.toISOString(),allDay,date:allDay?allDayDate(start):londonDate(startDate),time:allDay?'':londonTime(startDate)});
 };
 for(const event of masters.values()){
  if(!event.startDate)continue;
  const end=event.endDate??event.startDate;
  if(!event.isRecurring()){push(event,event.startDate,end,event.uid);continue;}
  const iterator=event.iterator();let next:ICAL.Time|null;let guard=0;
  while((next=iterator.next())&&guard++<2000){
   if(next.toJSDate()>=to)break;
   const details=event.getOccurrenceDetails(next);
   push(details.item,details.startDate,details.endDate,`${event.uid}:${next.toString()}`);
  }
 }
 return out.sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title)).slice(0,limit);
}

/**
 * The site's calendar, kept in the same shape as an Apple Calendar (iCalendar) event so the Muse AI can merge it with iCloud.
 * Times are London local time: "2026-12-14T09:30"; all-day events use only the date and `end` is the last day (inclusive).
 */
const when=z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/,'Use YYYY-MM-DD ou YYYY-MM-DDTHH:MM (horário de Londres).');
export const calendarEventSchema=z.object({
 uid:z.string().trim().min(1).max(300),
 title:z.string().max(500).default(''),
 start:when,
 end:z.union([when,z.literal('')]).default(''),
 allDay:z.boolean().default(false),
 location:z.string().max(500).default(''),
 notes:z.string().max(5000).default(''),
 url:z.string().max(2000).default(''),
 calendar:z.string().max(100).default(''),
 rrule:z.string().max(500).regex(/^(RRULE:)?[A-Z]+=[^\r\n]*$|^$/,'Use uma RRULE do iCalendar, ex.: FREQ=WEEKLY;BYDAY=MO').default(''),
 exdates:z.array(when).max(500).default([]),
 alarms:z.array(z.number().int().min(0).max(40320)).max(5).default([]),
 status:z.enum(['CONFIRMED','TENTATIVE','CANCELLED']).default('CONFIRMED'),
 updatedAt:z.string().max(40).default(''),
});
export const calendarSchema=z.object({name:z.string().max(100).default('Agenda'),events:z.array(calendarEventSchema).max(5000).default([])});
export type CalendarEntry=z.infer<typeof calendarEventSchema>;
export type StoredCalendar=z.infer<typeof calendarSchema>;
export function readCalendar(value:unknown):StoredCalendar{const parsed=calendarSchema.safeParse(value??{});return parsed.success?parsed.data:calendarSchema.parse({});}
/** A date-only start is always all-day; an all-day event drops any time. */
export function normalizeEntry(input:unknown,now=new Date()):CalendarEntry{
 const entry=calendarEventSchema.parse(input),allDay=entry.allDay||!entry.start.includes('T');
 const cut=(value:string)=>allDay?value.slice(0,10):value;
 return {...entry,allDay,start:cut(entry.start),end:entry.end?cut(entry.end):'',rrule:entry.rrule.replace(/^RRULE:/,''),exdates:entry.exdates.map(cut),updatedAt:entry.updatedAt||now.toISOString()};
}
/** Adds or replaces events by uid. */
export function upsertEvents(calendar:StoredCalendar,inputs:unknown[],now=new Date()){
 const events=[...calendar.events],created:string[]=[],updated:string[]=[];
 for(const input of inputs){const entry=normalizeEntry(input,now),index=events.findIndex(e=>e.uid===entry.uid);if(index<0){events.push(entry);created.push(entry.uid);}else{events[index]=entry;updated.push(entry.uid);}}
 if(events.length>5000)throw new Error('A agenda passaria de 5000 eventos.');
 return {calendar:{...calendar,events},created,updated};
}

const escape=(value:string)=>value.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m);
const fold=(line:string)=>{const parts:string[]=[];let rest=line;while(rest.length>73){parts.push(rest.slice(0,73));rest=' '+rest.slice(73);}parts.push(rest);return parts.join('\r\n');};
const compact=(value:string)=>value.replace(/-/g,'').replace(/:/g,'')+(value.includes('T')?'00':'');
const plusDay=(date:string)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);};
const plusHour=(value:string)=>{const [date,time]=value.split('T');const [h,m]=time.split(':').map(Number);return h<23?`${date}T${String(h+1).padStart(2,'0')}:${String(m).padStart(2,'0')}`:`${plusDay(date)}T00:${String(m).padStart(2,'0')}`;};
const london=['BEGIN:VTIMEZONE','TZID:Europe/London','BEGIN:DAYLIGHT','TZOFFSETFROM:+0000','TZOFFSETTO:+0100','TZNAME:BST','DTSTART:19810329T010000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','END:DAYLIGHT','BEGIN:STANDARD','TZOFFSETFROM:+0100','TZOFFSETTO:+0000','TZNAME:GMT','DTSTART:19961027T020000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','END:STANDARD','END:VTIMEZONE'];
const stamp=(date:Date)=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
/** Writes the events as an .ics file (VTIMEZONE, RRULE, EXDATE and alarms included), the format Apple Calendar reads. */
export function buildCalendar(name:string,entries:CalendarEntry[],now=new Date()){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//performance//agenda//PT','CALSCALE:GREGORIAN','METHOD:PUBLISH',`X-WR-CALNAME:${escape(name)}`,'X-WR-TIMEZONE:Europe/London','REFRESH-INTERVAL;VALUE=DURATION:PT1H','X-PUBLISHED-TTL:PT1H',...london];
 for(const entry of entries){
  const e=normalizeEntry(entry,now);
  lines.push('BEGIN:VEVENT',`UID:${escape(e.uid)}`,`DTSTAMP:${stamp(now)}`);
  if(e.updatedAt&&!Number.isNaN(Date.parse(e.updatedAt)))lines.push(`LAST-MODIFIED:${stamp(new Date(e.updatedAt))}`);
  if(e.allDay)lines.push(`DTSTART;VALUE=DATE:${compact(e.start)}`,`DTEND;VALUE=DATE:${compact(plusDay(e.end&&e.end>=e.start?e.end:e.start))}`);
  else{const end=e.end&&e.end.includes('T')&&e.end>e.start?e.end:plusHour(e.start);lines.push(`DTSTART;TZID=Europe/London:${compact(e.start)}`,`DTEND;TZID=Europe/London:${compact(end)}`);}
  lines.push(`SUMMARY:${escape(e.title)}`);
  if(e.location)lines.push(`LOCATION:${escape(e.location)}`);
  if(e.notes)lines.push(`DESCRIPTION:${escape(e.notes)}`);
  if(e.url)lines.push(`URL:${e.url.replace(/[\r\n]/g,'')}`);
  if(e.calendar)lines.push(`CATEGORIES:${escape(e.calendar)}`);
  if(e.status!=='CONFIRMED')lines.push(`STATUS:${e.status}`);
  if(e.rrule)lines.push(`RRULE:${e.rrule}`);
  for(const date of e.exdates)lines.push(e.allDay?`EXDATE;VALUE=DATE:${compact(date.slice(0,10))}`:`EXDATE;TZID=Europe/London:${compact(date.includes('T')?date:date+'T'+e.start.slice(11))}`);
  for(const minutes of e.alarms)lines.push('BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${escape(e.title)}`,`TRIGGER:-PT${minutes}M`,'END:VALARM');
  lines.push('END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.map(fold).join('\r\n')+'\r\n';
}

/** Each occurrence between `from` and `to` (repeats expanded), with the event it came from. */
export function occurrences(entries:CalendarEntry[],from:Date,to:Date,limit=500){
 if(!entries.length)return [];
 const byUid=new Map(entries.map(e=>[e.uid,e]));
 return parseCalendar(buildCalendar('x',entries),from,to,limit).map(o=>{const e=byUid.get(o.uid);return {...o,calendar:e?.calendar??'',notes:e?.notes??'',status:e?.status??'CONFIRMED'};});
}
