-- Boas-vindas: quem cria a empresa pelo convite vê uma vez a tela de apresentação
-- do CRM, com o vídeo de visão geral.
--
-- `boas_vindas_pendente` nasce falso: quem já tem conta e quem o Admin adiciona à
-- equipe não veem a tela. O cadastro por convite liga, e o botão "Começar a usar"
-- desliga, os dois pelo servidor. Sem grant de update para `authenticated`
-- (B19-02: grant por coluna): o usuário não mexe nela direto.

alter table public.profiles
  add column if not exists boas_vindas_pendente boolean not null default false;

-- Bucket PÚBLICO, só para o vídeo de apresentação (decisão da dona do produto em
-- 04/12/2026: é uma apresentação geral, sem dado de cliente). Só a chave de serviço
-- grava; sem política de listagem, como os outros buckets (20261006000006).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('boas-vindas', 'boas-vindas', true, 52428800, array['video/mp4'])
on conflict (id) do nothing;
