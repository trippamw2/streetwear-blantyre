import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { culturePillars } from "@/data/products";
import { SB_PRODUCT_TYPES } from "@/data/sbArchitecture";
import { useProducts } from "@/hooks/useProducts";
import { useSbSubcategories } from "@/hooks/useSbSubcategories";
import { useWearableCategories } from "@/hooks/useWearableCategories";
import { useSbStorefrontSections } from "@/hooks/useSbStorefront";
import { ProductCard } from "@/components/ProductCard";
import { PromotionSlider } from "@/components/PromotionSlider";
import { SEO, defaultSEO } from "@/components/SEO";
import { StorefrontExtras } from "@/components/sb/StorefrontSection";
import { PageSkeleton } from "@/components/Skeletons";
import { Search, X, SlidersHorizontal, ArrowUpDown, ChevronRight, RotateCcw } from "lucide-react";
import { trackSbEvent } from "@/lib/analytics";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const PRODUCTS_PER_PAGE = 12;

const styleSlug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, loading: productsLoading } = useProducts();
  const { categories, loading: categoriesLoading } = useWearableCategories();
  const { subcategories, loading: subcategoriesLoading } = useSbSubcategories();
  const { sections } = useSbStorefrontSections("shop");
  const loading = productsLoading || categoriesLoading || subcategoriesLoading;

  const categoryParam = searchParams.get("category") || "all";
  const styleParam = searchParams.get("style") || "";
  const qParam = searchParams.get("q") || "";

  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [selectedStyle, setSelectedStyle] = useState(styleParam);
  const [selectedCulture, setSelectedCulture] = useState(searchParams.get("culture") || "");
  const [searchQuery, setSearchQuery] = useState(qParam);
  const [sortBy, setSortBy] = useState<"newest" | "best" | "price-low" | "price-high" | "name">(() => {
    const s = searchParams.get("sort");
    return s === "best" || s === "price-low" || s === "price-high" || s === "name" ? s : "newest";
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedSize, setSelectedSize] = useState<string>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [priceMin, setPriceMin] = useState(0);
  const [priceMax, setPriceMax] = useState(1000000);
  const [visibleCount, setVisibleCount] = useState(PRODUCTS_PER_PAGE);

  // Keep filters in sync with header/category links and navbar search.
  useEffect(() => {
    setSelectedCategory(categoryParam);
  }, [categoryParam]);

  useEffect(() => {
    setSelectedStyle(styleParam);
  }, [styleParam]);

  useEffect(() => {
    setSearchQuery(qParam);
  }, [qParam]);

  useEffect(() => {
    const q = qParam.trim();
    if (q.length >= 2) trackSbEvent("search", { query: q.slice(0, 60), source: "shop" });
  }, [qParam]);

  const filtersTracked = useRef(false);
  useEffect(() => {
    if (!filtersTracked.current) {
      filtersTracked.current = true;
      return;
    }
    trackSbEvent("filter_shop", {
      action: "change",
      category: selectedCategory,
      style: selectedStyle,
      culture: selectedCulture,
      size: selectedSize,
      in_stock_only: inStockOnly,
      price_min: priceMin,
      price_max: priceMax,
      brands: selectedBrands.length,
    });
  }, [selectedCategory, selectedStyle, selectedCulture, selectedSize, inStockOnly, priceMin, priceMax, selectedBrands.length]);

  useEffect(() => {
    setVisibleCount(PRODUCTS_PER_PAGE);
  }, [selectedCategory, selectedStyle, selectedCulture, searchQuery, selectedBrands, selectedSize, inStockOnly, priceMin, priceMax, sortBy]);

  const categoryName =
    selectedCategory === "all"
      ? null
      : categories.find((c) => c.slug === selectedCategory)?.name ||
        selectedCategory.replace(/-/g, " ");
  const selectedType = SB_PRODUCT_TYPES.find((type) => type.slug === selectedCategory);
  const visibleSubcategories =
    selectedCategory === "all"
      ? subcategories
      : subcategories.filter((sub) => sub.productTypeCode === selectedType?.code);

  const allSizes = useMemo(
    () =>
      [...new Set(products.flatMap((p) => (p.types || []).map((t) => t.name)))]
        .filter(Boolean)
        .sort(),
    [products],
  );

  const allBrands = useMemo(
    () =>
      [...new Set(products.map((p) => (p.brand || "").trim()).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b)),
    [products],
  );

  const priceFloor = useMemo(
    () => (products.length ? Math.floor(Math.min(...products.map((p) => p.price)) / 1000) * 1000 : 0),
    [products],
  );
  const priceCeiling = useMemo(
    () => (products.length ? Math.ceil(Math.max(...products.map((p) => p.price)) / 1000) * 1000 : 1000000),
    [products],
  );

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const filtered = products.filter((p) => {
    const matchesCategory = selectedCategory === "all" || p.category?.toLowerCase() === selectedCategory.toLowerCase();
    const matchesStyle = !selectedStyle || styleSlug(p.subcategory || "") === selectedStyle;
    const matchesCulture = !selectedCulture || p.culture_pillar === selectedCulture;
    const haystack = `${p.name} ${p.benefit} ${p.brand || ""}`.toLowerCase();
    const matchesSearch = !searchQuery || haystack.includes(searchQuery.toLowerCase());
    const matchesBrand =
      selectedBrands.length === 0 || selectedBrands.includes((p.brand || "").trim());
    const matchesPrice = p.price >= priceMin && p.price <= priceMax;
    const matchesStock = !inStockOnly || (p.stock ?? 0) > 0;
    const matchesSize = selectedSize === "all" || (p.types || []).some((t) => t.name === selectedSize);
    return matchesCategory && matchesStyle && matchesCulture && matchesSearch && matchesBrand && matchesPrice && matchesStock && matchesSize;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;
      case "price-high":
        return b.price - a.price;
      case "name":
        return a.name.localeCompare(b.name);
      case "best":
        return (
          Number(Boolean(b.is_best_seller || b.bestseller)) - Number(Boolean(a.is_best_seller || a.bestseller)) ||
          Number(Boolean(b.is_featured || b.featured)) - Number(Boolean(a.is_featured || a.featured)) ||
          a.name.localeCompare(b.name)
        );
      default:
        return Number(Boolean(b.is_new_arrival || b.new_arrival)) - Number(Boolean(a.is_new_arrival || a.new_arrival)) || a.name.localeCompare(b.name);
    }
  });

  const visibleProducts = sorted.slice(0, visibleCount);
  const hasMore = visibleCount < sorted.length;

  const activeFilterCount =
    (selectedCategory !== "all" ? 1 : 0) +
    (selectedStyle ? 1 : 0) +
    (selectedCulture ? 1 : 0) +
    (searchQuery ? 1 : 0) +
    (selectedBrands.length ? 1 : 0) +
    (selectedSize !== "all" ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (priceMin > priceFloor || priceMax < priceCeiling ? 1 : 0);

  const activeFilters: { label: string; clear: () => void }[] = [];
  if (categoryName) {
    activeFilters.push({
      label: categoryName,
      clear: () => {
        setSelectedCategory("all");
        updateParam("category", "all");
      },
    });
  }
  if (selectedStyle) {
    activeFilters.push({
      label: subcategories.find((sub) => sub.slug === selectedStyle)?.name || selectedStyle,
      clear: () => {
        setSelectedStyle("");
        updateParam("style", "");
      },
    });
  }
  if (selectedCulture) {
    activeFilters.push({
      label: culturePillars.find((pillar) => pillar.id === selectedCulture)?.label || selectedCulture,
      clear: () => {
        setSelectedCulture("");
        updateParam("culture", "");
      },
    });
  }
  if (searchQuery) {
    activeFilters.push({
      label: `Search: ${searchQuery}`,
      clear: () => {
        setSearchQuery("");
        updateParam("q", "");
      },
    });
  }
  selectedBrands.forEach((brand) => {
    activeFilters.push({
      label: brand,
      clear: () => setSelectedBrands((prev) => prev.filter((item) => item !== brand)),
    });
  });
  if (selectedSize !== "all") {
    activeFilters.push({
      label: `Size ${selectedSize}`,
      clear: () => setSelectedSize("all"),
    });
  }
  if (inStockOnly) {
    activeFilters.push({
      label: "In stock only",
      clear: () => setInStockOnly(false),
    });
  }
  if (priceMin > priceFloor || priceMax < priceCeiling) {
    activeFilters.push({
      label: `Price ${priceMin.toLocaleString("en-US")} to ${priceMax.toLocaleString("en-US")}`,
      clear: () => {
        setPriceMin(priceFloor);
        setPriceMax(priceCeiling);
      },
    });
  }

  const clearFilters = () => {
    setSelectedCategory("all");
    setSelectedStyle("");
    setSelectedCulture("");
    setSearchQuery("");
    setSelectedBrands([]);
    setSelectedSize("all");
    setInStockOnly(false);
    setPriceMin(priceFloor);
    setPriceMax(priceCeiling);
    setSearchParams({}, { replace: true });
  };

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand],
    );
  };

  if (loading) {
    return (
      <div className="bg-white">
        <div className="container py-8 sm:py-12">
          <PromotionSlider page="shop" className="mb-6" />
          <PageSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <SEO {...defaultSEO.shop} />

      {/* PAGE HEADER */}
      <section className="border-b border-black/10 bg-white">
        <div className="container py-8 sm:py-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="sb-ui-label text-primary">{categoryName || "The collection"}</p>
              <h1 className="mt-2 sb-section-title text-[#0a0a0a]">
                {categoryName || "Shop all"}
              </h1>
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-gray-600 sm:text-[14px]">
                {selectedCategory === "all"
                  ? "Streetwear for the youth. Find your next tee, vest, shirt, or shorts — made for everyday moves in Malawi."
                  : selectedType?.description || "Clean streetwear fits for everyday Malawi."}
              </p>
            </div>
            <p className="sb-ui-label text-gray-500">
              {sorted.length} {sorted.length === 1 ? "piece" : "pieces"}
            </p>
          </div>

          <div className="mt-6">
            <PromotionSlider page="shop" />
          </div>
        </div>
      </section>

      <div className="container py-6 sm:py-10">
        {/* SEARCH + TOOLBAR */}
        <div className="mb-4 flex flex-col gap-2 sm:mb-6 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <Input
              placeholder="Search pieces, brands, styles..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                updateParam("q", e.target.value);
              }}
              className="h-10 rounded-none border-black/10 bg-white pl-10 pr-9 text-[12px] text-gray-900 placeholder:text-gray-500 focus-visible:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  updateParam("q", "");
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-500 hover:text-gray-900"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-1 items-center gap-2">
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => {
                const next = !showFilters;
                setShowFilters(next);
                if (next) trackSbEvent("filter_shop", { action: "open", category: selectedCategory });
              }}
              className="h-10 gap-2 px-4 text-[12px]"
              aria-expanded={showFilters}
              aria-controls="shop-filters"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <span
                  className={`ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    showFilters ? "bg-white text-primary" : "bg-primary text-white"
                  }`}
                >
                  {activeFilterCount}
                </span>
              )}
            </Button>

            <div className="relative flex-1 sm:flex-none">
              <ArrowUpDown className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500" />
              <select
                value={sortBy}
                onChange={(e) => {
                  const v = e.target.value as typeof sortBy;
                  setSortBy(v);
                  updateParam("sort", v === "newest" ? "" : v);
                }}
                aria-label="Sort products"
                className="h-10 w-full appearance-none rounded-none border border-black/15 bg-white pl-10 pr-9 text-[12px] font-medium text-gray-900 focus:border-primary focus:outline-none sm:w-auto"
              >
                <option value="newest">Newest</option>
                <option value="best">Best sellers</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="name">Name</option>
              </select>
              <ChevronRight className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-90 text-gray-500" />
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="hidden items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-600 hover:text-primary sm:inline-flex"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear all
              </button>
            )}
          </div>
        </div>

        {/* ACTIVE FILTERS */}
        {activeFilters.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 sm:mb-5">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-600">
              Active filters
            </span>
            {activeFilters.map((filter) => (
              <button
                key={filter.label}
                type="button"
                onClick={filter.clear}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/10"
              >
                {filter.label}
                <X className="h-3 w-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="text-[11px] font-semibold text-gray-600 underline underline-offset-4 hover:text-primary"
            >
              Clear all
            </button>
          </div>
        )}

        {/* FILTER PANEL */}
        {showFilters && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              onClick={() => setShowFilters(false)}
              aria-hidden="true"
            />
            <div id="shop-filters" role="region" aria-label="Product filters" className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl border border-gray-200 bg-white p-4 shadow-2xl sm:p-6 lg:static lg:z-20 lg:mb-6 lg:max-h-none lg:overflow-visible lg:rounded-none lg:bg-gray-50 lg:p-6 lg:shadow-sm lg:sticky lg:top-24">
              <div className="mb-4 flex items-center justify-between lg:hidden">
                <h2 className="text-[14px] font-bold uppercase tracking-[0.04em] text-gray-900">Filters</h2>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="rounded-full p-2 text-gray-600 hover:bg-gray-100"
                  aria-label="Close filters"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-5">
                {visibleSubcategories.length > 0 && (
                  <div>
                    <h3 className="mb-2.5 text-xs font-bold uppercase tracking-[0.12em] text-gray-900">Style</h3>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStyle("");
                          updateParam("style", "");
                        }}
                        className={`border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          !selectedStyle ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-gray-200 text-gray-600 hover:border-[#0a0a0a] hover:text-[#0a0a0a]"
                        }`}
                      >
                        All styles
                      </button>
                      {visibleSubcategories.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setSelectedStyle(sub.slug);
                            updateParam("style", sub.slug);
                          }}
                          className={`border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            selectedStyle === sub.slug ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-gray-200 text-gray-600 hover:border-[#0a0a0a] hover:text-[#0a0a0a]"
                          }`}
                        >
                          {sub.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="mb-2.5 text-xs font-bold uppercase tracking-[0.12em] text-gray-900">Size</h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSize("all")}
                      className={`border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        selectedSize === "all" ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-gray-200 text-gray-600 hover:border-[#0a0a0a] hover:text-[#0a0a0a]"
                      }`}
                    >
                      All sizes
                    </button>
                    {allSizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          selectedSize === size ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-gray-200 text-gray-600 hover:border-[#0a0a0a] hover:text-[#0a0a0a]"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-3">
                    <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-gray-900">Price</h3>
                    <span className="text-[11px] text-gray-500">MWK</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "Any price", min: priceFloor, max: priceCeiling },
                      { label: "Under 20K", min: 0, max: 20000 },
                      { label: "20Kâ€“40K", min: 20000, max: 40000 },
                      { label: "40K+", min: 40000, max: 1000000 },
                    ].map((range) => {
                      const active = priceMin === range.min && priceMax === range.max;
                      return (
                        <button
                          key={range.label}
                          type="button"
                          onClick={() => {
                            setPriceMin(range.min);
                            setPriceMax(range.max);
                          }}
                          className={`border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            active ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-gray-200 text-gray-600 hover:border-[#0a0a0a] hover:text-[#0a0a0a]"
                          }`}
                        >
                          {range.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex w-fit cursor-pointer items-center gap-2.5 border border-gray-200 bg-white px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span className="text-xs font-semibold text-gray-700">In stock only</span>
                </label>

                {allBrands.length > 1 && (
                  <div>
                    <h3 className="mb-2.5 text-xs font-bold uppercase tracking-[0.12em] text-gray-900">Brand</h3>
                    <div className="flex flex-wrap gap-2">
                      {allBrands.map((brand) => (
                        <button
                          key={brand}
                          type="button"
                          onClick={() => toggleBrand(brand)}
                          className={`border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            selectedBrands.includes(brand)
                              ? "border-[#0a0a0a] bg-[#0a0a0a] text-white"
                              : "border-gray-200 text-gray-600 hover:border-[#0a0a0a] hover:text-[#0a0a0a]"
                          }`}
                        >
                          {brand}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-5 flex gap-3 lg:hidden">
                <Button variant="outline" className="flex-1" onClick={clearFilters}>Clear all</Button>
                <Button className="flex-1" onClick={() => setShowFilters(false)}>Show results</Button>
              </div>
            </div>
          </>
        )}

        {/* CATEGORY CHIPS */}
        <div className="mb-5 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex min-w-max gap-4 border-b border-black/10 sm:min-w-0 sm:flex-wrap sm:gap-x-5 sm:gap-y-0">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                updateParam("category", "all");
              }}
              className={`border-b-2 px-0.5 pb-3 pt-1 text-[12px] font-bold uppercase tracking-[0.08em] transition-colors ${
                selectedCategory === "all"
                  ? "border-[#0a0a0a] text-[#0a0a0a]"
                  : "border-transparent text-gray-500 hover:text-[#0a0a0a]"
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(c.slug);
                  updateParam("category", c.slug);
                }}
                className={`border-b-2 px-0.5 pb-3 pt-1 text-[12px] font-bold uppercase tracking-[0.08em] transition-colors ${
                  selectedCategory === c.slug
                    ? "border-[#0a0a0a] text-[#0a0a0a]"
                    : "border-transparent text-gray-500 hover:text-[#0a0a0a]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* STYLE CHIPS (only when a category has styles) */}
        {visibleSubcategories.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">Style</span>
            <button
              type="button"
              onClick={() => {
                setSelectedStyle("");
                updateParam("style", "");
              }}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                selectedStyle === ""
                  ? "border-[#0a0a0a] bg-[#0a0a0a] text-white"
                  : "border-gray-200 text-gray-600 hover:border-[#0a0a0a] hover:text-[#0a0a0a]"
              }`}
            >
              All
            </button>
            {visibleSubcategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  setSelectedStyle(sub.slug);
                  updateParam("style", sub.slug);
                }}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  selectedStyle === sub.slug
                    ? "border-[#0a0a0a] bg-[#0a0a0a] text-white"
                    : "border-gray-200 text-gray-600 hover:border-[#0a0a0a] hover:text-[#0a0a0a]"
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}

        {/* PRODUCT GRID */}
        <section className="-mx-4 mt-6 bg-[#efefef] px-4 py-6 sm:-mx-6 sm:px-6 sm:py-8 lg:-mx-8 lg:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600">
            <span>
              {sorted.length > 0
                ? `Showing ${Math.min(visibleCount, sorted.length)} of ${sorted.length} pieces`
                : "0 pieces found"}
            </span>
            <span className="text-gray-500">
              {sortBy === "best"
                ? "Best sellers first"
                : sortBy === "newest"
                  ? "New arrivals first"
                  : sortBy === "price-low"
                    ? "Lowest price first"
                    : sortBy === "price-high"
                      ? "Highest price first"
                      : "A-Z"}
            </span>
          </div>
          {sorted.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-x-3 lg:grid-cols-4">
                {visibleProducts.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>

              {hasMore && (
                <div className="mt-8 flex justify-center">
                  <Button onClick={() => setVisibleCount((v) => v + PRODUCTS_PER_PAGE)} variant="outline" className="h-10 rounded-none px-5 text-[11px] font-bold uppercase tracking-[0.14em]">
                    Load more ({sorted.length - visibleCount} left)
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="border border-black/10 bg-white px-6 py-14 text-center">
              <Search className="mx-auto mb-3 h-7 w-7 text-primary" />
              <h2 className="sb-section-title text-[#0a0a0a]">No pieces match those filters</h2>
              <p className="mx-auto mt-2 max-w-sm text-[12px] text-gray-600">
                Try a different size, price, or category. You can also clear filters and browse everything.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button onClick={clearFilters} className="h-10 px-5 text-[11px] font-bold uppercase tracking-[0.14em]" variant="hero">
                  Clear filters
                </Button>
                <Button asChild variant="outline" className="h-10 px-5 text-[11px] font-bold uppercase tracking-[0.14em]">
                  <Link to="/shop">Browse all</Link>
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
      <StorefrontExtras sections={sections} />
    </div>
  );
};

export default Shop;
