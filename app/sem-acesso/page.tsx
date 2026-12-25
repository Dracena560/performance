import { logout } from '../actions';
/** For a login that exists but was not given any area. */
export default function Page(){return <main className="login"><section className="login-card glass strong"><h1>Sem acesso</h1><p>Sua conta ainda não tem nenhuma área liberada neste painel. Peça ao dono para liberar em Configurações › Pessoas e acessos.</p><form action={logout}><button className="button primary large">Sair</button></form></section></main>;}
