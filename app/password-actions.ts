'use server';
import { passwordProblem } from '@/lib/password';
import { configured,supabase } from '@/lib/supabase/server';

export type PasswordState={error:string;done:string};
/** Changes the password of the signed-in account after checking the current one, then signs the other devices out. */
export async function changePassword(_previous:PasswordState,form:FormData):Promise<PasswordState>{
 const fail=(error:string)=>({error,done:''}),text=(key:string)=>{const value=form.get(key);return typeof value==='string'?value:'';};
 const current=text('current'),next=text('next'),problem=passwordProblem(current,next,text('confirm'));
 if(problem)return fail(problem);
 if(!configured())return fail('O Supabase ainda não foi configurado.');
 const db=await supabase();const {data:{user}}=await db.auth.getUser();if(!user?.email)return fail('Sua sessão expirou. Entre novamente.');
 // Signing in again proves the current password and gives Supabase the recent session it may require.
 const check=await db.auth.signInWithPassword({email:user.email,password:current});
 if(check.error)return fail(check.error.status===429?'Muitas tentativas. Espere alguns minutos.':check.error.code==='invalid_credentials'?'A senha atual não está certa.':'Não foi possível conferir a senha atual. Tente de novo.');
 const {error}=await db.auth.updateUser({password:next});
 if(error)return fail(error.code==='weak_password'?'O Supabase recusou esta senha por ser fraca. Use uma mais longa e variada.':error.code==='same_password'?'A nova senha precisa ser diferente da atual.':'Não foi possível trocar a senha. A anterior continua valendo.');
 const others=await db.auth.signOut({scope:'others'});
 return {error:'',done:others.error?'Senha trocada. Não consegui encerrar os outros aparelhos.':'Senha trocada. Os outros aparelhos vão precisar entrar de novo.'};
}
