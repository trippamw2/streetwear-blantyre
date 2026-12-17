-- SB homepage: put shopping first, then the brand story and support.
-- Brand-scoped so Lake Fresh storefront sections are untouched.

begin;

update public.sb_storefront_sections
set sort_order = case section_key
  when 'hero' then 10
  when 'marquee' then 20
  when 'category-grid' then 30
  when 'product-grid' then 40
  when 'editorial-split' then 50
  when 'campaign-banner' then 60
  when 'trust-support' then 70
  when 'final-cta' then 80
end
where brand_id = '11111111-1111-1111-1111-111111111111'::uuid
  and page_key = 'home'
  and section_key in (
    'hero',
    'marquee',
    'category-grid',
    'product-grid',
    'editorial-split',
    'campaign-banner',
    'trust-support',
    'final-cta'
  );

-- Keep the live homepage WhatsApp CTA aligned with the rest of SB.
update public.sb_storefront_sections
set secondary_cta_label = 'WhatsApp us',
    secondary_cta_href = 'https://wa.me/265884565963'
where brand_id = '11111111-1111-1111-1111-111111111111'::uuid
  and page_key = 'home'
  and section_key = 'final-cta';

commit;
