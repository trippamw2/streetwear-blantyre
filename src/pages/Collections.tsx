import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { SEO, defaultSEO } from "@/components/SEO";
import { StorefrontExtras, StorefrontHeader } from "@/components/sb/StorefrontSection";
import { Button } from "@/components/ui/button";
import type { Product } from "@/data/products";
import { useProducts } from "@/hooks/useProducts";
import { useSbMerchandising, type SbCollection } from "@/hooks/useSbMerchandising";
import { useSbStorefrontSections } from "@/hooks/useSbStorefront";

const formatReleaseDate = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

const resolveProducts = (ids: string[], products: Product[]) =>
  ids.flatMap((id) => {
    const product = products.find((candidate) => candidate.id === id);
    return product ? [product] : [];
  });

const CollectionCard = ({ collection, products }: { collection: SbCollection; products: Product[] }) => {
  const items = resolveProducts(collection.productIds, products);
  const cover = collection.heroImage || items[0]?.image || "";
  const released = formatReleaseDate(collection.releaseDate);
  const isDrop = collection.kind === "drop" || collection.limitedDrop;

  return (
    <Link
      to={`/collections/${collection.slug}`}
      className="group flex h-full flex-col overflow-hidden border border-black/[0.06] bg-white transition-colors duration-200 hover:border-black/20"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#f0f0ee]">
        {cover ? (
          <img
            src={cover}
            alt={collection.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#141414]">
            <span className="text-[20px] font-black uppercase tracking-[0.12em] text-white/50">SB</span>
          </div>
        )}
        {isDrop && (
          <span className="absolute left-2 top-2 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#141414]">
            Limited drop
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="sb-ui-label text-primary">{isDrop ? "Drop" : "Collection"}</p>
        <h3 className="mt-2 text-[16px] font-black uppercase tracking-[-0.01em] leading-tight text-[#141414]">
          {collection.name}
        </h3>
        {collection.description && (
          <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-gray-600">{collection.description}</p>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <span className="sb-ui-label text-gray-500">
            {items.length} {items.length === 1 ? "piece" : "pieces"}
            {released ? ` · ${released}` : ""}
          </span>
          <span className="inline-flex items-center gap-1.5 sb-ui-label text-[#141414] transition-colors group-hover:text-primary">
            Explore <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};

const EmptySection = ({ title, message }: { title: string; message: string }) => (
  <div className="border border-dashed border-black/15 bg-white px-6 py-10 text-center">
    <p className="text-[16px] font-black uppercase tracking-[-0.01em] text-[#141414]">{title}</p>
    <p className="mx-auto mt-2 max-w-sm text-[12px] leading-relaxed text-gray-600">{message}</p>
  </div>
);

const Collections = () => {
  const { products, loading: productsLoading } = useProducts();
  const { collections, loading: merchandisingLoading } = useSbMerchandising();
  const { sections } = useSbStorefrontSections("collections");
  const loading = productsLoading || merchandisingLoading;

  const visible = collections.filter(
    (collection) =>
      collection.isActive !== false &&
      (collection.kind === "collection" || collection.kind === "drop"),
  );
  const coreCollections = visible.filter((collection) => collection.kind === "collection");
  const limitedDrops = visible.filter((collection) => collection.kind === "drop");

  const featuredPreview = products
    .filter((product) => product.is_featured || product.is_new_arrival)
    .slice(0, 4);
  const preview = featuredPreview.length > 0 ? featuredPreview : products.slice(0, 4);

  return (
    <div className="min-h-screen bg-white text-[#141414]">
      <SEO title="Collections | SB" description="Explore curated SB collections and limited drops designed for everyday urban style." path="/collections" />

      <StorefrontHeader sections={sections} />

      {loading ? (
        <div className="container flex justify-center py-14">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#141414] border-t-transparent" />
        </div>
      ) : visible.length === 0 ? (
        <section className="container py-10 sm:py-14">
          <div className="border border-black/[0.08] bg-[#f6f6f4] px-6 py-10 text-center">
            <p className="sb-ui-label text-primary">Coming soon</p>
            <h2 className="mt-3 sb-section-title text-[#141414]">
              New collections are being curated
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[12px] leading-relaxed text-gray-600">
              Nothing is live here just yet. Explore the pieces already in the shop.
            </p>
            <Link to="/shop" className="mt-6 inline-flex h-10 items-center justify-center gap-2 bg-[#141414] px-6 text-[10px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-primary">
              Shop collection <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {preview.length > 0 && (
            <div className="mt-10">
              <p className="sb-ui-label text-primary">Start here</p>
              <h3 className="mt-2 sb-section-title text-[#141414]">
                Popular right now
              </h3>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                {preview.map((product, index) => (
                  <ProductCard key={product.id} product={product} index={index} />
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          <section id="collections" className="container scroll-mt-24 py-10 sm:py-14">
            <div className="mb-6 sm:mb-8">
              <p className="sb-ui-label text-primary">The wardrobe</p>
              <h2 className="mt-2 sb-section-title text-[#141414]">
                Collections
              </h2>
              <p className="mt-2 max-w-md text-[12px] leading-relaxed text-gray-600">
                Core lines made to mix, match and wear every day.
              </p>
            </div>
            {coreCollections.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {coreCollections.map((collection) => (
                  <CollectionCard key={collection.id} collection={collection} products={products} />
                ))}
              </div>
            ) : (
              <EmptySection
                title="Core collections are on the way"
                message="Our permanent lines are being put together. Check back soon, or browse individual pieces in the shop."
              />
            )}
          </section>

          <section id="drops" className="scroll-mt-24 border-t border-black/[0.06] bg-[#f6f6f4] py-10 sm:py-14">
            <div className="container">
              <div className="mb-6 sm:mb-8">
                <p className="sb-ui-label text-primary">Limited availability</p>
                <h2 className="mt-2 sb-section-title text-[#141414]">
                  Limited drops
                </h2>
                <p className="mt-2 max-w-md text-[12px] leading-relaxed text-gray-600">
                  Small runs, released with intention. When they are gone, they are gone.
                </p>
              </div>
              {limitedDrops.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                  {limitedDrops.map((collection) => (
                    <CollectionCard key={collection.id} collection={collection} products={products} />
                  ))}
                </div>
              ) : (
                <EmptySection
                  title="No drops live right now"
                  message="The next drop is in the works. Follow along and catch it when it lands."
                />
              )}
            </div>
          </section>
        </>
      )}
      <StorefrontExtras sections={sections} />
    </div>
  );
};

export default Collections;
