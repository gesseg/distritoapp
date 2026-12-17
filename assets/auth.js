/* Distrito staff authentication — uses Supabase Auth + server-side RPCs.
 * Only session tokens, never passwords or business data, are stored in sessionStorage.
 */
(function (w) {
  'use strict';
  const cfg = w.DISTRITO_SUPABASE || {};
  const url = String(cfg.url || '').replace(/\/+$/, '');
  const key = String(cfg.publishableKey || '');
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  const sessionKey = 'distrito-auth-session-v1';
  let session = null, profile = null, refreshing = null;
  try { if(configured) session = JSON.parse(w.sessionStorage.getItem(sessionKey) || 'null'); } catch {}
  function store(s) {
    session = s?.access_token && s?.refresh_token ? {access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at || Math.floor(Date.now()/1000)+(s.expires_in||3600)} : null;
    try { if(session) w.sessionStorage.setItem(sessionKey,JSON.stringify(session)); else w.sessionStorage.removeItem(sessionKey); } catch {}
  }
  function clear() { store(null); profile=null; }
  async function request(path,method='GET',body,token) {
    if(!configured) throw Error('O Supabase ainda não está configurado.');
    const headers={apikey:key,'Content-Type':'application/json'};
    if(token) headers.Authorization='Bearer '+token;
    const response=await fetch(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
    const data=await response.json().catch(()=>null);
    if(!response.ok) {
      const e=Error(data?.msg || data?.message || data?.error_description || 'Não foi possível concluir a solicitação.');
      e.status=response.status; throw e;
    }
    return data;
  }
  async function access() {
    if(!session) throw Error('Entre novamente.');
    if(session.expires_at>Date.now()/1000+45) return session.access_token;
    if(!refreshing) refreshing=(async()=>{try{const s=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token});store(s);return session.access_token}catch(e){clear();throw e}finally{refreshing=null}})();
    return refreshing;
  }
  async function rpc(name,args={}) {return request('/rest/v1/rpc/distrito_'+name,'POST',args,await access())}
  async function who() {
    const p=await rpc('me');
    if(!p?.active || !['admin','barber'].includes(p.role)){clear();throw Error('Conta sem autorização para acessar a Distrito.')}
    profile=p;return p;
  }
  async function login(email,password) {
    clear();
    const s=await request('/auth/v1/token?grant_type=password','POST',{email,password});
    store(s);
    try{return await who()}catch(e){clear();throw e}
  }
  async function signup(email,password,token) {
    clear();
    const s=await request('/auth/v1/signup','POST',{email,password,data:{distrito_invite:token}});
    if(!s?.access_token || !s?.refresh_token) throw Error('Conta criada. Verifique a configuração de confirmação de e-mail no Supabase antes de entrar.');
    store(s);try{return await who()}catch(e){clear();throw e}
  }
  async function logout(){try{if(session)await request('/auth/v1/logout','POST',undefined,await access())}finally{clear()}}
  async function changePassword(password){await who();return request('/auth/v1/user','PUT',{password},await access())}
  w.DistritoAuth={configured,login,signup,logout,who,rpc,changePassword,clear,get session(){return session},get profile(){return profile}};
})(window);
