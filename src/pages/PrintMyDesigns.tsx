import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bookmark, Copy, Loader2, Pencil, Trash2 } from "lucide-react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { safePrintArtworkUrl } from "@/lib/sbPrintUpload";

interface SavedDesign {
  id: string;
  token: string;
  designSlug?: string;
  designName?: string;
  createdAt: string;
  source: "account" | "device";
  payload: Record<string, any>;
}

const asSavedDesign = (row: any): SavedDesign => ({
  id: row.id,
  token: row.share_token,
  designSlug: row.payload?.designSlug,
  designName: row.payload?.designName,
  createdAt: row.created_at,
  source: "account",
  payload: row.payload || {},
});

const PrintMyDesigns = () => {
  const { user, loading: authLoading } = useAuth();
  const [accountDesigns, setAccountDesigns] = useState<SavedDesign[]>([]);
  const [deviceDesigns, setDeviceDesigns] = useState<SavedDesign[]>([]);
  const [loading, setLoading] = useState(true);

  const readDeviceDesigns = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("sb-print-saved-designs") || "[]");
      setDeviceDesigns(
        (Array.isArray(saved) ? saved : []).map((entry: any, index: number) => ({
          id: `device-${entry.token || index}`,
          token: entry.token,
          designSlug: entry.designSlug || entry.payload?.designSlug,
          designName: entry.designName || entry.payload?.designName,
          createdAt: entry.createdAt || new Date().toISOString(),
          source: "device" as const,
          payload: entry.payload || {},
        })),
      );
    } catch {
      setDeviceDesigns([]);
    }
  };

  useEffect(() => {
    readDeviceDesigns();
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setAccountDesigns([]);
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    (supabase as any)
      .from("sb_print_saved_designs")
      .select("id, share_token, payload, created_at")
      .eq("brand_id", "11111111-1111-1111-1111-111111111111")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data, error }: { data: any[] | null; error: any }) => {
        if (!mounted) return;
        if (error) {
          console.error("Failed to load saved designs", error);
          setAccountDesigns([]);
        } else {
          setAccountDesigns((data || []).map(asSavedDesign));
        }
        setLoading(false);
      }, (error: unknown) => {
        if (!mounted) return;
        console.error("Failed to load saved designs", error);
        setAccountDesigns([]);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user, authLoading]);

  const designs = useMemo(
    () => [...accountDesigns, ...deviceDesigns].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [accountDesigns, deviceDesigns],
  );

  const removeDesign = async (design: SavedDesign) => {
    if (design.source === "device") {
      const next = deviceDesigns.filter((entry) => entry.token !== design.token);
      const serialised = next.map((entry) => ({
        token: entry.token,
        designSlug: entry.designSlug,
        designName: entry.designName,
        createdAt: entry.createdAt,
        payload: entry.payload,
      }));
      localStorage.setItem("sb-print-saved-designs", JSON.stringify(serialised));
      setDeviceDesigns(next);
      return;
    }
    const { error } = await (supabase as any)
      .from("sb_print_saved_designs")
      .delete()
      .eq("id", design.id)
      .eq("user_id", user?.id);
    if (error) {
      return;
    }
    setAccountDesigns((current) => current.filter((entry) => entry.id !== design.id));
  };

  return (
    <div className="bg-[#fbfbfc] text-[#141414]">
      <SEO
        title="My Designs | SB Print Studio"
        description="Reload, share or reorder the SB Print Studio designs you saved."
        path="/print-studio/my-designs"
      />
      <div className="container py-8 sm:py-12">
        <Link
          to="/print-studio"
          className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-gray-500 hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> SB Print Studio
        </Link>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Your studio</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.03em] sm:text-5xl">
              My Designs
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-gray-600">
              Pick up where you left off. Reload a saved design, share it with your group, or reorder it.
              {!user && " Designs saved without an account live on this device."}
            </p>
          </div>
          <Button asChild variant="hero">
            <Link to="/print-studio">Start a design <ArrowRight /></Link>
          </Button>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
            <p className="mt-3 text-sm text-gray-500">Loading your saved designs...</p>
          </div>
        ) : designs.length === 0 ? (
          <div className="mt-10 overflow-hidden border border-black/[0.08] bg-white">
            <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="p-8 sm:p-12">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4f4f5]">
                  <Bookmark className="h-5 w-5 text-[#141414]" />
                </div>
                <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.24em] text-primary">Saved designs</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight">Your next tee starts here.</h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-600">
                  When you find a design you like, personalise it and tap Save. Your artwork, names, colours and print choices will be waiting for you here.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button asChild variant="hero">
                    <Link to="/print-studio/designs">Explore Designs <ArrowRight /></Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/print-studio">Back to Print Studio</Link>
                  </Button>
                </div>
              </div>
              <div className="min-h-[220px] bg-[#141414]">
                <img
                  src="/images/sb/blue-streetwear-squad.jpg"
                  alt=""
                  className="h-full w-full object-cover object-center opacity-80"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {designs.map((design) => {
              const payload = design.payload || {};
              return (
                <div key={`${design.source}-${design.id}`} className="flex flex-col border border-black/[0.08] bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                        {design.source === "account" ? "Saved to account" : "Saved on this device"}
                      </p>
                      <h2 className="mt-2 font-display text-lg font-extrabold">
                        {design.designName || "SB design"}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => renameDesign(design)} className="p-1 text-gray-400 hover:text-[#141414]" aria-label={`Rename ${design.designName || "design"}`}><Pencil className="h-4 w-4" /></button>
                      <button type="button" onClick={() => duplicateDesign(design)} className="p-1 text-gray-400 hover:text-[#141414]" aria-label={`Duplicate ${design.designName || "design"}`}><Copy className="h-4 w-4" /></button>
                      <button type="button" onClick={() => removeDesign(design)} className="p-1 text-gray-400 hover:text-red-600" aria-label={`Delete ${design.designName || "design"}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-gray-500">
                    {[payload.garmentTypeName || payload.style, payload.colour, payload.size, payload.clothType, payload.printMethodName]
                      .filter(Boolean)
                      .join(" · ") || "Print Studio design"}
                  </p>
                  {safePrintArtworkUrl(payload.artworkUrl) && (
                    <div className="mt-3 overflow-hidden border border-black/[0.06] bg-[#f6f6f4]">
                      <img src={safePrintArtworkUrl(payload.artworkUrl) || ""} alt={design.designName || "Saved design artwork"} className="aspect-[4/3] w-full object-contain p-3" loading="lazy" decoding="async" />
                    </div>
                  )}
                  <p className="mt-2 text-[11px] text-gray-400">
                    {new Date(design.createdAt).toLocaleDateString()}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Button asChild variant="hero" size="sm" className="flex-1">
                      <Link
                        to={
                          design.designSlug || payload.designSlug
                            ? `/print-studio/design/${design.designSlug || payload.designSlug}?share=${design.token}`
                            : `/print-studio/shared/${design.token}`
                        }
                      >
                        Load design
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/print-studio/shared/${design.token}`}>Share</Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PrintMyDesigns;
