-- SB storefront CMS: every marketing section on the SB storefront can be
-- created, edited, reordered, hidden, and removed from admin, with images stored
-- in the existing public product-images bucket.

create table if not exists public.sb_storefront_sections (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null default '11111111-1111-1111-1111-111111111111'::uuid
    references public.brands(id) on delete cascade,
  page_key text not null,
  section_key text not null,
  section_type text not null,
  eyebrow text,
  heading text,
  heading_accent text,
  subheading text,
  body text,
  cta_label text,
  cta_href text,
  secondary_cta_label text,
  secondary_cta_href text,
  image_url text,
  image_alt text,
  secondary_image_url text,
  secondary_image_alt text,
  items jsonb not null default '[]'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_storefront_sections_page_section_unique
    unique (brand_id, page_key, section_key)
);

create index if not exists sb_storefront_sections_page_order_idx
  on public.sb_storefront_sections (brand_id, page_key, is_active, sort_order);

drop trigger if exists set_sb_storefront_sections_updated_at
  on public.sb_storefront_sections;
create trigger set_sb_storefront_sections_updated_at
  before update on public.sb_storefront_sections
  for each row execute function public.set_updated_at();

alter table public.sb_storefront_sections enable row level security;

drop policy if exists sb_storefront_sections_public_read
  on public.sb_storefront_sections;
create policy sb_storefront_sections_public_read
  on public.sb_storefront_sections
  for select to anon, authenticated
  using (
    is_active
    and brand_id = '11111111-1111-1111-1111-111111111111'::uuid
  );

drop policy if exists sb_storefront_sections_admin_all
  on public.sb_storefront_sections;
create policy sb_storefront_sections_admin_all
  on public.sb_storefront_sections
  for all to authenticated
  using (public.has_brand_access(brand_id))
  with check (public.has_brand_access(brand_id));

grant select on public.sb_storefront_sections to anon, authenticated;
grant insert, update, delete on public.sb_storefront_sections to authenticated;

