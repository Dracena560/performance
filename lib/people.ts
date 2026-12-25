import { z } from 'zod';
import { moduleIds,readGrant,type Grant,type ModuleId } from './access';
import { minPassword } from './password';

/** A login the owner gave access to. */
export type Person=Grant&{id:string;email:string;lastSignIn:string|null};
const moduleList=z.array(z.enum(moduleIds as [ModuleId,...ModuleId[]])).max(moduleIds.length).transform(list=>moduleIds.filter(id=>list.includes(id)));
export const grantSchema=z.object({name:z.string().trim().min(1,'Digite o nome.').max(60),site:moduleList,mcp:moduleList});
export const newPersonSchema=grantSchema.extend({
 email:z.string().trim().toLowerCase().email('E-mail inválido.'),
 password:z.string().min(minPassword,`A senha precisa ter pelo menos ${minPassword} caracteres.`).refine(v=>new TextEncoder().encode(v).length<=72,'A senha é longa demais (máximo de 72 caracteres).'),
});
type Login={id:string;email?:string;app_metadata?:unknown;last_sign_in_at?:string|null};
/** Logins with a grant; the owner and unknown logins are never listed. */
export function peopleFrom(users:Login[],ownerId:string):Person[]{
 return users.flatMap(user=>{const grant=user.id===ownerId?null:readGrant(user.app_metadata);return grant?[{...grant,id:user.id,email:user.email??'',lastSignIn:user.last_sign_in_at??null}]:[];}).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}

/** Why Supabase refused to create a login, in words the owner can act on; unknown reasons keep Supabase's own text. */
export function createProblem(error:{code?:string;status?:number;message?:string}){
 const {code='',status,message=''}=error;
 if(code==='email_exists'||code==='user_already_exists')return 'Já existe uma conta com este e-mail.';
 if(code==='weak_password')return 'O Supabase recusou esta senha por ser fraca. Use uma mais longa e variada.';
 if(code==='email_address_invalid')return 'O Supabase não aceitou este e-mail. Confira se está certo.';
 if(status===429)return 'Muitas tentativas. Espere alguns minutos.';
 if(/database error/i.test(message))return `O banco de dados recusou a criação da conta. Detalhe: ${message.slice(0,200)}${code?` (${code})`:''}`;
 return `Não foi possível criar o acesso. Detalhe: ${[message.slice(0,200),code,status].filter(Boolean).join(' · ')||'sem resposta do Supabase'}`;
}
