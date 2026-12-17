/* Authentication and team UI. Main application provides brand, esc, modal, toast, render and nav. */
(function(w){
  'use strict';
  const auth=w.DistritoAuth;
  const roles={admin:'Administrador',barber:'Barbeiro'};
  let busy=false, teamEpoch=0;
  const err=(id,msg)=>{const el=document.getElementById(id);if(el)el.textContent=msg};
  function inviteToken(){const t=location.hash.slice(9);return location.hash.startsWith('#convite=')&&/^[a-f0-9]{64}$/.test(t)?t:''}
  function loginScreen(message=''){
    const token=inviteToken(), joined=Boolean(token), enabled=auth.configured;
    $('app').innerHTML='<div class="auth-shell"><div class="auth-brand"><div>'+brand()+'<p>GESTÃO DA BARBEARIA</p></div></div><main class="auth-main"><section class="auth-card"><div class="eyebrow">Distrito App · Área da equipe</div><h1>'+(joined?'Crie sua senha':'Bem-vindo ao Distrito')+'</h1><p class="muted">'+(joined?'Use o e-mail indicado no seu convite e escolha sua senha.':'Entre com seu e-mail e sua senha de trabalho.')+'</p>'+
      (!enabled?'<div class="rule">Prévia da tela de acesso. A conexão com o Supabase ainda não foi ativada.</div>':'')+
      '<form class="stack" onsubmit="staffSubmit(event)"><label class="field"><span>E-mail</span><input type="email" name="email" autocomplete="username" required placeholder="voce@exemplo.com"></label><label class="field"><span>Senha'+(joined?' (mínimo 12 caracteres)':'')+'</span><input type="password" name="password" autocomplete="'+(joined?'new-password':'current-password')+'" '+(joined?'minlength="12"':'')+' required></label>'+(joined?'<label class="field"><span>Confirmar senha</span><input type="password" name="confirm" autocomplete="new-password" required minlength="12"></label>':'')+
      '<p class="error" id="staffError" role="alert">'+esc(message)+'</p><button class="primary" type="submit" '+(!enabled?'disabled':'')+'>'+(joined?'Ativar meu acesso':'Entrar')+'</button></form>'+
      '<p class="small muted">'+(joined?'O convite expira em 24 horas.':'Sem conta ou esqueceu a senha? Fale com o administrador da Distrito.')+'</p><a class="small" href="#agendar">Agendamento de clientes ↗</a>'+(!enabled?'<a class="small" href="#dashboard">Voltar à demonstração</a>':'')+'</section></main></div>';
  }
  async function submit(e){e.preventDefault();if(busy||!auth.configured)return;const f=new FormData(e.currentTarget),email=String(f.get('email')||'').trim().toLowerCase(),password=String(f.get('password')||''),token=inviteToken();
    if(token&&(password.length<12||password!==f.get('confirm')))return err('staffError','Confirme uma senha de pelo menos 12 caracteres.');
    busy=true;const btn=e.currentTarget.querySelector('button[type=submit]');btn.disabled=true;btn.textContent='Aguarde…';
    try{const p=token?await auth.signup(email,password,token):await auth.login(email,password);
      history.replaceState(null,'',location.pathname+location.search);
      nav(p.role==='admin'?'equipe':'agenda');toast('Acesso autorizado.');
    }catch(ex){loginScreen(token?'Não foi possível ativar o convite. Confira o e-mail, o prazo e a senha ou peça outro convite.':ex.status===400||ex.status===401?'E-mail ou senha incorretos.':ex.message||'Não foi possível entrar.');}
    finally{busy=false}
  }
  async function logout(){teamEpoch++;w.staffMembers=[];try{await auth.logout()}catch{}closeModal();history.replaceState(null,'',location.pathname+location.search);nav('dashboard');loginScreen('Você saiu da sua conta.')}
  function team(){
    if(!auth.configured){loginScreen();return}
    if(!auth.profile||auth.profile.role!=='admin'){return nav('agenda')}
    const epoch=++teamEpoch;
    $('content').innerHTML=header('Equipe','Gerencie quem pode acessar a área da equipe.','<button class="primary" onclick="staffInvite()">+ Convidar usuário</button>')+'<section class="card"><div class="row spread"><h2>Usuários</h2><button class="secondary" onclick="staffTeam()">Atualizar</button></div><p class="muted small">Administrador: equipe e gestão. Barbeiro: agenda e clientes (operação ainda demonstrativa).</p><div id="teamRows" style="margin-top:15px"><div class="empty">Carregando usuários…</div></div></section><section class="card" style="margin-top:16px"><h2>Convites pendentes</h2><p class="muted small">Cada convite é pessoal, dura 24 horas e só pode ser usado uma vez.</p><div id="inviteRows" style="margin-top:15px"></div></section>';
    auth.rpc('team').then(data=>{
      if(epoch!==teamEpoch||view!=='equipe'||!$('teamRows'))return;
      const members=data.members||[],invites=data.invites||[];
      $('teamRows').innerHTML=members.length?'<div class="tablewrap"><table class="table"><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Status</th><th>Ação</th></tr></thead><tbody>'+members.map(m=>'<tr><td><b>'+esc(m.name)+'</b></td><td>'+esc(m.email)+'</td><td>'+roles[m.role]+'</td><td><span class="badge '+(m.active?'concluido':'cancelado')+'">'+(m.active?'Ativo':'Inativo')+'</span></td><td>'+(m.user_id===auth.profile.user_id?'<span class="muted small">Sua conta</span>':'<button class="secondary" data-id="'+esc(m.user_id)+'" onclick="staffEdit(this.dataset.id)">Editar</button>')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Nenhum usuário.</div>';
      w.staffMembers=members;
      $('inviteRows').innerHTML=invites.length?'<div class="tablewrap"><table class="table"><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Expira</th><th>Ação</th></tr></thead><tbody>'+invites.map(i=>'<tr><td>'+esc(i.name)+'</td><td>'+esc(i.email)+'</td><td>'+roles[i.role]+'</td><td>'+esc(new Date(i.expires_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}))+'</td><td><button class="secondary danger" data-id="'+esc(i.id)+'" onclick="staffRevoke(this.dataset.id)">Revogar</button></td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Nenhum convite pendente.</div>';
    }).catch(e=>{if(epoch===teamEpoch&&$('teamRows'))$('teamRows').innerHTML='<p class="error">'+esc(e.message)+'</p>'});
  }
  function invite(){modal('Convidar usuário','<form class="stack" onsubmit="staffCreateInvite(event)"><label class="field"><span>Nome completo</span><input name="name" maxlength="80" required></label><label class="field"><span>E-mail</span><input type="email" name="email" maxlength="254" required></label><label class="field"><span>Perfil de acesso</span><select name="role"><option value="barber">Barbeiro</option><option value="admin">Administrador</option></select></label><div class="rule">Compartilhe o link gerado diretamente com o funcionário. Ele definirá sua própria senha.</div><p id="teamError" class="error"></p><button class="primary" type="submit">Gerar convite</button></form>')}
  async function createInvite(e){e.preventDefault();if(busy)return;busy=true;const f=new FormData(e.currentTarget),btn=e.currentTarget.querySelector('button');btn.disabled=true;
    try{const data=await auth.rpc('invite',{p_name:f.get('name'),p_email:f.get('email'),p_role:f.get('role')});
      const link=location.href.split('#')[0]+'#convite='+data.token;team();
      modal('Convite criado','<p>Envie o link abaixo, em particular, para <b>'+esc(data.email)+'</b>. O convite só pode ser utilizado uma vez em até 24 horas.</p><label class="field"><span>Link de ativação</span><input id="inviteLink" readonly value="'+esc(link)+'"></label><div class="form-actions"><button class="secondary" onclick="closeModal()">Concluir</button><button class="primary" onclick="staffCopyInvite()">Copiar link</button></div>');
    }catch(ex){err('teamError',ex.message);btn.disabled=false}finally{busy=false}
  }
  async function copyInvite(){const val=$('inviteLink').value;try{await navigator.clipboard.writeText(val);toast('Convite copiado.')}catch{$('inviteLink').select();toast('Copie o link selecionado.')} }
  function edit(id){const m=(w.staffMembers||[]).find(x=>x.user_id===id);if(!m)return;modal('Editar acesso','<form class="stack" data-id="'+esc(id)+'" onsubmit="staffSaveMember(event)"><p><b>'+esc(m.name)+'</b> · '+esc(m.email)+'</p><label class="field"><span>Perfil</span><select name="role"><option value="barber" '+(m.role==='barber'?'selected':'')+'>Barbeiro</option><option value="admin" '+(m.role==='admin'?'selected':'')+'>Administrador</option></select></label><label class="row"><input type="checkbox" name="active" '+(m.active?'checked':'')+'> Acesso ativo</label><p class="small muted">Desativar bloqueia o acesso à administração da equipe.</p><p class="error" id="teamError"></p><button type="submit" class="primary">Salvar acesso</button></form>')}
  async function saveMember(e){e.preventDefault();if(busy)return;busy=true;const f=new FormData(e.currentTarget),btn=e.currentTarget.querySelector('button');btn.disabled=true;try{await auth.rpc('set_member',{p_id:e.currentTarget.dataset.id,p_role:f.get('role'),p_active:f.get('active')==='on'});closeModal();team();toast('Acesso atualizado.')}catch(ex){err('teamError',ex.message);btn.disabled=false}finally{busy=false}}
  async function revoke(id){if(!confirm('Revogar este convite?'))return;try{await auth.rpc('revoke_invite',{p_id:id});team();toast('Convite revogado.')}catch(ex){toast(ex.message)}}
  function password(){modal('Alterar minha senha','<form class="stack" onsubmit="staffSavePassword(event)"><label class="field"><span>Nova senha (mínimo 12 caracteres)</span><input type="password" name="password" minlength="12" autocomplete="new-password" required></label><label class="field"><span>Confirmar senha</span><input type="password" name="confirm" minlength="12" autocomplete="new-password" required></label><p id="teamError" class="error"></p><button class="primary" type="submit">Alterar senha</button></form>')}
  async function savePassword(e){e.preventDefault();const f=new FormData(e.currentTarget),p=f.get('password');if(p.length<12||p!==f.get('confirm'))return err('teamError','As senhas devem coincidir e ter pelo menos 12 caracteres.');if(busy)return;busy=true;const btn=e.currentTarget.querySelector('button');btn.disabled=true;try{await auth.changePassword(p);closeModal();await logout();toast('Senha alterada. Entre novamente.')}catch(ex){err('teamError',ex.message);btn.disabled=false}finally{busy=false}}
  Object.assign(w,{staffLoginScreen:loginScreen,staffSubmit:submit,staffLogout:logout,staffTeam:team,staffInvite:invite,staffCreateInvite:createInvite,staffCopyInvite:copyInvite,staffEdit:edit,staffSaveMember:saveMember,staffRevoke:revoke,staffPassword:password,staffSavePassword:savePassword});
})(window);