insert into public.sb_storefront_sections (
  page_key, section_key, section_type,
  eyebrow, heading, heading_accent, subheading, body,
  cta_label, cta_href, secondary_cta_label, secondary_cta_href,
  image_url, image_alt, secondary_image_url, secondary_image_alt,
  items, settings, sort_order, is_active
) values
  (
    'home', 'hero', 'hero',
    'Streetwear in Malawi', 'Your style.', 'Your everyday.',
    'Quality tees, vests, shirts, and shorts. Made for real life in Malawi.', null,
    'Shop now', '/shop', 'View collections', '/collections',
    '/images/sb/home-menu.jpg', 'SB streetwear clothing', null, null,
    $json$[{"label":"Quality feel"},{"label":"Easy to order"},{"label":"Delivered in Malawi"}]$json$::jsonb,
    '{}'::jsonb, 10, true
  ),
  (
    'home', 'marquee', 'marquee',
    null, null, null, null, null,
    null, null, null, null,
    null, null, null, null,
    $json$[{"label":"Your Style"},{"label":"Your Everyday"},{"label":"Tees"},{"label":"Vests"},{"label":"Shirts"},{"label":"Shorts"},{"label":"Made For Malawi"}]$json$::jsonb,
    '{}'::jsonb, 20, true
  ),
  (
    'home', 'category-grid', 'category_grid',
    'The wardrobe', 'Built for how you live.', null, null, null,
    'Shop all', '/shop', null, null,
    null, null, null, null,
    $json$[{"label":"T Shirts","slug":"t-shirts","image":"/images/sb/home-street.jpg","caption":"SB Clothing","cta":"Shop now"},{"label":"Vests","slug":"vests","image":"/images/sb/look-01.jpg","caption":"SB Clothing","cta":"Shop now"},{"label":"Shirts","slug":"short-sleeve-shirts","image":"/images/sb/urban-blue-style-duo.jpg","caption":"SB Clothing","cta":"Shop now"},{"label":"Shorts","slug":"shorts","image":"/images/sb/street-campaign.jpg","caption":"SB Clothing","cta":"Shop now"}]$json$::jsonb,
    '{}'::jsonb, 30, true
  ),
  (
    'home', 'editorial-split', 'editorial_split',
    'The SB standard', 'Look sharp.', 'Feel easy.',
    null,
    'SB is everyday streetwear for Malawi. Simple pieces. Good quality. Made for the way you move.',
    'Our story', '/about', null, null,
    '/images/sb/blue-streetwear-squad.jpg', 'People wearing SB streetwear in Malawi', null, null,
    $json$[{"title":"Quality you can feel","copy":"Clean fits, comfortable fabrics, made to wear often."},{"title":"Simple to style","copy":"Tees, vests, shirts, and shorts that work together."},{"title":"Easy to get","copy":"Order on your phone and get delivery across Malawi."}]$json$::jsonb,
    '{"imageSide":"left"}'::jsonb, 40, true
  ),
  (
    'home', 'product-grid', 'product_grid',
    'Selected for you', 'Popular now.', null, null, null,
    'New arrivals', '/shop?sort=new', null, null,
    null, null, null, null,
    '[]'::jsonb,
    '{"source":"featured","limit":8}'::jsonb, 50, true
  ),
  (
    'home', 'campaign-banner', 'campaign_banner',
    'Everyday streetwear', 'Dress like you mean it.', null, null,
    'From campus to city streets. One look, ready for the day.',
    'Shop the collection', '/shop', null, null,
    '/images/sb/home-street.jpg', 'SB streetwear campaign', null, null,
    '[]'::jsonb,
    '{"overlay":"dark"}'::jsonb, 60, true
  ),
  (
    'home', 'trust-support', 'trust_support',
    'Buy with confidence', 'Real style. Real support.', null, null,
    'Simple shopping, secure payment, and help when you need it.',
    null, null, null, null,
    '/images/sb/urban-blue-style-duo.jpg', 'Person wearing SB streetwear',
    '/images/sb/hero-campaign.jpg', 'SB streetwear look',
    $json$[{"label":"Secure checkout","value":"Pay safely with PayChangu"},{"label":"Delivery","value":"Across Malawi, to your area"},{"label":"Easy exchange","value":"14-day size exchange on eligible items"},{"label":"Need help?","value":"WhatsApp us anytime"}]$json$::jsonb,
    '{"showTestimonials":true,"testimonialsEyebrow":"Real reviews","testimonialsHeading":"Worn by real people.","paymentBadges":["PayChangu","Airtel Money","TNM Mpamba","Visa/Mastercard"]}'::jsonb,
    70, true
  ),
  (
    'home', 'final-cta', 'final_cta',
    'SB Streetwear', 'Your next look', 'starts here.', null, null,
    'Shop now', '/shop', 'WhatsApp us', 'https://wa.me/265982972977',
    null, null, null, null,
    '[]'::jsonb,
    '{}'::jsonb, 80, true
  ),
  (
    'collections', 'hero', 'page_hero',
    'Curated with care', 'Collections', '& drops.',
    'Clothes that go well together. Shop full collections and limited drops.', null,
    'Explore collections', '#collections', 'Shop all', '/shop',
    '/images/sb/home-street.jpg', 'SB collections campaign', null, null,
    '[]'::jsonb,
    '{"imageOpacity":30,"align":"left"}'::jsonb, 10, true
  ),
  (
    'looks', 'intro', 'page_intro',
    'Styled with intention', 'Looks', null,
    'Full fits for everyday urban life. Every look is built from pieces you can wear, style your way, and shop right now.',
    null, null, null, null, null,
    null, null, null, null,
    '[]'::jsonb,
    '{"variant":"centered"}'::jsonb, 10, true
  ),
  (
    'looks', 'shoppable', 'feature_columns',
    'Shop the story', 'Every look is shoppable', null, null,
    'Nothing here is just for the camera. Open any look to see the exact pieces, why each one is in the edit, and add your favourites straight to the bag.',
    'Shop all', '/shop', null, null,
    null, null, null, null,
    $json$[{"title":"Real pieces","copy":"Every item is real and ready to buy."},{"title":"Add to bag","copy":"Pick only what you want."},{"title":"Easy styling","copy":"See how to wear it."}]$json$::jsonb,
    '{"variant":"centered"}'::jsonb, 90, true
  ),
  (
    'stories', 'intro', 'page_intro',
    'Publication', 'The Culture Journal', null,
    'Stories, style notes, and community moments from SB. Inspiration for campus days, city moves, creative energy, and weekend life.',
    null, null, null, null, null,
    null, null, null, null,
    '[]'::jsonb,
    '{"variant":"centered"}'::jsonb, 10, true
  ),
  (
    'lookbooks', 'intro', 'page_intro',
    'Collections', 'Lookbooks', null,
    'Curated collections. Editorial vision. The culture, styled.',
    null, null, null, null, null,
    null, null, null, null,
    '[]'::jsonb,
    '{"variant":"centered"}'::jsonb, 10, true
  ),
  (
    'about', 'hero', 'page_hero',
    'About SB', 'Your style,', 'every day.',
    'SB makes streetwear simple. Tees, vests, shirts, and shorts that feel good and look good.',
    null,
    'Shop now', '/shop', 'Chat with us', '/contact',
    '/images/sb/urban-blue-style-duo.jpg', 'SB streetwear in everyday life', null, null,
    '[]'::jsonb,
    '{"imageOpacity":35,"align":"left"}'::jsonb, 10, true
  ),
  (
    'about', 'values', 'feature_columns',
    'What we stand for', 'Style made simple.', null, null,
    'Good clothes should be easy. Easy to choose, easy to wear, easy to love.',
    null, null, null, null,
    null, null, null, null,
    $json$[{"title":"Easy to choose","copy":"Only clothes that fit real life."},{"title":"Everyday essentials","copy":"Tees, vests, shirts, and shorts."},{"title":"Urban style","copy":"Made for Malawi city life."},{"title":"For you","copy":"For school, work, and weekends."}]$json$::jsonb,
    '{"variant":"split"}'::jsonb, 20, true
  ),
  (
    'about', 'promise', 'editorial_split',
    'SB Promise', 'Good style. Easy shopping.', null, null,
    'We make it easy to find clothes you love and get them delivered across Malawi.',
    'Shop now', '/shop', null, null,
    '/images/sb/blue-streetwear-squad.jpg', 'SB streetwear in everyday life', null, null,
    '[]'::jsonb,
    '{"imageSide":"left"}'::jsonb, 30, true
  ),
  (
    'contact', 'hero', 'page_hero',
    'Contact SB', 'Need help?', null,
    'Ask about size, stock, delivery, or your order. We reply fast on WhatsApp.',
    null, null, null, null, null,
    '/images/sb/street-campaign.jpg', 'SB streetwear', null, null,
    '[]'::jsonb,
    '{"imageOpacity":25,"align":"left"}'::jsonb, 10, true
  )
on conflict (brand_id, page_key, section_key) do nothing;
