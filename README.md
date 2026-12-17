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
