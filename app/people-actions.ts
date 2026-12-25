'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { grantVersion,readGrant } from '@/lib/access';
import { grantSchema,newPersonSchema,type Person } from '@/lib/people';
import { loadPeople } from '@/lib/people-data';
import { allowOwner } from '@/lib/session';

/** Errors come back as text: thrown messages are hidden by Next.js in production. */
export type PeopleResult={people?:Person[];error?:string};
const text=(error:unknown)=>error instanceof z.ZodError?error.issues[0]?.message??'Dados inválidos.':error instanceof Error?error.message:'Não foi possível concluir.';
async function run(work:(owner:Awaited<ReturnType<typeof allowOwner>>)=>Promise<void>):Promise<PeopleResult>{
 try{const owner=await allowOwner();await work(owner);revalidatePath('/','layout');return {people:await loadPeople(owner)};}catch(error){return {error:text(error)};}
}
/** Only logins that already have a grant can be changed here, never the owner's. */
async function guest(owner:Awaited<ReturnType<typeof allowOwner>>,input:unknown){
 const id=z.string().uuid().parse(input);if(id===owner.userId||id===owner.loginId)throw new Error('O dono do painel sempre tem acesso a tudo.');
 const {data,error}=await owner.db.auth.admin.getUserById(id);if(error||!data.user||!readGrant(data.user.app_metadata))throw new Error('Pessoa não encontrada.');
 return id;
}

export async function createPerson(input:unknown){return run(async owner=>{
 const {email,password,...panel}=newPersonSchema.parse(input);
 const {error}=await owner.db.auth.admin.createUser({email,password,email_confirm:true,app_metadata:{panel:{...panel,version:grantVersion}}});
 if(error)throw new Error(error.code==='email_exists'?'Já existe uma conta com este e-mail.':error.code==='weak_password'?'O Supabase recusou esta senha por ser fraca. Use uma mais longa e variada.':'Não foi possível criar o acesso.');
});}
export async function savePerson(id:unknown,input:unknown){return run(async owner=>{
 const panel=grantSchema.parse(input),{error}=await owner.db.auth.admin.updateUserById(await guest(owner,id),{app_metadata:{panel:{...panel,version:grantVersion}}});
 if(error)throw new Error('Não foi possível salvar as permissões.');
});}
/** Deletes the login. What the person registered belongs to the panel and stays. */
export async function removePerson(id:unknown){return run(async owner=>{
 const {error}=await owner.db.auth.admin.deleteUser(await guest(owner,id));if(error)throw new Error('Não foi possível remover o acesso.');
});}
