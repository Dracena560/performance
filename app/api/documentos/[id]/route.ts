import { documentsBucket,jobFilePath,readJobs } from '@/lib/jobs';
import { can } from '@/lib/access';
import { viewer } from '@/lib/session';
export const dynamic='force-dynamic';

/** Opens a private PDF; only people with the Trabalho module get it. */
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const missing=()=>new Response('Not found',{status:404});
 const access=await viewer();if(!access||!can(access.access,'trabalho'))return missing();
 const {id}=await params;
 const result=await access.db.from('health_profiles').select('profile').eq('user_id',access.userId).maybeSingle();
 const file=readJobs(result.data?.profile?.personal_jobs).flatMap(j=>j.files).find(f=>f.id===id);if(!file)return missing();
 const {data,error}=await access.db.storage.from(documentsBucket).download(jobFilePath(access.userId,file.id));if(error||!data)return missing();
 return new Response(await data.arrayBuffer(),{headers:{'content-type':'application/pdf','content-disposition':`inline; filename="documento.pdf"; filename*=UTF-8''${encodeURIComponent(file.name).replace(/'/g,'%27')}`,'cache-control':'private, no-store'}});
}
