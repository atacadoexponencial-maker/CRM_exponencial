-- B65: notificações na hora (sino, som e lembrete vencido).
--
-- 1. `notifications` guarda o que aparece no sino. Uma linha por pessoa: quem grava é
--    só o servidor (chave de serviço), já sabendo quem deve receber. A pessoa lê as
--    dela e só pode marcar as dela como lidas (`read_at`).
-- 2. `profiles.notificacoes_vistas_em` é a última vez que a pessoa abriu o sino: o
--    número do sino conta o que chegou depois disso.
-- 3. `profiles.som_notificacoes` é a chave "Som das notificações" do Perfil.
-- 4. `reminders.notificado_em` marca o lembrete que já avisou, para o relógio não
--    avisar duas vezes.
--
-- Só acrescenta. Volta atrás:
--   drop table public.notifications;
--   alter table public.profiles drop column notificacoes_vistas_em, drop column som_notificacoes;
--   alter table public.reminders drop column notificado_em;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  -- Quem recebe. Apagar o perfil apaga as notificações dele.
  user_id uuid not null references public.profiles(id) on delete cascade,
  tipo text not null check (tipo in ('pedido_novo', 'numero_desconectado', 'numero_banido', 'lembrete_vencido')),
  titulo text not null check (char_length(titulo) between 1 and 120),
  detalhe text not null default '' check (char_length(detalhe) <= 300),
  -- Para onde o clique leva: sempre um caminho do próprio CRM.
  link text not null check (link like '/%' and link not like '//%'),
  -- O que originou o aviso (ex.: "pedido:<id>"). Com `user_id`, impede o aviso repetido.
  chave text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, chave)
);

create index notifications_da_pessoa_idx on public.notifications (user_id, created_at desc);
create index notifications_antigas_idx on public.notifications (created_at);

alter table public.notifications enable row level security;

-- Cada pessoa lê só as dela, e só com a conta ativa.
create policy "Cada um lê as próprias notificações" on public.notifications
  for select
  using (
    user_id = auth.uid()
    and exists (select 1 from public.profiles where id = auth.uid() and status = 'active')
  );

-- Marcar como lida: só a própria, e só a coluna `read_at`.
create policy "Cada um marca as próprias notificações como lidas" on public.notifications
  for update
  using (
    user_id = auth.uid()
    and exists (select 1 from public.profiles where id = auth.uid() and status = 'active')
  )
  with check (user_id = auth.uid());

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

comment on table public.notifications is
  'O que aparece no sino de cada pessoa (B65). Só o servidor grava.';

-- profiles: o usuário só grava colunas liberadas uma a uma (20261006000003).
alter table public.profiles
  add column notificacoes_vistas_em timestamptz,
  add column som_notificacoes boolean not null default true;

grant update (notificacoes_vistas_em, som_notificacoes) on public.profiles to authenticated;

comment on column public.profiles.notificacoes_vistas_em is
  'Última vez que a pessoa abriu o sino; o número do sino conta o que chegou depois (B65-02)';
comment on column public.profiles.som_notificacoes is
  'Chave "Som das notificações" do Perfil (B65-06)';

-- reminders: o lembrete que já avisou no sino.
alter table public.reminders add column notificado_em timestamptz;

comment on column public.reminders.notificado_em is
  'Quando o lembrete avisou no sino. Vazio, ou anterior a due_at (lembrete adiado), ainda avisa (B65-05)';

-- O relógio procura, a cada chamada, os pendentes que venceram e ainda não avisaram.
create index reminders_a_avisar_idx on public.reminders (due_at)
  where status = 'pendente';
