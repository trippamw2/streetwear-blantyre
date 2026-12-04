import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Loader2, Share2 } from "lucide-react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { PrintDesignPreview } from "@/components/print-studio/PrintDesignPreview";
import { supabase } from "@/integrations/supabase/client";
import { safePrintArtworkUrl } from "@/lib/sbPrintUpload";
import { usePrintDesign } from "@/hooks/useSbPrintStudio";

interface SharedPayload {
  designSlug?: string;
  designName?: string;
  style?: string;
  colour?: string;
  size?: string;
  clothType?: string;
  garmentTypeKey?: string;
  garmentTypeName?: string;
  printMethodKey?: string;
  printMethodName?: string;
  printArea?: string;
  artworkUrl?: string;
  artworkName?: string;
  artworkDpi?: number;
  artworkScale?: number;
  artworkOffsetX?: number;
  artworkOffsetY?: number;
  quantity?: number;
  personalisation?: Record<string, string>;
  groupPeople?: Array<{ name?: string }>;
  eventDate?: string;
  rush?: boolean;
}

const PrintSharedDesign = () => {
  const { token } = useParams<{ token: string }>();
  const [payload, setPayload] = useState<SharedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const { design } = usePrintDesign(payload?.designSlug);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (supabase as any)
      .rpc("get_sb_print_shared_design", { p_token: token })
      .then(({ data }: { data: { payload?: SharedPayload } | null }) => {
        if (cancelled) return;
        if (!data?.payload) setMissing(true);
        else setPayload(data.payload);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="container flex min-h-[50vh] items-center justify-center py-20">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  if (missing || !payload) {
    return (
      <div className="container max-w-xl py-20 text-center">
        <Share2 className="mx-auto h-8 w-8 text-gray-400" />
        <h1 className="mt-4 font-display text-3xl font-extrabold">This design link is not available.</h1>
        <p className="mt-3 text-sm text-gray-600">Ask the sender for a new link, or create your own SB Print Studio design.</p>
        <Button asChild variant="hero" className="mt-6">
          <Link to="/print-studio">Open Print Studio</Link>
        </Button>
      </div>
    );
  }

  const people = payload.groupPeople || [];
  const details = Object.entries(payload.personalisation || {}).filter(([, value]) => String(value || "").trim());

  return (
    <div className="bg-[#fbfbfc] text-[#141414]">
      <SEO
        title={`${payload.designName || design?.name || "Shared Print Studio Design"} | SB Print Studio`}
        description="A personalised SB Print Studio T-shirt design shared with you."
        path={`/print-studio/shared/${token}`}
      />
      <div className="container max-w-4xl py-12 sm:py-16">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Shared with you</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          {payload.designName || design?.name || "Your SB design"}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-gray-600">
          This is the design and personalisation created in SB Print Studio. You can make it yours before adding it to a bag.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div>
            <PrintDesignPreview
              name={payload.designName || design?.name || "SB Print Studio design"}
              previewBg={design?.previewBg}
              previewAccent={design?.previewAccent}
              previewText={design?.previewText}
              artworkUrl={payload.artworkUrl || design?.artworkUrl}
              personalisation={payload.personalisation || {}}
              colour={payload.colour || "Black"}
              printArea={payload.printArea}
              artworkScale={payload.artworkScale}
              artworkOffsetX={payload.artworkOffsetX}
              artworkOffsetY={payload.artworkOffsetY}
              className="bg-[#f1f1ee]"
            />
          </div>
          <div className="space-y-5">
            <div className="border border-black/[0.06] bg-white p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Tee</p>
              <p className="mt-2 font-display text-xl font-bold">{payload.style || "Standard"} · {payload.colour || "Black"} · {payload.size || "M"}</p>
              <p className="mt-1 text-sm text-gray-600">Quantity: {payload.quantity || 1}</p>
              {payload.clothType && <p className="mt-1 text-sm text-gray-600">Cloth: {payload.clothType}</p>}
              {payload.printMethodName && <p className="mt-1 text-sm text-gray-600">Print method: {payload.printMethodName}</p>}
              {payload.printArea && <p className="mt-1 text-sm text-gray-600">Print area: {payload.printArea.replace("-", " ")}</p>}
              {safePrintArtworkUrl(payload.artworkUrl) && (
                <p className="mt-1 text-sm text-gray-600">
                  Artwork:{" "}
                  <a href={safePrintArtworkUrl(payload.artworkUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                    {payload.artworkName || "view file"}
                  </a>
                </p>
              )}
              {payload.eventDate && <p className="mt-1 text-sm text-gray-600">Event date: {payload.eventDate}</p>}
              {payload.rush && <p className="mt-1 text-sm font-semibold text-primary">Rush production requested</p>}
            </div>

            {details.length > 0 && (
              <div className="border border-black/[0.06] bg-white p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Personalisation</p>
                <dl className="mt-3 space-y-2 text-sm">
                  {details.map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-4">
                      <dt className="capitalize text-gray-500">{key.replace(/[_-]+/g, " ")}</dt>
                      <dd className="text-right font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {people.length > 1 && (
              <div className="border border-black/[0.06] bg-white p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Group</p>
                <p className="mt-2 text-sm text-gray-700">{people.map((person) => person.name).filter(Boolean).join(", ")}</p>
              </div>
            )}

            <Button asChild variant="hero" size="lg" className="w-full">
              <Link to={`/print-studio/design/${payload.designSlug || design?.slug || ""}?share=${token}`}>
                Make This Yours <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/print-studio">Explore Other Designs</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrintSharedDesign;
