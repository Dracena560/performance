import { z } from 'zod';
import { dateValue } from './date-value';

/** Trabalho Felipe / Trabalho Sara: each job with the terms of its contract and the original PDF files. */
export const jobFileSchema=z.object({id:z.string().uuid(),name:z.string().trim().min(1).max(200),size:z.number().int().nonnegative(),uploadedAt:z.string().max(40)});
export const jobSectionSchema=z.object({title:z.string().trim().min(1).max(120),items:z.array(z.tuple([z.string().trim().max(120),z.string().trim().max(3000)])).max(40)});
export const jobSchema=z.object({
 id:z.string().trim().min(1).max(100),
 employer:z.string().trim().min(1,'Informe a empresa.').max(200),
 role:z.string().trim().max(200).default(''),
 band:z.string().trim().max(60).default(''),
 start:dateValue.default(''),
 /** Empty while the job is current. */
 end:dateValue.default(''),
 /** Yearly salary written in the contract, which may not be today's salary. */
 salary:z.number().finite().nonnegative().nullable().default(null),
 currency:z.enum(['GBP','BRL','EUR','USD']).default('GBP'),
 hours:z.string().trim().max(200).default(''),
 place:z.string().trim().max(300).default(''),
 /** Date the contract was issued. */
 issued:dateValue.default(''),
 sections:z.array(jobSectionSchema).max(30).default([]),
 notes:z.string().trim().max(5000).default(''),
 files:z.array(jobFileSchema).max(20).default([]),
});
export const jobsSchema=z.array(jobSchema).max(50);
export type Job=z.infer<typeof jobSchema>;
export type JobSection=z.infer<typeof jobSectionSchema>;
export type JobFile=z.infer<typeof jobFileSchema>;
export function readJobs(value:unknown):Job[]{const parsed=jobsSchema.safeParse(value??[]);return parsed.success?parsed.data:[];}

/** Each person has a list of jobs, a menu item and a permission. */
export const jobLists={felipe:{key:'personal_jobs',module:'trabalho',title:'Trabalho Felipe'},sara:{key:'personal_jobs_sara',module:'trabalho_sara',title:'Trabalho Sara'}} as const;
export type JobOwner=keyof typeof jobLists;

/** Current jobs first, then the most recent ones. */
export const sortJobs=(jobs:Job[])=>[...jobs].sort((a,b)=>Number(!!a.end)-Number(!!b.end)||b.start.localeCompare(a.start));
/** Adds or replaces a job; its files only change through the file actions. */
export function upsertJob(jobs:Job[],input:unknown):Job[]{
 const job=jobSchema.parse(input),stored=jobs.find(j=>j.id===job.id),next={...job,files:stored?.files??[]};
 return jobsSchema.parse(stored?jobs.map(j=>j.id===job.id?next:j):[...jobs,next]);
}

/** Sections as editable text: a "# Title" line, then one "Label: value" per line. */
export const sectionsToText=(sections:JobSection[])=>sections.map(s=>[`# ${s.title}`,...s.items.map(([label,value])=>label?`${label}: ${value.replace(/\s*\n\s*/g,' ')}`:value.replace(/\s*\n\s*/g,' '))].join('\n')).join('\n\n');
export function textToSections(text:string):JobSection[]{
 const out:JobSection[]=[];
 for(const raw of text.split(/\r?\n/)){const line=raw.trim();if(!line)continue;
  if(line.startsWith('#')){out.push({title:line.replace(/^#+\s*/,'')||'Detalhes',items:[]});continue;}
  if(!out.length)out.push({title:'Detalhes',items:[]});
  const cut=line.indexOf(': ');out.at(-1)!.items.push(cut>0&&cut<=120?[line.slice(0,cut).trim(),line.slice(cut+2).trim()]:['',line]);}
 return out;
}

/** Vercel accepts request bodies up to 4.5 MB, so files stay under 4 MB. */
export const maxJobFileBytes=4*1024*1024;
export const isPdf=(bytes:Uint8Array)=>bytes.length>4&&String.fromCharCode(...bytes.slice(0,5))==='%PDF-';
/** The address in the private bucket always comes from the ids, never from what a client sends. */
export const jobFilePath=(userId:string,fileId:string)=>`${userId}/trabalho/${z.string().uuid().parse(fileId)}.pdf`;
export const documentsBucket='documentos';
