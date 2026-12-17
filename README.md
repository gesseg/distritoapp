# Distrito App

Protótipo funcional responsivo e estático para a Distrito Barbearia. Não utilizar dados reais nesta versão.

## Executar
Abra `index.html` no navegador ou use GitHub Pages (Settings > Pages > Deploy from a branch > main / root). Não há dependências de compilação.

Rotas: `#dashboard` gestão, `#agenda` agenda, `#clientes` cadastro de clientes, `#agendar` jornada do cliente, `#reserva=<id>` gestão demonstrativa da reserva.

## Regras do MVP
- Cadastro local de clientes com nome, telefone e nascimento. Busca, edição, histórico de atendimento e vínculo por ID com agendamentos e vendas de planos. Cadastro administrativo exige os três campos; agendamento público aceita nascimento opcional e vincula pelo telefone normalizado sem expor a lista. Telefones duplicados são bloqueados no cadastro manual. Registros antigos são migrados automaticamente (informações ausentes não são inventadas).
- Agenda para um único barbeiro, horários de 15 minutos, bloqueio de conflitos com base na duração do serviço.
- Cliente pode reservar, cancelar ou reagendar; alterações pelo cliente exigem antecedência de no mínimo 6 horas. Administrador pode gerenciar pendentes a qualquer tempo.
- Painel por dia, semana (segunda a domingo), mês ou datas personalizadas. Receita realizada = serviços avulsos concluídos + vendas de planos registradas; não duplica as sessões pré-pagas. Agendamentos excluem o registro histórico de remarcação; o gráfico de status inclui esse registro.
- Atendimento conta conversas distintas iniciadas no período, não mensagens.
- Planos criam múltiplas reservas com intervalo escolhido, verificando disponibilidade de todas as sessões. Preços e horários ilustrativos são editáveis.
- Simulador de respostas usa regras e busca textual na base de conhecimento. Upload local apenas de texto .txt. Não utiliza LLM.
- Confirmações/remarcações/cancelamentos são registrados em caixa local; botão manual para simulação de lembretes do dia seguinte, sem duplicidade por reserva no dia.
- Dados locais em localStorage, sem sincronização entre aparelhos, autenticação, envio real de WhatsApp, cobrança ou acesso seguro por link. A tela gerencial é aberta apenas para testes.

## Produção (próxima fase)
GitHub Pages serve só o frontend. Adicionar backend (Cloudflare Workers ou similar), Supabase/Postgres com RLS para usuários e autenticação administrativa, API de disponibilidade transacional com exclusão de intervalos concorrentes, gestão de reservas por tokens de alta entropia validados no servidor, webhook Meta WhatsApp Cloud API com validação de assinatura e deduplicação, templates aprovados para lembretes e confirmações quando necessários, worker agendado no fuso America/Sao_Paulo, consentimento e controles de privacidade/retenção, integração de IA com recuperação contextual e fallback humano.
Não armazenar chaves ou dados de clientes no repositório público nem no localStorage.

## Identidade visual
- Logo original Distrito fornecida para o projeto e fonte Distrito Street nos títulos; Montserrat Regular e Bold (SIL OFL 1.1, licença em `assets/Montserrat-OFL.txt`) para textos, controles, tabelas e números.
- Paleta preto e creme extraída da marca, com cores de status distintas. Tabelas têm cabeçalhos escuros e linhas alternadas em creme e marfim.
- Arquivos de fontes são hospedados junto ao app, sem depender de CDN. As versões Montserrat são subconjuntos WOFF para português e caracteres latinos.

## Ativação do login (Supabase Free)

A área **Equipe e acesso** está disponível como prévia enquanto `assets/supabase-config.js` está vazio. Após a configuração, o painel de gestão exige uma conta ativa e os convites são validados pelo banco; os dados operacionais existentes continuam demonstrativos, locais e não devem receber dados reais até a migração da agenda/clientes para o backend.

1. Crie um projeto **novo e exclusivo** para a Distrito em [Supabase](https://supabase.com/dashboard), no plano Free. Não execute a migração em um projeto que já tenha usuários.
2. Em Authentication > Users, adicione diretamente o primeiro usuário administrador, usando o e-mail e uma senha forte que você escolher. Marque a confirmação do e-mail. Faça isso **antes** da migração.
3. No SQL Editor, execute todo o arquivo [supabase/001_auth.sql](supabase/001_auth.sql) uma única vez. Em seguida, execute esta consulta substituindo somente o e-mail e o nome pelo administrador criado no passo anterior:

   ```sql
   insert into public.distrito_members(user_id,name,email,role)
   select id, 'NOME DO ADMINISTRADOR', lower(email), 'admin'
   from auth.users where lower(email)=lower('EMAIL DO ADMINISTRADOR');
   ```

   Confirme que foi inserida exatamente uma linha.
4. Authentication > Sign In / Providers: mantenha Email e novos cadastros habilitados; desabilite Confirm email para o fluxo de convite privado. Defina comprimento mínimo da senha de 12 caracteres, desabilite login anônimo e outros provedores. **O gatilho da migração bloqueia todos os cadastros sem um convite válido, mesmo se chamarem a API diretamente.** E-mails não são verificados automaticamente: o administrador compartilha o convite pessoalmente com a pessoa correta. A escolha evita depender de SMTP; não a use para cadastro público.
5. Settings > API Keys: informe ao frontend apenas a **Project URL** e a **Publishable key** (`sb_publishable_...`). Edite `assets/supabase-config.js`. Nunca use `sb_secret_...`, service_role ou senha do banco. O arquivo de configuração público é seguro somente com as permissões do banco corretamente instaladas.
6. Em Authentication > URL Configuration, defina Site URL como `https://distritoapp.pages.dev` (depois de reservar o endereço).
7. Em Cloudflare Dashboard > Workers & Pages > Create > Pages > Connect to Git, selecione `gesseg/distritoapp`, branch `main`, framework None, sem build command, output directory `.`, projeto `distritoapp`. Confirme que o subdomínio está disponível. O GitHub Pages pode ficar ativo enquanto essa publicação é validada, mas não deve ser usado para dados comerciais reais.
8. Acesse a URL publicada. Entre como administrador; em Equipe e acesso, gere um convite para o funcionário. Envie o link privado diretamente ao destinatário. Ele informa o e-mail convidado e escolhe sua senha. Não compartilhe convites em grupos. Convites expiram em 24 horas; revogue e gere outro se necessário.
9. Teste criação sem convite (deve falhar), token expirado, reuso, e-mail diferente e acesso direto aos RPCs administrativos com barbeiro (deve falhar). Verifique a desativação de uma conta também pela API. Se necessário, recupere a senha de um funcionário no dashboard Auth do Supabase; recuperação automática por e-mail exige configurar SMTP. O usuário autenticado pode alterar sua própria senha.
10. **Não habilite o uso de dados reais ainda.** Este incremento protege a administração da equipe no servidor e exige login no painel, mas agenda, clientes, faturamento, conhecimento e WhatsApp ainda são demonstração local, e o link público continua simulado. A migração transacional e as políticas de acesso para dados operacionais são a próxima etapa.

O convite usa um token aleatório de alta entropia, armazenado apenas como hash no banco, vinculado ao e-mail e consumido uma única vez. RLS está habilitado nas tabelas de membros/convites e o acesso direto é negado; as RPCs verificam o perfil e o status de acesso no servidor. A UI usa a chave pública, sem segredos; HTTPS é obrigatório. O token de sessão fica restrito ao armazenamento da sessão da aba. O script SQL deve ser testado em um projeto Supabase antes de utilizar a autenticação real.
