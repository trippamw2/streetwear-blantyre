# SB A/B Test Plan (real-data only)

Use this plan only after baseline analytics data is collected. Do not declare winners without enough traffic/conversions.

## Instrumented events (already in code)
- `view_product` (product_id, name, value)
- `add_to_bag` (product_id/name, quantity, value, print)
- `begin_checkout` (items, value)
- `purchase` (order_id, value, currency, items, payment_method, has_print) — fired when SB order is created and user is redirected to PayChangu
- `print_design_start` (design_slug, moment, name)
- `print_design_save` (design_slug, moment, signed_in)
- `print_design_share` (design_slug, moment)

## Priority tests
1. **Home hero CTA copy/placement**
   - Variant A: current hero CTA
   - Variant B: clearer “Shop Tees / Create Your Tee” split CTA
   - Primary metric: CTA click-through, add_to_bag rate, begin_checkout rate

2. **Product detail trust block position**
   - Variant A: trust block below fold
   - Variant B: trust block near add-to-bag
   - Primary metric: add_to_bag, checkout start, support WhatsApp clicks

3. **Print Studio design card CTA**
   - Variant A: “Personalise”
   - Variant B: “Make this tee”
   - Primary metric: print_design_start, save/share, purchase with print items

4. **Checkout summary clarity**
   - Variant A: current summary
   - Variant B: stronger delivery/total/what-happens-next summary
   - Primary metric: begin_checkout -> purchase completion

5. **Cart cross-sell module**
   - Variant A: no cross-sell
   - Variant B: real-product “Complete the look”
   - Primary metric: add_to_bag from cart, AOV, checkout rate

## Guardrails
- Run one major test at a time per surface.
- Minimum sample: define before launch (traffic-dependent).
- Segment by mobile vs desktop.
- Exclude internal/admin traffic where possible.
- Never use fake urgency, fake reviews, or fake stock claims.
