import { cache } from 'react';
import { redirect } from 'next/navigation';
import { can,denied,moduleIds,ownerAccess,userAccess,type Access,type ModuleId } from './access';
import { scopeProfile } from './scope';
import { configured,healthService,healthUserId,supabase } from './supabase/server';

type Db=ReturnType<typeof healthService>;
export type Viewer={access:Access;db:Db;userId:string;loginId:string};

/** The signed-in person and what they may touch. `userId` is always the owner of the data, never the guest. Checked once per request. */
export const viewer=cache(async():Promise<Viewer|null>=>{
 if(!configured())return null;
 const session=await supabase();const {data:{user}}=await session.auth.getUser();if(!user)return null;
 const ownerId=healthUserId();
 return {access:userAccess(user,ownerId,'site'),db:ownerId?healthService():session as unknown as Db,userId:ownerId??user.id,loginId:user.id};
});

/** Pages: any authorised person. */
export async function requireViewer():Promise<Viewer>{
 const found=await viewer();if(!found)redirect('/login');
 if(!found.access.owner&&!found.access.modules.length)redirect('/sem-acesso');
 return found;
}
/** Pages: only who has one of these modules. */
export async function requireModule(...modules:ModuleId[]):Promise<Viewer>{
 const found=await requireViewer();if(!can(found.access,...modules))redirect('/hoje');return found;
}
/** Server actions: throws unless the person has one of these modules. */
export async function allow(...modules:ModuleId[]):Promise<Viewer>{
 if(!configured())throw new Error('Conecte o Supabase para salvar seus registros.');
 const found=await viewer();if(!found)throw new Error('Sua sessão expirou. Entre novamente.');
 if(!can(found.access,...modules))throw new Error(denied);return found;
}
/** Server actions only the owner may run: backup, people and secret links. */
export async function allowOwner():Promise<Viewer>{const found=await viewer();if(!found)throw new Error('Sua sessão expirou. Entre novamente.');if(!found.access.owner)throw new Error(denied);return found;}

/** Server actions on the person's own details: anyone authorised. */
export const allowAny=()=>allow(...moduleIds);

/** The whole stored profile, read once per request: the layout and the page share it. */
export const storedProfile=cache(async({db,userId}:Viewer):Promise<Record<string,any>>=>{
 const result=await db.from('health_profiles').select('profile').eq('user_id',userId).maybeSingle();
 if(result.error)throw new Error('Não foi possível carregar seus dados.');return result.data?.profile??{};
});
/** The profile as this person may see it. */
export const visibleProfile=async(viewer:Viewer)=>scopeProfile(await storedProfile(viewer),viewer.access);

/** Access of an MCP connection, read again on every request so a change by the owner is immediate. */
export async function mcpAccess(userId:string):Promise<Access|null>{
 const ownerId=healthUserId();if(!ownerId)return null;if(userId===ownerId)return ownerAccess;
 const {data,error}=await healthService().auth.admin.getUserById(userId);if(error||!data.user)return null;
 const access=userAccess(data.user,ownerId,'mcp');return access.modules.length?access:null;
}
