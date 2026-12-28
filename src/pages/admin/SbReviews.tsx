import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SB_BRAND_ID } from "@/data/sbArchitecture";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { CheckCircle2, EyeOff, RefreshCw, Star } from "lucide-react";

type ReviewRow = {
  id: string;
  product_id: string;
  customer_name: string | null;
  rating: number;
  review_text: string | null;
  is_active: boolean;
  created_at: string;
};

const SbReviews = () => {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("product_reviews")
      .select("id, product_id, customer_name, rating, review_text, is_active, created_at")
      .eq("brand_id", SB_BRAND_ID)
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "Could not load reviews", description: error.message, variant: "destructive" });
      setReviews([]);
    } else {
      setReviews((data || []) as ReviewRow[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleActive = async (review: ReviewRow) => {
    setSavingId(review.id);
    const { error } = await supabase
      .from("product_reviews")
      .update({ is_active: !review.is_active })
      .eq("id", review.id)
      .eq("brand_id", SB_BRAND_ID);
    if (error) {
      toast({ title: "Could not update review", description: error.message, variant: "destructive" });
    } else {
      setReviews((prev) => prev.map((r) => (r.id === review.id ? { ...r, is_active: !review.is_active } : r)));
    }
    setSavingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Product Reviews</h1>
          <p className="mt-1 text-sm text-gray-500">Real customer reviews shown on product pages. Hide anything that should not be public.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Reviews ({reviews.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-gray-500">Loading…</p>
          ) : reviews.length === 0 ? (
            <p className="text-sm text-gray-500">No reviews yet.</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <div key={review.id} className="rounded-lg border border-black/[0.06] bg-[#fbfbfc] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-gray-900">{review.customer_name || "Customer"}</p>
                        <span className="text-xs text-gray-400">·</span>
                        <p className="font-mono text-[11px] text-gray-500">{review.product_id}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${review.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>
                          {review.is_active ? "Visible" : "Hidden"}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[#0a0a0a]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`h-3.5 w-3.5 ${i < review.rating ? "fill-current" : "text-gray-300"}`} />
                        ))}
                        <span className="ml-2 text-xs text-gray-500">{new Date(review.created_at).toLocaleDateString()}</span>
                      </div>
                      {review.review_text && <p className="mt-2 text-sm leading-relaxed text-gray-700">{review.review_text}</p>}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={savingId === review.id}
                      onClick={() => void toggleActive(review)}
                    >
                      {review.is_active ? <EyeOff className="mr-2 h-4 w-4" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                      {review.is_active ? "Hide" : "Show"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SbReviews;