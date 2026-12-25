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
