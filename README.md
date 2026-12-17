# Distrito App

Protótipo funcional responsivo e estático para a Distrito Barbearia. Não utilizar dados reais nesta versão.

## Executar
Abra `index.html` no navegador ou use GitHub Pages (Settings > Pages > Deploy from a branch > main / root). Não há dependências de compilação.

Rotas: `#dashboard` gestão, `#agenda` agenda, `#agendar` jornada do cliente, `#reserva=<id>` gestão demonstrativa da reserva.

## Regras do MVP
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
