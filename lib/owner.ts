import { configured,healthService,healthUserId,supabase } from './supabase/server';

/** The signed-in owner of the panel, with service access to the private files; null for anyone else. */
export async function owner(){
 if(!configured()||!process.env.SUPABASE_SERVICE_ROLE_KEY)return null;
 const {data:{user}}=await (await supabase()).auth.getUser();const ownerId=healthUserId();
 if(!user||!ownerId||user.id!==ownerId)return null;
 return {db:healthService(),userId:ownerId};
}
