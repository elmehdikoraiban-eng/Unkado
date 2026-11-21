-- Vrais modèles des boutiques pour chaque idée du quiz, calculés au déploiement (la recherche directe dépassait 15 s).
create table if not exists mn_idea_models (
  idea text not null,
  product_id text not null,
  rank int not null,
  primary key (idea, product_id)
);
create index if not exists mn_idea_models_rank_idx on mn_idea_models (idea, rank)
