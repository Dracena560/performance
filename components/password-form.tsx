'use client';
import { startTransition,useActionState,useEffect,useRef,useState } from 'react';
import { KeyRound } from 'lucide-react';
import { changePassword,type PasswordState } from '@/app/password-actions';
import { minPassword,passwordProblem } from '@/lib/password';
import { Button } from './ui/button';

/** Minhas informações › Senha. The fields go straight to the server and are cleared once the password changes. */
export function PasswordForm({demo=false}:{demo?:boolean}){
 const [state,action,pending]=useActionState<PasswordState,FormData>(changePassword,{error:'',done:''}),[local,setLocal]=useState(''),[show,setShow]=useState(false);
 const form=useRef<HTMLFormElement>(null);
 useEffect(()=>{if(state.done)form.current?.reset();},[state]);
 const submit=(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();const data=new FormData(e.currentTarget),get=(key:string)=>String(data.get(key)??'');
  const problem=passwordProblem(get('current'),get('next'),get('confirm'))||(demo?'Na demonstração não há senha para trocar.':'');setLocal(problem);if(!problem)startTransition(()=>action(data));};
 const error=local||state.error,type=show?'text':'password';
 return <form ref={form} onSubmit={submit}>
  <div className="set-grid">
   <label>Senha atual<input name="current" type={type} autoComplete="current-password" required/></label>
   <label>Nova senha<input name="next" type={type} autoComplete="new-password" required minLength={minPassword}/></label>
   <label>Repita a nova senha<input name="confirm" type={type} autoComplete="new-password" required/></label>
  </div>
  <div className="set-inline"><Button type="submit" disabled={pending}><KeyRound size={16}/>{pending?'Trocando…':'Trocar senha'}</Button><label className="set-toggle"><input type="checkbox" role="switch" checked={show} onChange={e=>setShow(e.target.checked)}/><span aria-hidden/>Mostrar senhas</label></div>
  {error?<p className="error" role="alert">{error}</p>:state.done&&!pending&&<p className="success" role="status">{state.done}</p>}
 </form>;
}
