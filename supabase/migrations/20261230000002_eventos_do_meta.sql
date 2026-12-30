-- B66-02: eventos do Meta por número da API Oficial. O Admin liga em Configurações >
-- WhatsApp; o CRM pede à Meta o conjunto de dados (dataset) da conta do WhatsApp
-- Business daquele número e guarda o id. Com o id, as automações enviam conversões
-- (B66-03). Nulo: eventos desligados.
--
-- Aditiva. Volta atrás: alter table public.whatsapp_connections drop column meta_dataset_id;

alter table public.whatsapp_connections
  add column if not exists meta_dataset_id text;

comment on column public.whatsapp_connections.meta_dataset_id is
  'B66-02: conjunto de dados (dataset) do Meta para onde vão as conversões deste número. Nulo: eventos desligados.';

-- A tabela tem leitura por coluna (20261006000004): a coluna nova entra com o grant
-- dela. O id do conjunto de dados não é credencial; o token continua fora.
grant select (meta_dataset_id) on public.whatsapp_connections to authenticated;
