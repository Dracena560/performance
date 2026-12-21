export const minPassword=10;
/** What is wrong with a new password, or '' when it can be used. (Supabase reads at most 72 bytes.) */
export function passwordProblem(current:string,next:string,confirm:string){
 if(!current)return 'Digite a senha atual.';
 if(next.length<minPassword)return `A nova senha precisa ter pelo menos ${minPassword} caracteres.`;
 if(new TextEncoder().encode(next).length>72)return 'A nova senha é longa demais (máximo de 72 caracteres).';
 if(next===current)return 'A nova senha precisa ser diferente da atual.';
 if(next!==confirm)return 'A confirmação não é igual à nova senha.';
 return '';
}
