import ICAL from 'ical.js';

/** One occurrence of a calendar event, in London local time. */
export type CalendarEvent={id:string;title:string;location:string;start:string;end:string;allDay:boolean;date:string;time:string};

/** Public calendar links we read. Only calendar providers, so the site never fetches arbitrary addresses. */
const allowedHosts=[/(^|\.)icloud\.com$/i,/^calendar\.google\.com$/i,/^outlook\.(live|office365)\.com$/i,/^outlook\.office\.com$/i];
export function normalizeCalendarUrl(input:string){
 const text=input.trim();if(!text)return '';
 let url:URL;try{url=new URL(text.replace(/^webcals?:\/\//i,'https://'));}catch{throw new Error('Cole o link completo da agenda pública (começa com webcal:// ou https://).');}
 if(url.protocol!=='https:'&&url.protocol!=='http:')throw new Error('Use o link webcal:// ou https:// da agenda pública.');
 url.protocol='https:';
 if(!allowedHosts.some(host=>host.test(url.hostname)))throw new Error('Use o link público do iCloud (ou Google/Outlook).');
 return url.toString();
}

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
  out.push({id:key,title:event.summary||'(sem título)',location:event.location||'',start:startDate.toISOString(),end:endDate.toISOString(),allDay,date:allDay?allDayDate(start):londonDate(startDate),time:allDay?'':londonTime(startDate)});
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

/** Name the calendar app gave the calendar (X-WR-CALNAME), if any. */
export function calendarName(text:string){const match=text.match(/^X-WR-CALNAME:(.*)$/m);return match?match[1].trim().replace(/\\([,;\\])/g,'$1'):'';}

/** Downloads the public calendar; Next caches it for 15 minutes. */
export async function fetchCalendar(url:string,from:Date,to:Date){
 const response=await fetch(url,{next:{revalidate:900},headers:{accept:'text/calendar'},signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw new Error(`A agenda respondeu ${response.status}.`);
 const text=await response.text();if(!text.includes('BEGIN:VCALENDAR'))throw new Error('O link não é de uma agenda (.ics).');
 return {name:calendarName(text),events:parseCalendar(text,from,to)};
}

/** Item for the calendar the site publishes: all-day when there is no time (London). */
export type FeedItem={id:string;title:string;date:string;time?:string;minutes?:number;description?:string;location?:string};
const escape=(value:string)=>value.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m);
const fold=(line:string)=>{const parts:string[]=[];let rest=line;while(rest.length>73){parts.push(rest.slice(0,73));rest=' '+rest.slice(73);}parts.push(rest);return parts.join('\r\n');};
const compact=(date:string)=>date.replace(/-/g,'');
const plusDay=(date:string)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);};
const addMinutes=(date:string,time:string,minutes:number)=>{const [h,m]=time.split(':').map(Number);const total=h*60+m+minutes;const day=Math.floor(total/1440);let d=date;for(let i=0;i<day;i++)d=plusDay(d);const t=total%1440;return {date:d,time:`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`};};
export function buildCalendar(name:string,items:FeedItem[],stamp=new Date()){
 const now=stamp.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//performance//agenda//PT','CALSCALE:GREGORIAN','METHOD:PUBLISH',`X-WR-CALNAME:${escape(name)}`,'X-WR-TIMEZONE:Europe/London','REFRESH-INTERVAL;VALUE=DURATION:PT1H','X-PUBLISHED-TTL:PT1H'];
 for(const item of items){
  lines.push('BEGIN:VEVENT',`UID:${item.id.replace(/[^\w.-]/g,'-')}@performance`,`DTSTAMP:${now}`);
  if(item.time&&/^\d{2}:\d{2}$/.test(item.time)){const end=addMinutes(item.date,item.time,item.minutes??60);lines.push(`DTSTART;TZID=Europe/London:${compact(item.date)}T${item.time.replace(':','')}00`,`DTEND;TZID=Europe/London:${compact(end.date)}T${end.time.replace(':','')}00`);}
  else lines.push(`DTSTART;VALUE=DATE:${compact(item.date)}`,`DTEND;VALUE=DATE:${compact(plusDay(item.date))}`);
  lines.push(`SUMMARY:${escape(item.title)}`);
  if(item.location)lines.push(`LOCATION:${escape(item.location)}`);
  if(item.description)lines.push(`DESCRIPTION:${escape(item.description)}`);
  lines.push('END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.map(fold).join('\r\n')+'\r\n';
}
