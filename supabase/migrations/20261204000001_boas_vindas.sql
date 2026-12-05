-- Boas-vindas: quem cria a empresa pelo convite vê uma vez a tela de apresentação
-- do CRM, com o vídeo de visão geral.
--
-- `boas_vindas_pendente` nasce falso: quem já tem conta e quem o Admin adiciona à
-- equipe não veem a tela. O cadastro por convite liga, e o botão "Começar a usar"
-- desliga, os dois pelo servidor. Sem grant de update para `authenticated`
-- (B19-02: grant por coluna): o usuário não mexe nela direto.

alter table public.profiles
  add column if not exists boas_vindas_pendente boolean not null default false;

-- O vídeo fica na Panda Vídeos (player embutido); nada dele mora no banco.
