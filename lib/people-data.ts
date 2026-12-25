import { peopleFrom,type Person } from './people';
import type { Viewer } from './session';
/** Every login with a grant. */
export async function loadPeople({db,userId}:Pick<Viewer,'db'|'userId'>):Promise<Person[]>{
 const users:Parameters<typeof peopleFrom>[0]=[];
 for(let page=1;page<=20;page++){const {data,error}=await db.auth.admin.listUsers({page,perPage:200});if(error)throw new Error('Não foi possível carregar as pessoas.');users.push(...data.users);if(data.users.length<200)break;}
 return peopleFrom(users,userId);
}
