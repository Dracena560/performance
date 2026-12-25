import { z } from 'zod';
import { dateValue } from './date-value';
/** Minhas informações › Meu cadastro: details of the signed-in person. */
const text=(max:number)=>z.string().trim().max(max).default('');
export const personSchema=z.object({fullName:text(200),birth:dateValue.default(''),nationality:text(100),phone:text(60),email:text(200),address:text(500),emergencyName:text(200),emergencyPhone:text(60),notes:text(5000)});
export type PersonInfo=z.infer<typeof personSchema>;
export const readPerson=(value:unknown):PersonInfo=>{const parsed=personSchema.safeParse(value??{});return parsed.success?parsed.data:personSchema.parse({});};
export const personFields:[keyof PersonInfo,string,string][]=[['fullName','Nome completo','text'],['birth','Nascimento','date'],['nationality','Nacionalidade','text'],['phone','Telefone','tel'],['email','E-mail','email'],['address','Endereço','text'],['emergencyName','Contato de emergência','text'],['emergencyPhone','Telefone de emergência','tel']];
