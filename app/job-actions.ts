'use server';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { documentsBucket,isPdf,jobFilePath,jobsSchema,maxJobFileBytes,upsertJob,type Job } from '@/lib/jobs';
import { owner } from '@/lib/owner';
import { updateProfile } from '@/lib/profile-store';

async function access(){const found=await owner();if(!found)throw new Error('Sua sessão expirou. Entre novamente.');return found;}
async function change(transform:(jobs:Job[])=>Job[]){const {db,userId}=await access();let jobs:Job[]=[];await updateProfile(db,userId,profile=>{jobs=transform(jobsSchema.parse(profile.personal_jobs??[]));return {...profile,personal_jobs:jobs};});revalidatePath('/','layout');return jobs;}

export async function saveJob(input:unknown){return change(jobs=>upsertJob(jobs,input));}

/** Removes the job and its files. */
export async function removeJob(input:unknown){
 const id=z.string().max(100).parse(input),{db,userId}=await access();let files:string[]=[];
 const jobs=await change(all=>{files=all.find(j=>j.id===id)?.files.map(f=>f.id)??[];return all.filter(j=>j.id!==id);});
 if(files.length)await db.storage.from(documentsBucket).remove(files.map(file=>jobFilePath(userId,file)));
 return jobs;
}

/** Stores a PDF in the private bucket (created on first use) and lists it on the job. */
export async function addJobFile(jobId:unknown,form:FormData){
 const id=z.string().max(100).parse(jobId),file=form.get('file'),{db,userId}=await access();
 if(!(file instanceof File)||!file.size)throw new Error('Escolha um arquivo PDF.');
 if(file.size>maxJobFileBytes)throw new Error('O PDF passa de 4 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());if(!isPdf(bytes))throw new Error('O arquivo não é um PDF.');
 const fileId=randomUUID(),path=jobFilePath(userId,fileId),bucket=db.storage.from(documentsBucket);
 const existing=await db.storage.getBucket(documentsBucket);
 if(existing.error){const created=await db.storage.createBucket(documentsBucket,{public:false,fileSizeLimit:maxJobFileBytes,allowedMimeTypes:['application/pdf']});if(created.error)throw new Error('Não foi possível preparar o espaço dos arquivos.');}
 else if(existing.data.public)throw new Error('O espaço dos arquivos está público. Deixe-o privado no Supabase antes de enviar.');
 const sent=await bucket.upload(path,bytes,{contentType:'application/pdf'});if(sent.error)throw new Error('Não foi possível enviar o arquivo.');
 try{return await change(jobs=>{if(!jobs.some(j=>j.id===id))throw new Error('Trabalho não encontrado.');return jobs.map(j=>j.id===id?{...j,files:[...j.files,{id:fileId,name:file.name.slice(0,200)||'contrato.pdf',size:file.size,uploadedAt:new Date().toISOString()}]}:j);});}
 catch(error){await bucket.remove([path]);throw error;}
}

export async function removeJobFile(input:unknown){
 const id=z.string().uuid().parse(input),{db,userId}=await access();
 const jobs=await change(all=>all.map(j=>({...j,files:j.files.filter(f=>f.id!==id)})));
 await db.storage.from(documentsBucket).remove([jobFilePath(userId,id)]);
 return jobs;
}
