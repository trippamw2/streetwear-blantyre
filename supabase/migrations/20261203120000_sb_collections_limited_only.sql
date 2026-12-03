-- Let a collection opt into limited/drop-only membership. Existing collections
-- keep their current pieces (default false); the admin UI turns this on for new
-- drops and can be toggled per collection.
alter table public.sb_collections
  add column if not exists limited_only boolean not null default false;

comment on column public.sb_collections.limited_only is
  'When true, membership is restricted to limited-drop or recently released products.';
