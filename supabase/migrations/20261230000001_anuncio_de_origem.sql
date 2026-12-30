-- B66-01: anúncio de origem do contato. Quando alguém clica num anúncio de clique para
-- o WhatsApp e manda mensagem pela API Oficial, a Meta informa o clique (`ctwa_clid`)
-- e o título do anúncio. O CRM guarda o mais recente no contato; é esse clique que a
-- conversão (B66-03) devolve ao Meta para a venda ser atribuída ao anúncio certo.
--
-- Aditiva. Volta atrás: alter table public.contacts drop column anuncio_clique,
-- drop column anuncio_titulo, drop column anuncio_em, drop column anuncio_connection_id;

alter table public.contacts
  add column if not exists anuncio_clique text,
  add column if not exists anuncio_titulo text,
  add column if not exists anuncio_em timestamptz,
  add column if not exists anuncio_connection_id uuid references public.whatsapp_connections(id) on delete set null;

comment on column public.contacts.anuncio_clique is
  'B66-01: clique do anúncio do Meta (ctwa_clid) que abriu a conversa mais recente vinda de anúncio.';
comment on column public.contacts.anuncio_titulo is
  'B66-01: título do anúncio de origem, como a Meta mandou. Pode ser nulo.';
comment on column public.contacts.anuncio_em is
  'B66-01: quando chegou a mensagem vinda do anúncio.';
comment on column public.contacts.anuncio_connection_id is
  'B66-01: número da API Oficial em que o contato chegou pelo anúncio (a conversão sai por ele).';

-- O número do anúncio tem de ser da mesma empresa do contato (B11-10: nenhuma
-- referência entre empresas). A trigger de `contacts` ganha a coluna nova.
drop trigger if exists garantir_mesma_empresa on public.contacts;
create trigger garantir_mesma_empresa
  before insert or update of atendente_id, excluido_por, anuncio_connection_id, workspace_id on public.contacts
  for each row execute function public.garantir_mesma_empresa(
    'atendente_id:profiles', 'excluido_por:profiles', 'anuncio_connection_id:whatsapp_connections');
