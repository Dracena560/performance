import { can,moduleOfKey,type Access,type ModuleId } from './access';
import { cleanPreferences,dateArea,datesSchema,preferencesSchema,type DateArea,type Deadline } from './life';
import { personSchema,readPerson } from './person';
import { defaultSettings,readSettings,settingsSchema,type Settings } from './settings';

/** What each person reads and writes in the shared profile. The owner's own details use plain sections; guests' are kept apart, by login. */
type Profile=Record<string,any>;
const people='personal_people';
const mine=(profile:Profile,access:Access):Profile=>(Object.hasOwn(profile[people]??{},access.id)?profile[people][access.id]:{})??{};
const storeMine=(profile:Profile,access:Access,part:string,value:unknown):Profile=>{if(!access.id)throw new Error('Conta não identificada.');return {...profile,[people]:{...(profile[people]??{}),[access.id]:{...mine(profile,access),[part]:value}}};};
const listOf=(value:unknown):Deadline[]=>{const parsed=datesSchema.safeParse(value??[]);return parsed.success?parsed.data.map(d=>({...d,area:dateArea(d)})):[];};
const allowedArea=(access:Access,area:DateArea)=>area!=='pessoal'&&can(access,area as ModuleId);

/** Documents and dates this person sees: their own plus the ones of each allowed area. */
export function readDates(profile:Profile,access:Access):Deadline[]{
 const shared=listOf(profile.personal_dates);if(access.owner)return shared;
 return [...shared.filter(d=>allowedArea(access,dateArea(d))),...listOf(mine(profile,access).dates).map(d=>({...d,area:'pessoal' as const}))];
}
export const datesIn=(profile:Profile,access:Access,area:DateArea)=>readDates(profile,access).filter(d=>dateArea(d)===area);
/** Replaces everything this person sees; what they cannot see stays as it is. */
export function writeDates(profile:Profile,access:Access,input:unknown):Profile{
 const next=listOf(datesSchema.parse(input));if(access.owner)return {...profile,personal_dates:next};
 const shared=next.filter(d=>d.area!=='pessoal');
 if(shared.some(d=>!allowedArea(access,dateArea(d))))throw new Error('Você não tem acesso à área escolhida para este documento.');
 const hidden=listOf(profile.personal_dates).filter(d=>!allowedArea(access,dateArea(d)));
 if(shared.some(d=>hidden.some(h=>h.id===d.id)))throw new Error('Já existe um documento com este ID.');
 return storeMine({...profile,personal_dates:datesSchema.parse([...hidden,...shared])},access,'dates',next.filter(d=>d.area==='pessoal'));
}
/** One area's list, as edited on its page. An item may move to another area. */
export const writeDatesIn=(profile:Profile,access:Access,area:DateArea,items:unknown)=>{
 const edited=listOf(datesSchema.parse(items)),ids=new Set(edited.map(d=>d.id));
 return writeDates(profile,access,[...readDates(profile,access).filter(d=>dateArea(d)!==area&&!ids.has(d.id)),...edited]);
};
export const readPreferences=(profile:Profile,access:Access)=>cleanPreferences((access.owner?profile.personal_preferences:mine(profile,access).preferences)??{});
export const readMe=(profile:Profile,access:Access)=>readPerson(access.owner?profile.personal_me:mine(profile,access).me);

/** Part of the settings → area. General options and secret links are the owner's. */
const settingsModule:Record<keyof Settings,ModuleId|'owner'>={profile:'owner',menu:'owner',reminders:'owner',calendar:'owner',diary:'saude',routines:'saude',medicines:'saude',water:'saude',day:'saude',training:'saude',finance:'financeiro',dog:'caju',journal:'diario'};
const settingsAllowed=(access:Access,part:keyof Settings)=>{const module=settingsModule[part];return access.owner||(!!module&&module!=='owner'&&can(access,module));};
/** Name, menu and reminder rules are needed to draw any screen, so everyone reads them. */
const settingsReadable=(access:Access,part:keyof Settings)=>['profile','menu','reminders'].includes(part)||settingsAllowed(access,part);
export function scopeSettings(settings:Settings,access:Access):Settings{
 if(access.owner)return settings;
 return Object.fromEntries((Object.keys(settings) as (keyof Settings)[]).map(part=>[part,settingsReadable(access,part)?settings[part]:part==='journal'?{topics:[]}:defaultSettings[part]])) as Settings;
}
/** Settings to store after a guest saved: parts they may not change keep the stored value. */
export function mergeSettings(stored:unknown,next:Settings,access:Access):Settings{
 if(access.owner)return next;const current=readSettings(stored);
 return Object.fromEntries((Object.keys(next) as (keyof Settings)[]).map(part=>[part,settingsAllowed(access,part)?next[part]:current[part]])) as Settings;
}

/** Sections whose content depends on who is asking, for the site and the MCP alike. */
export const personalSections=['personal_dates','personal_preferences','personal_me','personal_settings'] as const;
export type PersonalSection=(typeof personalSections)[number];
export const isPersonalSection=(key:string):key is PersonalSection=>(personalSections as readonly string[]).includes(key);
export function readSection(profile:Profile,key:PersonalSection,access:Access):unknown{
 return key==='personal_dates'?readDates(profile,access):key==='personal_preferences'?readPreferences(profile,access):key==='personal_me'?readMe(profile,access):scopeSettings(readSettings(profile.personal_settings),access);
}
export function writeSection(profile:Profile,key:PersonalSection,value:unknown,access:Access):Profile{
 if(key==='personal_dates')return writeDates(profile,access,value);
 if(key==='personal_settings')return {...profile,personal_settings:mergeSettings(profile.personal_settings,settingsSchema.parse(value),access)};
 const data=key==='personal_me'?personSchema.parse(value):preferencesSchema.parse(value);
 return access.owner?{...profile,[key]:data}:storeMine(profile,access,key==='personal_me'?'me':'preferences',data);
}

/** The profile without what this person may not see. Sections with built-in starting values become explicitly empty. */
export function scopeProfile(profile:Profile,access:Access):Profile{
 // Guests' own details are theirs: not even the owner's screens receive them.
 if(access.owner){if(!(people in profile))return profile;const {[people]:_guests,...rest}=profile;return rest;}
 const out:Profile={};
 for(const [key,value] of Object.entries(profile)){const module=moduleOfKey(key);if(module&&can(access,module))out[key]=value;}
 for(const key of personalSections)out[key]=readSection(profile,key,access);
 if(!can(access,'financeiro'))Object.assign(out,{personal_finance:{rows:[],incomeFelipe:0,incomeSara:0},personal_credit_card:{history:[]},personal_bills:[]});
 if(!can(access,'caju'))out.personal_dog={name:'Caju'};
 if(!can(access,'tenis'))out.personal_tennis_league={players:[],seasons:[]};
 if(!can(access,'saude'))out.personal_health_initialized=true;
 return out;
}
