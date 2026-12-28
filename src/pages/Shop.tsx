import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { culturePillars } from "@/data/products";
import { SB_PRODUCT_TYPES, getProductTypeCode } from "@/data/sbArchitecture";
import { useProducts } from "@/hooks/useProducts";
import { useSbSubcategories } from "@/hooks/useSbSubcategories";
import { useSbStorefrontSections } from "@/hooks/useSbStorefront";
import { ProductCard } from "@/components/ProductCard";
import { SEO, defaultSEO } from "@/components/SEO";
import { StorefrontExtras } from "@/components/sb/StorefrontSection";
import { Search, X, SlidersHorizontal, ArrowUpDown, ChevronRight, RotateCcw } from "lucide-react";
import { trackSbEvent } from "@/lib/analytics";
import { Input } from "@/components/ui/input";

const PRODUCTS_PER_PAGE = 12;

const CATEGORY_LABELS: Record<string, string> = {
  "t-shirts": "Tees",
  vests: "Vests",
  "short-sleeve-shirts": "Shirts",
  shorts: "Shorts",
};

const styleSlug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, loading: productsLoading } = useProducts();
  const { subcategories, loading: subcategoriesLoading } = useSbSubcategories();
  const { sections } = useSbStorefrontSections("shop");
  const loading = productsLoading || subcategoriesLoading;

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

  const selectedType = SB_PRODUCT_TYPES.find((type) => type.slug === selectedCategory);
  const categoryName =
    selectedCategory === "all"
      ? null
      : CATEGORY_LABELS[selectedCategory] ||
        selectedType?.label ||
        selectedCategory.replace(/-/g, " ");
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

  const selectCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (!slug || slug === "all") next.delete("category");
    else next.set("category", slug);
    next.delete("style");
    setSelectedCategory(slug || "all");
    setSelectedStyle("");
    setSearchParams(next, { replace: true });
  };

  const filtered = products.filter((p) => {
    const matchesCategory =
      selectedCategory === "all" ||
      (selectedType
        ? getProductTypeCode(p) === selectedType.code
        : p.category?.toLowerCase() === selectedCategory.toLowerCase());
    const matchesStyle = !selectedStyle || styleSlug(p.subcategory || "") === selectedStyle;
    const matchesCulture = !selectedCulture || p.culture_pillar === selectedCulture;
    const haystack = `${p.name} ${p.benefit} ${p.brand || ""} ${p.subcategory || ""}`.toLowerCase();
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
      clear: () => selectCategory("all"),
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

  const categoryTabs = [
    { slug: "all", label: "All" },
    ...SB_PRODUCT_TYPES.map((type) => ({
      slug: type.slug,
      label: CATEGORY_LABELS[type.slug] || type.label,
    })),
  ];

  if (loading) {
    return (
      <div className="sb-theme bg-[#fbfbfc] text-[#141414]">
        <SEO {...defaultSEO.shop} />
        <div className="border-b border-black/10 bg-white">
          <div className="container py-8 sm:py-12">
            <div className="h-3 w-28 animate-pulse bg-gray-100" />
            <div className="mt-4 h-10 w-56 max-w-full animate-pulse bg-gray-100 sm:h-14 sm:w-72" />
            <div className="mt-4 h-4 w-full max-w-md animate-pulse bg-gray-100" />
          </div>
        </div>
        <div className="container py-8">
          <div className="h-10 w-full animate-pulse bg-gray-100" />
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="border border-black/[0.05] bg-white">
                <div className="aspect-[4/5] animate-pulse bg-gray-100" />
                <div className="space-y-2.5 p-4">
                  <div className="h-2.5 w-16 animate-pulse bg-gray-100" />
                  <div className="h-4 w-3/4 animate-pulse bg-gray-100" />
                  <div className="h-4 w-20 animate-pulse bg-gray-100" />
                  <div className="h-10 w-full animate-pulse bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sb-theme bg-[#fbfbfc] text-[#141414]">
      <SEO {...defaultSEO.shop} />

      {/* EDITORIAL HEADER + CATEGORY TABS */}
      <section className="border-b border-black/10 bg-white">
        <div className="container pb-6 pt-8 sm:pb-8 sm:pt-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="sb-ui-label text-gray-500">
                {categoryName ? "SB collection" : "Streetwear Blantyre"}
              </p>
              <h1 className="mt-3 sb-editorial-title text-[#0a0a0a]">
                {categoryName || "Shop all"}
              </h1>
              <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-gray-600 sm:text-[15px]">
                {selectedCategory === "all"
                  ? "Tees, vests, shirts, and shorts made for everyday style in Malawi."
                  : selectedType?.description || "Clean streetwear fits for everyday Malawi."}
              </p>
            </div>
            <p className="sb-ui-label text-[#0a0a0a]">
              {sorted.length} {sorted.length === 1 ? "piece" : "pieces"}
            </p>
          </div>
        </div>

        <div className="border-t border-black/[0.08]">
          <div className="container">
            <div
              className="scrollbar-hide flex overflow-x-auto"
              role="tablist"
              aria-label="Product categories"
            >
              {categoryTabs.map((tab) => {
                const active = selectedCategory === tab.slug;
                return (
                  <button
                    key={tab.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectCategory(tab.slug)}
                    className={`shrink-0 border-b-2 px-4 pb-3.5 pt-4 text-[12px] font-bold uppercase tracking-[0.12em] transition-colors first:pl-0 sm:px-5 sm:first:pl-0 ${
                      active
                        ? "border-[#0a0a0a] text-[#0a0a0a]"
                        : "border-transparent text-gray-500 hover:text-[#0a0a0a]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="container pt-6 sm:pt-8">
        {/* SEARCH + TOOLBAR */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <Input
              placeholder="Search pieces, styles..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                updateParam("q", e.target.value);
              }}
              className="h-11 rounded-none border-black/15 bg-white pl-11 pr-9 text-[13px] text-[#0a0a0a] placeholder:text-gray-400 focus-visible:ring-[#0a0a0a]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  updateParam("q", "");
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-[#0a0a0a]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 sm:flex-nowrap sm:justify-end">
            <button
              type="button"
              onClick={() => {
                const next = !showFilters;
                setShowFilters(next);
                if (next) trackSbEvent("filter_shop", { action: "open", category: selectedCategory });
              }}
              aria-expanded={showFilters}
              aria-controls="shop-filters"
              className={`inline-flex h-11 items-center gap-2 border px-4 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors ${
                showFilters
                  ? "border-[#0a0a0a] bg-[#0a0a0a] text-white hover:bg-[#262626]"
                  : "border-black/15 bg-white text-[#0a0a0a] hover:border-[#0a0a0a]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {activeFilterCount > 0 && (
                <span
                  className={`flex h-5 min-w-5 items-center justify-center px-1 text-[10px] font-bold ${
                    showFilters ? "bg-white text-[#0a0a0a]" : "bg-[#0a0a0a] text-white"
                  }`}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="relative min-w-0 flex-1 sm:w-48 sm:flex-none">
              <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500" />
              <select
                value={sortBy}
                onChange={(e) => {
                  const v = e.target.value as typeof sortBy;
                  setSortBy(v);
                  updateParam("sort", v === "newest" ? "" : v);
                }}
                aria-label="Sort products"
                className="h-11 w-full appearance-none rounded-none border border-black/15 bg-white pl-10 pr-8 text-[12px] font-medium text-[#0a0a0a] focus:border-[#0a0a0a] focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="best">Best sellers</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="name">Name</option>
              </select>
              <ChevronRight className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-90 text-gray-500" />
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-11 items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-600 hover:text-[#0a0a0a]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear all
              </button>
            )}
          </div>
        </div>

        {/* ACTIVE FILTERS */}
        {activeFilters.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">
              Active
            </span>
            {activeFilters.map((filter) => (
              <button
                key={filter.label}
                type="button"
                onClick={filter.clear}
                className="inline-flex items-center gap-1.5 border border-black/15 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0a0a0a] transition-colors hover:border-[#0a0a0a]"
              >
                {filter.label}
                <X className="h-3 w-3" />
              </button>
            ))}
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
            <div
              id="shop-filters"
              role="region"
              aria-label="Product filters"
              className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl border border-black/10 bg-white p-5 shadow-2xl sm:p-6 lg:static lg:z-20 lg:mt-6 lg:mb-2 lg:max-h-none lg:overflow-visible lg:rounded-none lg:bg-[#f6f6f4] lg:shadow-none"
            >
              <div className="mb-5 flex items-center justify-between lg:hidden">
                <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#0a0a0a]">Filters</h2>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="p-1.5 text-gray-600 hover:text-[#0a0a0a]"
                  aria-label="Close filters"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {visibleSubcategories.length > 0 && (
                  <div className="md:col-span-2 lg:col-span-3">
                    <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a]">Style</h3>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStyle("");
                          updateParam("style", "");
                        }}
                        className={`border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                          !selectedStyle ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-black/10 bg-white text-[#141414] hover:border-[#0a0a0a]"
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
                          className={`border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                            selectedStyle === sub.slug ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-black/10 bg-white text-[#141414] hover:border-[#0a0a0a]"
                          }`}
                        >
                          {sub.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a]">Size</h3>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedSize("all")}
                      className={`border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                        selectedSize === "all" ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-black/10 bg-white text-[#141414] hover:border-[#0a0a0a]"
                      }`}
                    >
                      All sizes
                    </button>
                    {allSizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                          selectedSize === size ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-black/10 bg-white text-[#141414] hover:border-[#0a0a0a]"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a]">Price (MWK)</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "Any price", min: priceFloor, max: priceCeiling },
                      { label: "Under 20K", min: 0, max: 20000 },
                      { label: "20K to 40K", min: 20000, max: 40000 },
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
                          className={`border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                            active ? "border-[#0a0a0a] bg-[#0a0a0a] text-white" : "border-black/10 bg-white text-[#141414] hover:border-[#0a0a0a]"
                          }`}
                        >
                          {range.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4">
                  <label className="flex w-fit cursor-pointer items-center gap-2.5 border border-black/10 bg-white px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="h-4 w-4 accent-[#0a0a0a]"
                    />
                    <span className="text-[12px] font-semibold text-[#141414]">In stock only</span>
                  </label>

                  {allBrands.length > 1 && (
                    <div>
                      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a]">Line</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {allBrands.map((brand) => (
                          <button
                            key={brand}
                            type="button"
                            onClick={() => toggleBrand(brand)}
                            className={`border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                              selectedBrands.includes(brand)
                                ? "border-[#0a0a0a] bg-[#0a0a0a] text-white"
                                : "border-black/10 bg-white text-[#141414] hover:border-[#0a0a0a]"
                            }`}
                          >
                            {brand}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-6 flex gap-3 lg:hidden">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-11 flex-1 border border-black/20 bg-white text-[11px] font-bold uppercase tracking-[0.12em] text-[#0a0a0a]"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="h-11 flex-1 bg-[#0a0a0a] text-[11px] font-bold uppercase tracking-[0.12em] text-white hover:bg-[#262626]"
                >
                  Show {sorted.length} {sorted.length === 1 ? "piece" : "pieces"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* PRODUCT GRID (matches Home product rails) */}
      <section className="mt-6 bg-[#efefef] py-8 sm:mt-8 sm:py-12">
        <div className="container">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600">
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
                      : "A to Z"}
            </span>
          </div>

          {sorted.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {visibleProducts.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>

              {hasMore && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((v) => v + PRODUCTS_PER_PAGE)}
                    className="inline-flex h-11 items-center gap-2 border border-[#0a0a0a] bg-white px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a] transition-colors hover:bg-[#0a0a0a] hover:text-white"
                  >
                    Load more ({sorted.length - visibleCount} left)
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="border border-black/10 bg-white px-6 py-14 text-center">
              <Search className="mx-auto mb-4 h-7 w-7 text-[#0a0a0a]" />
              <h2 className="sb-section-title text-[#0a0a0a]">No pieces match those filters</h2>
              <p className="mx-auto mt-3 max-w-sm text-[13px] text-gray-600">
                Try a different size, price, or category. You can also clear filters and browse everything.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-11 bg-[#0a0a0a] px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626]"
                >
                  Clear filters
                </button>
                <Link
                  to="/shop"
                  onClick={clearFilters}
                  className="inline-flex h-11 items-center border border-black/20 bg-white px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a] transition-colors hover:border-[#0a0a0a]"
                >
                  Browse all
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <StorefrontExtras sections={sections} />
    </div>
  );
};

export default Shop;
