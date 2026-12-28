import { useState, useEffect, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { formatMWK } from "@/data/products";
import { SEO } from "@/components/SEO";
import { useCart } from "@/contexts/CartContext";
import { useProducts } from "@/hooks/useProducts";
import { useCompare } from "@/contexts/CompareContext";
import { supabase } from "@/integrations/supabase/client";
import { useWishlist } from "@/hooks/useWishlist";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  ArrowUpRight,
  Minus,
  Plus,
  ShoppingBag,
  Check,
  Truck,
  ShieldCheck,
  Star,
  Heart,
  Share2,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageCircle,
  Facebook,
  Link2,
  Zap,
  GitCompare,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { fetchSbVariants, useSbMerchandising, type SbVariant } from "@/hooks/useSbMerchandising";
import {
  SB_PRODUCT_TYPES,
  getCompleteLookProducts,
  getProductTypeCode,
  getProductTypeLabel,
  getRelatedProducts,
  getTypeOptions,
  getVariantColorOptions,
} from "@/data/sbArchitecture";
import { buildWhatsAppLink, productMessage } from "@/lib/whatsapp";
import { trackSbEvent } from "@/lib/analytics";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

const COLOR_SWATCHES: Record<string, string> = {
  black: "#111111",
  white: "#ffffff",
  blue: "#2563eb",
  navy: "#0a0a0a",
  grey: "#6b7280",
  gray: "#6b7280",
  green: "#16a34a",
  red: "#dc2626",
};

const colorToCss = (color: string) => COLOR_SWATCHES[color.toLowerCase()] || color;

const SHORT_TYPE_LABELS: Record<string, string> = {
  TEE: "T Shirts",
  VEST: "Vests",
  SHORT_SLEEVE_SHIRT: "Shirts",
  SHORTS: "Shorts",
};

const TAB_LABELS: Record<string, string> = {
  TEE: "Tees",
  VEST: "Vests",
  SHORT_SLEEVE_SHIRT: "Shirts",
  SHORTS: "Shorts",
};

const Stars = ({ value, size = "h-3.5 w-3.5" }: { value: number; size?: string }) => (
  <div className="flex items-center gap-0.5" aria-hidden="true">
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        className={`${size} ${
          star <= Math.round(value)
            ? "fill-[#0a0a0a] text-[#0a0a0a]"
            : "fill-gray-200 text-gray-200"
        }`}
      />
    ))}
  </div>
);

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { products, loading, getProduct } = useProducts();
  const product = getProduct(id || "");
  const { add } = useCart();
  const { isInCompare, addToCompare, removeFromCompare } = useCompare();
  const [qty, setQty] = useState(1);
  const [selectedType, setSelectedType] = useState("");
  const [variants, setVariants] = useState<SbVariant[]>([]);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const { isWishlisted, toggle: toggleWishlist } = useWishlist(product?.id);
  const [showShareModal, setShowShareModal] = useState(false);
  const [reviews, setReviews] = useState<
    { rating: number; review_text: string; customer_name: string; created_at: string }[]
  >([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const { completeLookRules, relations } = useSbMerchandising();
  const [userRating, setUserRating] = useState(0);
  const [userRatingHover, setUserRatingHover] = useState(0);
  const [userName, setUserName] = useState("");
  const [userReview, setUserReview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Deduplicated gallery so main photo and thumbnails always share the same index.
  const galleryImages = product
    ? Array.from(
        new Set(
          [product.image, ...(product.gallery_images || [])].filter(
            (src): src is string => Boolean(src),
          ),
        ),
      )
    : [];
  const selectedImageSrc = galleryImages[selectedImage] || galleryImages[0] || product?.image || "";

  const fetchReviews = useCallback(async () => {
    if (!id) return;
    setReviewsLoading(true);
    try {
      const { data, error } = await supabase
        .from("product_reviews")
        .select("rating, review_text, customer_name, created_at")
        .eq("product_id", id)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) {
        console.error("Fetch reviews error:", error);
      }
      setReviews(data || []);
    } catch {
      // No reviews available
    } finally {
      setReviewsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setSelectedImage(0);
    setQty(1);
    setUserRating(0);
    setUserRatingHover(0);
    setUserReview("");
    setSubmitting(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  useEffect(() => {
    if (!product?.id) {
      setVariants([]);
      setSelectedSize("");
      setSelectedColor("");
      return;
    }
    let cancelled = false;
    fetchSbVariants(product.id)
      .then((rows) => {
        if (cancelled) return;
        const initial = rows.find((variant) => variant.stockQty > variant.reservedQty) || rows[0];
        setVariants(rows);
        setSelectedSize(initial?.sizeLabel || "");
        setSelectedColor(initial?.color || "");
        setSelectedType(product.types[0]?.id || "");
      })
      .catch(() => {
        if (cancelled) return;
        setVariants([]);
        setSelectedSize("");
        setSelectedColor("");
      });
    return () => {
      cancelled = true;
    };
  }, [product?.id]);

  useEffect(() => {
    if (variants.length === 0 && product?.types?.length > 0) {
      setSelectedType(product.types[0].id);
    }
  }, [product, variants.length]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    if (!product?.id) return;
    trackSbEvent("view_product", {
      product_id: product.id,
      name: product.name,
      value: product.price,
    });
  }, [product?.id]);

  // Recently viewed (local only, real browsing behavior)
  useEffect(() => {
    if (!product?.id) return;
    try {
      const key = "sb_recently_viewed";
      const ids = (JSON.parse(localStorage.getItem(key) || "[]") as string[]).filter(Boolean);
      const next = [product.id, ...ids.filter((item) => item !== product.id)].slice(0, 8);
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, [product?.id]);

  if (loading) {
    return (
      <div className="sb-theme bg-[#fbfbfc]">
        <div className="container py-8 sm:py-12">
          <div className="h-3 w-32 animate-pulse bg-gray-100" />
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="aspect-[4/5] w-full animate-pulse bg-[#efefef]" />
              <div className="mt-3 flex gap-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-20 w-16 animate-pulse bg-[#efefef]" />
                ))}
              </div>
            </div>
            <div className="space-y-4 lg:col-span-5">
              <div className="h-3 w-24 animate-pulse bg-gray-100" />
              <div className="h-10 w-4/5 animate-pulse bg-gray-100" />
              <div className="h-8 w-32 animate-pulse bg-gray-100" />
              <div className="h-4 w-full animate-pulse bg-gray-100" />
              <div className="h-12 w-full animate-pulse bg-gray-100" />
              <div className="h-12 w-full animate-pulse bg-gray-100" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="sb-theme flex min-h-[60vh] items-center justify-center bg-[#fbfbfc] px-4">
        <div className="space-y-4 text-center">
          <p className="sb-ui-label text-gray-500">Streetwear Blantyre</p>
          <h1 className="sb-section-title text-[#0a0a0a]">Piece not found</h1>
          <p className="text-sm text-gray-600">This piece may no longer be available.</p>
          <Link
            to="/shop"
            className="inline-flex h-11 items-center bg-[#0a0a0a] px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626]"
          >
            Back to shop
          </Link>
        </div>
      </div>
    );
  }

  const avgRating =
    reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
  const reviewCount = reviews.length;

  const selectedVariant =
    variants.find(
      (variant) => variant.sizeLabel === selectedSize && variant.color === selectedColor,
    ) || variants.find((variant) => variant.sizeLabel === selectedSize);

  const legacyDiscountPct =
    product.is_on_sale && (product.discount_percent ?? 0) > 0 ? product.discount_percent : 0;
  const basePrice = selectedVariant?.price ?? product.price;
  const displayPrice = selectedVariant
    ? basePrice
    : Math.round(basePrice * (1 - legacyDiscountPct / 100));
  const rawCompareAt =
    selectedVariant?.compareAtPrice ??
    (product.compare_at_price && product.compare_at_price > 0
      ? product.compare_at_price
      : legacyDiscountPct > 0
        ? product.price
        : null);
  const compareAtPrice = rawCompareAt && rawCompareAt > displayPrice ? rawCompareAt : null;
  const isOnSale = Boolean(compareAtPrice);
  const savingsPct = compareAtPrice
    ? Math.max(1, Math.round(((compareAtPrice - displayPrice) / compareAtPrice) * 100))
    : 0;

  const stock = selectedVariant
    ? Math.max(0, selectedVariant.stockQty - selectedVariant.reservedQty)
    : product.stock ?? 0;
  const inStock = stock > 0;
  const sizeOptions = getTypeOptions(variants, product.types);
  const colorOptions = getVariantColorOptions(variants, selectedSize);

  const productTypeCode = getProductTypeCode(product);
  const typeCodeInfo = SB_PRODUCT_TYPES.find((type) => type.code === productTypeCode);
  const typeLabel = SHORT_TYPE_LABELS[productTypeCode] || getProductTypeLabel(product) || "Streetwear";
  const typeSlug = typeCodeInfo?.slug || product.category || "all";
  const shortTabLabel = TAB_LABELS[productTypeCode] || "Shop";

  const lineLabel =
    product.brand === "sb-original"
      ? "SB Original"
      : product.brand === "sb-street"
        ? "SB Street"
        : null;

  const submitReview = async () => {
    if (!id) {
      toast({ title: "Error", description: "Product not found", variant: "destructive" });
      return;
    }
    if (!userName.trim()) {
      toast({ title: "Error", description: "Please enter your name", variant: "destructive" });
      return;
    }
    if (!userRating) {
      toast({ title: "Error", description: "Please select a rating", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("product_reviews").insert({
        product_id: id,
        rating: userRating,
        customer_name: userName.trim(),
        review_text: userReview.trim() || null,
        is_active: true,
      });

      if (error) {
        console.error("Review insert error:", error.code, error.message, error.details);
        toast({
          title: "Error",
          description: error.message || "Could not submit review",
          variant: "destructive",
        });
        return;
      }

      toast({ title: "Review submitted", description: "Thank you for sharing your experience." });
      setUserRating(0);
      setUserName("");
      setUserReview("");
      fetchReviews();
    } catch (err: any) {
      console.error("Review submit error:", err?.message || err);
      toast({
        title: "Error",
        description: err?.message || "Could not submit review",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const completeLook = getCompleteLookProducts(product, products, completeLookRules, relations, 4);
  const related = getRelatedProducts(product, products, relations, 4);
  const recentlyViewed = (() => {
    try {
      const ids = (JSON.parse(localStorage.getItem("sb_recently_viewed") || "[]") as string[]).filter(Boolean);
      return ids
        .filter((item) => item !== product.id)
        .map((item) => products.find((p) => p.id === item))
        .filter(Boolean)
        .slice(0, 4) as typeof products;
    } catch {
      return [] as typeof products;
    }
  })();

  const selectedTypeName =
    selectedVariant?.sizeLabel ||
    (variants.length === 0
      ? product.types.find((t) => t.id === selectedType)?.name || product.types[0]?.name || ""
      : selectedSize);

  const handleAdd = () => {
    const fullName = selectedTypeName ? `${product.name} (${selectedTypeName})` : product.name;
    add(
      {
        productKey: `${product.id}-${selectedVariant?.id || selectedType}`,
        productId: product.id,
        variantId: selectedVariant?.id,
        sizeLabel: selectedVariant?.sizeLabel || selectedTypeName || undefined,
        color: selectedVariant?.color || selectedColor || undefined,
        name: fullName,
        price: displayPrice,
        image: product.image,
      },
      qty,
    );
    trackSbEvent("add_to_bag", {
      product_id: product.id,
      name: fullName,
      value: displayPrice,
      quantity: qty,
      source: "product_detail",
    });
    toast({ title: "Added to bag", description: `${qty} x ${fullName}` });
  };

  const handleBuyNow = () => {
    handleAdd();
    navigate("/checkout");
  };

  const handleWishlist = () => {
    const saved = toggleWishlist(product.id);
    toast({
      title: saved ? "Saved to wishlist" : "Removed from wishlist",
      description: product.name,
    });
  };

  const handleShare = (platform: string) => {
    const shareUrl = `${window.location.origin}/product/${product.id}`;
    const shareText = `${product.name} at SB. ${formatMWK(displayPrice)}.`;

    let url = "";
    if (platform === "whatsapp") {
      url = `https://wa.me/?text=${encodeURIComponent(shareText + " " + shareUrl)}`;
    } else if (platform === "facebook") {
      url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    } else if (platform === "twitter") {
      url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    } else if (platform === "copy") {
      navigator.clipboard.writeText(shareUrl);
      toast({ title: "Link copied", description: "Share link copied to clipboard" });
      setShowShareModal(false);
      return;
    }

    if (url) window.open(url, "_blank", "width=600,height=400");
    setShowShareModal(false);
  };

  const specs = [
    { label: "Brand", value: "Streetwear Blantyre" },
    ...(lineLabel ? [{ label: "Line", value: lineLabel }] : []),
    { label: "Category", value: typeLabel },
    ...(product.subcategory ? [{ label: "Style", value: product.subcategory }] : []),
    { label: "Fit", value: product.fit || "See size guide" },
    { label: "Material", value: product.material || "See product details" },
    { label: "Gender", value: product.gender_classification || "Unisex" },
    { label: "SKU", value: selectedVariant?.sku || product.sku || product.id.toUpperCase() },
    { label: "Quality", value: "Checked before dispatch" },
    ...(product.specs
      ? Object.entries(product.specs).map(([key, value]) => ({ label: key, value }))
      : []),
  ];

  const faqs = [
    {
      q: "Is this genuine?",
      a: "Yes. Streetwear Blantyre by Onlinegy sells real SB products with clear order confirmation and support.",
    },
    {
      q: "What if there is a fault?",
      a: "Contact us within 30 days of delivery. If the item has a manufacturing fault, we will help with repair, replacement, or refund according to our policy.",
    },
    {
      q: "How long does delivery take?",
      a: "Blantyre: 1 to 3 days (same day option may be available at checkout). Other Malawi areas: 3 to 5 working days. Orders over MWK 50,000 qualify for free delivery (express surcharge may apply).",
    },
    {
      q: "Can I change the size?",
      a: "Yes, if the size is still in stock. The item must be unworn with tags attached. Message us on WhatsApp to arrange it.",
    },
  ];

  const whatsappInquiryHref = buildWhatsAppLink(
    productMessage(product.name, displayPrice, `${window.location.origin}/product/${product.id}`),
  );

  return (
    <div className="sb-theme bg-[#fbfbfc] pb-24 text-[#141414] md:pb-0">
      <SEO
        title={`${product.name} | SB`}
        description={
          product.culture_story ||
          product.benefit ||
          "Quality streetwear clothing from SB. Shop tees, vests, shirts, and shorts made for everyday comfort and style."
        }
        type="product"
        path={"/product/" + product.id}
        image={product.image}
      />

      {/* BREADCRUMB */}
      <div className="border-b border-black/[0.06] bg-white">
        <div className="container flex items-center justify-between gap-4 py-3.5">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-gray-500">
            <Link to="/" className="shrink-0 transition-colors hover:text-[#0a0a0a]">Home</Link>
            <span aria-hidden="true" className="text-gray-300">/</span>
            <Link to="/shop" className="shrink-0 transition-colors hover:text-[#0a0a0a]">Shop</Link>
            <span aria-hidden="true" className="text-gray-300">/</span>
            <Link
              to={`/shop?category=${encodeURIComponent(typeSlug)}`}
              className="shrink-0 transition-colors hover:text-[#0a0a0a]"
            >
              {shortTabLabel}
            </Link>
            <span aria-hidden="true" className="hidden text-gray-300 sm:inline">/</span>
            <span className="hidden truncate text-[#0a0a0a] sm:inline">{product.name}</span>
          </nav>
          <Link
            to={`/shop?category=${encodeURIComponent(typeSlug)}`}
            className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-gray-600 transition-colors hover:text-[#0a0a0a]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
        </div>
      </div>

      {/* MAIN PRODUCT */}
      <div className="container pb-12 pt-6 sm:pt-10 lg:pb-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Image Gallery */}
          <div className="lg:col-span-7">
            <div className="relative aspect-[4/5] w-full overflow-hidden border border-black/[0.06] bg-[#f3f3f1]">
              {selectedImageSrc ? (
                <img
                  key={selectedImageSrc}
                  src={selectedImageSrc}
                  alt={product.name}
                  className="h-full w-full object-contain object-center"
                  loading="eager"
                  {...({ fetchpriority: "high" } as Record<string, string>)}
                  decoding="async"
                  sizes="(min-width: 1024px) 58vw, 100vw"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#f3f3f1] px-4 text-center">
                  <span className="sb-editorial-title tracking-[0.2em] text-[#0a0a0a]/20">SB</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">
                    {typeLabel}
                  </span>
                </div>
              )}

              {isOnSale && (
                <span className="absolute left-3 top-3 bg-[#0a0a0a] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white sm:left-4 sm:top-4">
                  Save {savingsPct}%
                </span>
              )}

              <div className="absolute right-3 top-3 flex gap-2 sm:right-4 sm:top-4">
                <button
                  type="button"
                  onClick={handleWishlist}
                  aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
                  aria-pressed={isWishlisted}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.06] bg-white/95 shadow-sm backdrop-blur transition hover:bg-white"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      isWishlisted ? "fill-[#0a0a0a] text-[#0a0a0a]" : "text-[#141414]"
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  aria-label="Share this piece"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.06] bg-white/95 shadow-sm backdrop-blur transition hover:bg-white"
                >
                  <Share2 className="h-4 w-4 text-[#141414]" />
                </button>
              </div>
            </div>

            <AnimatePresence>
              {showShareModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
                  onClick={() => setShowShareModal(false)}
                >
                  <motion.div
                    initial={{ y: 100 }}
                    animate={{ y: 0 }}
                    exit={{ y: 100 }}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Share this piece"
                    className="w-full max-w-md rounded-t-2xl border border-black/10 bg-white p-6 sm:rounded-none"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="sb-ui-label text-gray-500">Streetwear Blantyre</p>
                    <h3 className="mb-5 mt-1.5 text-lg font-extrabold uppercase tracking-[-0.01em] text-[#0a0a0a]">
                      Share this piece
                    </h3>
                    <div className="grid grid-cols-4 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleShare("whatsapp")}
                        className="flex flex-col items-center gap-2 border border-black/10 bg-[#f6f6f4] p-3 transition-colors hover:border-[#0a0a0a]"
                      >
                        <MessageCircle className="h-6 w-6 text-[#0a0a0a]" />
                        <span className="text-[11px] font-semibold text-[#141414]">WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare("facebook")}
                        className="flex flex-col items-center gap-2 border border-black/10 bg-[#f6f6f4] p-3 transition-colors hover:border-[#0a0a0a]"
                      >
                        <Facebook className="h-6 w-6 text-[#0a0a0a]" />
                        <span className="text-[11px] font-semibold text-[#141414]">Facebook</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare("twitter")}
                        className="flex flex-col items-center gap-2 border border-black/10 bg-[#f6f6f4] p-3 transition-colors hover:border-[#0a0a0a]"
                      >
                        <svg className="h-6 w-6 text-[#0a0a0a]" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                        <span className="text-[11px] font-semibold text-[#141414]">X</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare("copy")}
                        className="flex flex-col items-center gap-2 border border-black/10 bg-[#f6f6f4] p-3 transition-colors hover:border-[#0a0a0a]"
                      >
                        <Link2 className="h-6 w-6 text-[#0a0a0a]" />
                        <span className="text-[11px] font-semibold text-[#141414]">Copy</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowShareModal(false)}
                      className="mt-4 h-11 w-full border border-black/15 text-[12px] font-bold uppercase tracking-[0.12em] text-[#141414] transition-colors hover:border-[#0a0a0a]"
                    >
                      Close
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {galleryImages.length > 1 && (
              <div className="scrollbar-hide mt-3 flex gap-2.5 overflow-x-auto pb-1">
                {galleryImages.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setSelectedImage(i)}
                    aria-label={`View photo ${i + 1}`}
                    aria-pressed={selectedImage === i}
                    className={`relative h-20 w-16 shrink-0 overflow-hidden border bg-[#f3f3f1] transition-all sm:h-24 sm:w-20 ${
                      selectedImage === i
                        ? "border-[#0a0a0a] ring-1 ring-[#0a0a0a]"
                        : "border-black/10 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img}
                      alt=""
                      className="h-full w-full object-contain object-center"
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="lg:col-span-5">
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gray-500">
                  <span>{typeLabel}</span>
                  {lineLabel && (
                    <>
                      <span aria-hidden="true" className="text-gray-300">/</span>
                      <span className="text-[#0a0a0a]">{lineLabel}</span>
                    </>
                  )}
                </div>
                <h1 className="mt-2.5 font-display text-[28px] font-extrabold uppercase leading-[1.04] tracking-[-0.025em] text-[#0a0a0a] sm:text-[36px]">
                  {product.name}
                </h1>

                <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2">
                  {reviewCount > 0 ? (
                    <a href="#reviews" className="flex items-center gap-2 text-xs font-medium text-gray-600 hover:text-[#0a0a0a]">
                      <Stars value={avgRating} />
                      <span>
                        {avgRating.toFixed(1)} ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
                      </span>
                    </a>
                  ) : (
                    <a href="#reviews" className="text-xs font-medium text-gray-500 underline-offset-4 hover:text-[#0a0a0a] hover:underline">
                      Be the first to review
                    </a>
                  )}
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#141414]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${inStock ? "bg-[#0a0a0a]" : "bg-gray-300"}`}
                      aria-hidden="true"
                    />
                    {inStock ? (stock <= 5 ? `Only ${stock} left` : "In stock") : "Sold out"}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-baseline gap-3">
                  <p className="font-display text-[28px] font-extrabold tracking-[-0.02em] text-[#0a0a0a] sm:text-[32px]">
                    {formatMWK(displayPrice)}
                  </p>
                  {isOnSale && compareAtPrice && (
                    <>
                      <p className="text-base font-medium text-gray-400 line-through">
                        {formatMWK(compareAtPrice)}
                      </p>
                      <span className="bg-[#0a0a0a] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                        Save {savingsPct}%
                      </span>
                    </>
                  )}
                </div>

                {product.benefit && (
                  <p className="mt-4 text-[14px] leading-relaxed text-gray-600 sm:text-[15px]">
                    {product.benefit}
                  </p>
                )}
              </div>

              {/* Variant selectors */}
              {(sizeOptions.length > 0 || (variants.length > 0 && colorOptions.length > 0)) && (
                <div className="space-y-5 border-t border-black/10 pt-6">
                  {sizeOptions.length > 0 && (
                    <div>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a]">
                          {variants.length > 0 ? "Size" : "Option"}
                          {selectedSize || selectedTypeName ? (
                            <span className="ml-2 font-medium normal-case tracking-normal text-gray-600">
                              {variants.length > 0 ? selectedSize : selectedTypeName}
                            </span>
                          ) : null}
                        </p>
                        <Link
                          to="/faq#size-guide"
                          className="text-xs font-semibold text-[#0a0a0a] underline-offset-4 hover:underline"
                        >
                          Size guide
                        </Link>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {sizeOptions.map((option, optionIndex) => {
                          const isSelected =
                            variants.length > 0
                              ? option.name === selectedSize
                              : option.id === selectedType;
                          const available =
                            variants.length === 0 ||
                            variants.some(
                              (variant) =>
                                variant.sizeLabel === option.name &&
                                variant.isActive &&
                                variant.stockQty > variant.reservedQty,
                            );
                          return (
                            <button
                              key={`${option.id}-${optionIndex}`}
                              type="button"
                              disabled={!available}
                              onClick={() => {
                                if (variants.length > 0) {
                                  setSelectedSize(option.name);
                                  const colors = getVariantColorOptions(variants, option.name);
                                  setSelectedColor(
                                    colors.includes(selectedColor) ? selectedColor : colors[0] || "",
                                  );
                                } else {
                                  setSelectedType(option.id);
                                }
                              }}
                              className={`h-11 min-w-[52px] border px-4 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35 disabled:line-through ${
                                isSelected
                                  ? "border-[#0a0a0a] bg-[#0a0a0a] text-white"
                                  : "border-black/15 bg-white text-[#0a0a0a] hover:border-[#0a0a0a]"
                              }`}
                              aria-pressed={isSelected}
                            >
                              {option.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {variants.length > 0 && colorOptions.length > 0 && (
                    <div>
                      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a]">
                        Colour <span className="ml-2 font-medium normal-case tracking-normal text-gray-600">{selectedColor}</span>
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {colorOptions.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setSelectedColor(color)}
                            title={color}
                            aria-label={color}
                            aria-pressed={color === selectedColor}
                            className={`h-9 w-9 rounded-full border transition-all ${
                              color === selectedColor
                                ? "border-[#0a0a0a] ring-2 ring-[#0a0a0a] ring-offset-2"
                                : "border-black/15 hover:border-black/40"
                            }`}
                            style={{ backgroundColor: colorToCss(color) }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedVariant?.sku && (
                    <p className="text-[11px] text-gray-500">SKU {selectedVariant.sku}</p>
                  )}
                </div>
              )}

              {/* Quantity + CTAs */}
              <div className="space-y-2.5 border-t border-black/10 pt-6">
                <div className="flex items-stretch gap-2.5">
                  <div className="flex h-12 shrink-0 items-center border border-black/15 bg-white">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="flex h-full w-10 items-center justify-center text-[#141414] transition-colors hover:bg-gray-100 disabled:opacity-40"
                      aria-label="Decrease quantity"
                      disabled={qty <= 1}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-[#0a0a0a]" aria-live="polite">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQty((q) => Math.max(1, Math.min(q + 1, Math.max(stock, 1))))
                      }
                      className="flex h-full w-10 items-center justify-center text-[#141414] transition-colors hover:bg-gray-100 disabled:opacity-40"
                      aria-label="Increase quantity"
                      disabled={!inStock || qty >= stock}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleAdd}
                    disabled={!inStock}
                    className="flex h-12 flex-1 items-center justify-center gap-2 bg-[#0a0a0a] px-4 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {inStock ? "Add to bag" : "Sold out"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!inStock}
                  className="flex h-12 w-full items-center justify-center gap-2 border border-[#0a0a0a] bg-white px-4 text-[12px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a] transition-colors hover:bg-[#0a0a0a] hover:text-white disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-400 disabled:hover:bg-white"
                >
                  Buy now <ArrowRight className="h-4 w-4" />
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (isInCompare(product.id)) {
                          removeFromCompare(product.id);
                        } else {
                          addToCompare(product);
                        }
                      }}
                      aria-pressed={isInCompare(product.id)}
                      className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                        isInCompare(product.id) ? "text-[#0a0a0a]" : "text-gray-600 hover:text-[#0a0a0a]"
                      }`}
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                      {isInCompare(product.id) ? "In compare" : "Compare"}
                    </button>
                    <button
                      type="button"
                      onClick={handleWishlist}
                      aria-pressed={isWishlisted}
                      className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                        isWishlisted ? "text-[#0a0a0a]" : "text-gray-600 hover:text-[#0a0a0a]"
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${isWishlisted ? "fill-[#0a0a0a]" : ""}`} />
                      {isWishlisted ? "Saved" : "Save"}
                    </button>
                  </div>
                  <a
                    href={whatsappInquiryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackSbEvent("whatsapp_click", { source: "product_detail", product_id: product.id })
                    }
                    className="inline-flex items-center gap-1.5 font-semibold text-[#0a0a0a] underline-offset-4 hover:underline"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Ask on WhatsApp
                  </a>
                </div>
              </div>

              {(product.reward_points ?? 0) > 0 && (
                <div className="flex items-center gap-2.5 border border-black/10 bg-[#f6f6f4] px-3.5 py-3">
                  <Zap className="h-4 w-4 shrink-0 text-[#0a0a0a]" />
                  <span className="text-xs font-medium text-[#141414]">
                    Earn {product.reward_points} reward points with this purchase
                  </span>
                </div>
              )}

              {/* Delivery, returns & payment assurance */}
              <div className="border border-black/10 bg-white">
                <div className="grid grid-cols-1 divide-y divide-black/[0.08] sm:grid-cols-2 sm:divide-y-0">
                  <div className="flex items-start gap-3 p-4 sm:border-b sm:border-r sm:border-black/[0.08]">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#0a0a0a]" />
                    <div>
                      <p className="text-xs font-bold text-[#0a0a0a]">Delivery across Malawi</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
                        Blantyre 1 to 3 days. Other areas 3 to 5 working days.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 sm:border-b sm:border-black/[0.08]">
                    <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-[#0a0a0a]" />
                    <div>
                      <p className="text-xs font-bold text-[#0a0a0a]">14 day size exchange</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
                        30 day quality cover for manufacturing faults.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 sm:border-r sm:border-black/[0.08]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0a0a0a]" />
                    <div>
                      <p className="text-xs font-bold text-[#0a0a0a]">Secure checkout</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
                        PayChangu mobile money and bank cards.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4">
                    <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0a0a0a]" />
                    <div>
                      <p className="text-xs font-bold text-[#0a0a0a]">WhatsApp support</p>
                      <a
                        href="https://wa.me/265884565963"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackSbEvent("whatsapp_click", {
                            source: "product_trust",
                            product_id: product.id,
                          })
                        }
                        className="mt-1 inline-block text-[11px] font-medium text-gray-600 underline-offset-4 hover:text-[#0a0a0a] hover:underline"
                      >
                        +265 884 565 963
                      </a>
                    </div>
                  </div>
                </div>
                <div className="border-t border-black/[0.08] bg-[#f6f6f4] px-4 py-3 text-[11px] leading-relaxed text-gray-600">
                  Free delivery on orders over MWK 50,000 (express surcharge may apply).{" "}
                  <Link to="/returns" className="font-semibold text-[#0a0a0a] underline-offset-4 hover:underline">
                    Returns policy
                  </Link>
                </div>
              </div>

              {/* Fit, material & quick help */}
              <div className="border-t border-black/10 pt-5 text-[13px]">
                <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">Fit</dt>
                    <dd className="mt-0.5 font-medium text-[#0a0a0a]">{product.fit || "See size guide"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">Material</dt>
                    <dd className="mt-0.5 font-medium text-[#0a0a0a]">{product.material || "See details"}</dd>
                  </div>
                </dl>
                {product.care_instructions && (
                  <p className="mt-3 text-xs text-gray-600">
                    <span className="font-semibold text-[#0a0a0a]">Care:</span> {product.care_instructions}
                  </p>
                )}
                <details className="group mt-4 border-t border-black/10 pt-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold uppercase tracking-[0.12em] text-[#0a0a0a]">
                    <span>Size, returns & help</span>
                    <ChevronDown className="h-4 w-4 text-gray-500 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-gray-600">
                    <p>
                      <span className="font-semibold text-[#0a0a0a]">Available sizes:</span>{" "}
                      {sizeOptions.length > 0
                        ? sizeOptions.map((option) => option.name).join(", ")
                        : "One size"}
                    </p>
                    <p>
                      {product.model_fit_note ||
                        "Need size help? Use the size guide or message us on WhatsApp before ordering."}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 font-semibold text-[#0a0a0a]">
                      <Link to="/faq#size-guide" className="underline-offset-4 hover:underline">Size guide</Link>
                      <Link to="/returns" className="underline-offset-4 hover:underline">Returns</Link>
                      <Link to="/warranty" className="underline-offset-4 hover:underline">Quality cover</Link>
                      <a
                        href={whatsappInquiryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackSbEvent("whatsapp_click", {
                            source: "product_detail",
                            product_id: product.id,
                          })
                        }
                        className="underline-offset-4 hover:underline"
                      >
                        Ask about size
                      </a>
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 p-3 backdrop-blur supports-[padding:env(safe-area-inset-bottom)]:pb-[calc(env(safe-area-inset-bottom)+0.75rem)] md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-[#0a0a0a]">{product.name}</p>
            <p className="text-[11px] text-gray-600">
              {formatMWK(displayPrice)} · {inStock ? (selectedSize ? `Size ${selectedSize}` : "In stock") : "Sold out"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!inStock}
            className="h-11 shrink-0 bg-[#0a0a0a] px-5 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626] disabled:bg-gray-200 disabled:text-gray-500"
          >
            {inStock ? "Add to bag" : "Sold out"}
          </button>
        </div>
      </div>

      {/* Story / context */}
      {(product.culture_pillar || product.culture_story) && (
        <section className="border-t border-black/[0.06] bg-white py-10 sm:py-14">
          <div className="container">
            {product.culture_pillar && (
              <div className="max-w-3xl">
                <p className="sb-ui-label text-gray-500">Urban lifestyle · Style context</p>
                <h2 className="mt-3 sb-section-title text-[#0a0a0a]">Made for everyday expression</h2>
                <p className="mt-4 leading-relaxed text-gray-600">
                  Style is personal. This piece is curated for everyday movement, confidence, and the many ways you show up.
                </p>
              </div>
            )}
            {product.culture_story && (
              <div className={`max-w-3xl ${product.culture_pillar ? "mt-10 border-t border-black/10 pt-8" : ""}`}>
                <p className="sb-ui-label text-gray-500">The story</p>
                <h2 className="mt-3 sb-section-title text-[#0a0a0a]">Behind this piece</h2>
                <p className="mt-4 whitespace-pre-line leading-relaxed text-gray-600">
                  {product.culture_story}
                </p>
                {product.culture_context && (
                  <p className="mt-4 border-l-2 border-[#0a0a0a] pl-4 text-sm italic text-gray-600">
                    {product.culture_context}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Specifications & FAQ */}
      <section className="border-t border-black/[0.06] bg-white py-10 sm:py-14">
        <div className="container grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="sb-ui-label text-gray-500">Details</p>
            <h2 className="mt-3 sb-section-title text-[#0a0a0a]">Specifications</h2>
            <dl className="mt-6 divide-y divide-black/[0.08] border-y border-black/[0.08]">
              {specs.map((spec) => (
                <div key={spec.label} className="flex items-baseline justify-between gap-6 py-3">
                  <dt className="shrink-0 text-[13px] text-gray-500">{spec.label}</dt>
                  <dd className="break-words text-right text-[13px] font-semibold text-[#0a0a0a]">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <p className="sb-ui-label text-gray-500">Good to know</p>
            <h2 className="mt-3 sb-section-title text-[#0a0a0a]">Common questions</h2>
            <div className="mt-6 divide-y divide-black/[0.08] border-y border-black/[0.08]">
              {faqs.map((faq) => (
                <FAQItem key={faq.q} question={faq.q} answer={faq.a} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Reviews (only real active product_reviews) */}
      <section id="reviews" className="scroll-mt-24 border-t border-black/[0.06] bg-[#f6f6f4] py-10 sm:py-14">
        <div className="container">
          <p className="sb-ui-label text-gray-500">Customer feedback</p>
          <h2 className="mt-3 sb-section-title text-[#0a0a0a]">Customer reviews</h2>

          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-5">
              {reviewsLoading ? (
                <div className="flex items-center gap-3 border border-black/10 bg-white p-6 text-sm text-gray-600">
                  <Loader2 className="h-4 w-4 animate-spin text-[#0a0a0a]" /> Loading reviews...
                </div>
              ) : reviews.length === 0 ? (
                <div className="border border-black/10 bg-white p-6">
                  <p className="text-base font-bold text-[#0a0a0a]">No reviews yet</p>
                  <p className="mt-1.5 text-sm text-gray-600">
                    Bought this piece? Be the first to share how it fits and feels.
                  </p>
                </div>
              ) : (
                <div className="border border-black/10 bg-white p-6">
                  <div className="flex items-center gap-5">
                    <div>
                      <p className="font-display text-4xl font-extrabold text-[#0a0a0a]">
                        {avgRating.toFixed(1)}
                      </p>
                      <div className="mt-2">
                        <Stars value={avgRating} />
                      </div>
                      <p className="mt-1.5 text-xs text-gray-500">
                        Based on {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
                      </p>
                    </div>
                    <div className="flex-1 space-y-1.5">
                      {[5, 4, 3, 2, 1].map((stars) => {
                        const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
                        const pct = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
                        return (
                          <div key={stars} className="flex items-center gap-2.5">
                            <span className="flex w-8 items-center gap-0.5 text-xs font-semibold text-gray-600">
                              {stars}
                              <Star className="h-3 w-3 fill-gray-400 text-gray-400" />
                            </span>
                            <div className="h-1.5 flex-1 overflow-hidden bg-gray-200">
                              <div className="h-full bg-[#0a0a0a]" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-9 text-right text-[11px] text-gray-500">{pct}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Write a review */}
              <div className="border border-black/10 bg-white p-6">
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#0a0a0a]">Write a review</h3>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-gray-600">
                      Your rating
                    </label>
                    <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          role="radio"
                          aria-checked={userRating === star}
                          onClick={() => setUserRating(star)}
                          onMouseEnter={() => setUserRatingHover(star)}
                          onMouseLeave={() => setUserRatingHover(0)}
                          className="p-1 transition-transform hover:scale-110"
                          aria-label={`${star} star${star !== 1 ? "s" : ""}`}
                        >
                          <Star
                            className={`h-7 w-7 ${
                              star <= (userRatingHover || userRating)
                                ? "fill-[#0a0a0a] text-[#0a0a0a]"
                                : "fill-gray-200 text-gray-200"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="review-name" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-gray-600">
                      Name
                    </label>
                    <Input
                      id="review-name"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="Your name"
                      className="rounded-none border-black/15 bg-white text-[#0a0a0a] placeholder:text-gray-400 focus-visible:ring-[#0a0a0a]"
                    />
                  </div>
                  <div>
                    <label htmlFor="review-text" className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-gray-600">
                      Review (optional)
                    </label>
                    <Textarea
                      id="review-text"
                      value={userReview}
                      onChange={(e) => setUserReview(e.target.value)}
                      placeholder="How does this piece fit into your style?"
                      className="min-h-[96px] rounded-none border-black/15 bg-white text-[#0a0a0a] placeholder:text-gray-400 focus-visible:ring-[#0a0a0a]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={submitReview}
                    disabled={submitting || !userRating || !userName.trim()}
                    className="inline-flex h-11 items-center justify-center gap-2 bg-[#0a0a0a] px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Submit review
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              {!reviewsLoading && reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((review, idx) => (
                    <article key={idx} className="border border-black/[0.08] bg-white p-5 sm:p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-black/10 bg-[#f3f3f1] text-sm font-extrabold text-[#0a0a0a]">
                            {review.customer_name?.[0]?.toUpperCase() || "S"}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#0a0a0a]">
                              {review.customer_name || "Customer"}
                            </p>
                            <div className="mt-1">
                              <Stars value={review.rating} size="h-3 w-3" />
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-gray-500">
                          {review.created_at
                            ? new Date(review.created_at).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : ""}
                        </span>
                      </div>
                      {review.review_text && (
                        <p className="mt-4 text-sm leading-relaxed text-gray-700">{review.review_text}</p>
                      )}
                    </article>
                  ))}
                </div>
              ) : !reviewsLoading ? (
                <div className="flex h-full min-h-[160px] items-center justify-center border border-dashed border-black/15 bg-white/60 p-8 text-center">
                  <p className="max-w-xs text-sm text-gray-500">
                    Real reviews from verified SB shoppers appear here.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Home-style product rails */}
      <div className="space-y-0">
        {completeLook.length > 0 && (
          <section className="border-t border-black/[0.06] bg-[#efefef] py-10 sm:py-14">
            <div className="container">
              <div className="mb-7 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="sb-ui-label text-gray-500">Style it with</p>
                  <h2 className="mt-3 sb-section-title text-[#0a0a0a]">Complete the look</h2>
                </div>
                <Link
                  to="/looks"
                  className="group inline-flex items-center gap-2 sb-ui-label text-[#0a0a0a]"
                >
                  All looks
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-x-3 lg:grid-cols-4">
                {completeLook.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="border-t border-black/[0.06] bg-[#efefef] py-10 sm:py-14">
            <div className="container">
              <div className="mb-7 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="sb-ui-label text-gray-500">More to wear</p>
                  <h2 className="mt-3 sb-section-title text-[#0a0a0a]">You may also like</h2>
                </div>
                <Link
                  to={`/shop?category=${encodeURIComponent(typeSlug)}`}
                  className="group inline-flex items-center gap-2 sb-ui-label text-[#0a0a0a]"
                >
                  More {shortTabLabel}
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-x-3 lg:grid-cols-4">
                {related.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </div>
          </section>
        )}

        {recentlyViewed.length > 0 && (
          <section className="border-t border-black/[0.06] bg-[#efefef] py-10 sm:py-14">
            <div className="container">
              <div className="mb-7 sm:mb-8">
                <p className="sb-ui-label text-gray-500">Recently viewed</p>
                <h2 className="mt-3 sb-section-title text-[#0a0a0a]">Pick up where you left off</h2>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-x-3 lg:grid-cols-4">
                {recentlyViewed.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

const FAQItem = ({ question, answer }: { question: string; answer: string }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 py-4 text-left"
      >
        <span className="text-sm font-semibold text-[#0a0a0a]">{question}</span>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-gray-500" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
        )}
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="pb-4 pr-6 text-sm leading-relaxed text-gray-600">{answer}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProductDetail;
