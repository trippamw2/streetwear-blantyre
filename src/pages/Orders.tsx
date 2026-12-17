import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { formatMWK } from "@/data/products";
import { SEO, defaultSEO } from "@/components/SEO";
import { PageSkeleton } from "@/components/Skeletons";
import { Package, ShoppingBag } from "lucide-react";
import { format } from "date-fns";

interface OrderRow {
  id: string;
  status: string;
  total_mwk: number;
  created_at: string;
  customer_location: string | null;
}

const statusColor: Record<string, string> = {
  new: "bg-accent/20 text-accent",
  confirmed: "bg-primary/20 text-primary",
  dispatched: "bg-brand-purple/20 text-brand-purple",
  delivered: "bg-green-500/20 text-green-400",
  cancelled: "bg-destructive/20 text-destructive",
};

const Orders = () => {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("orders")
      .select("id, status, total_mwk, created_at, customer_location")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setOrders(data ?? []);
        setLoading(false);
      });
  }, [user]);

  if (authLoading) return <PageSkeleton />;
  if (!user) return <Navigate to="/auth?redirect=/orders" replace />;

  return (
    <div className="container py-8 sm:py-12 max-w-3xl">
      <SEO {...defaultSEO.orders} />
      <div className="mb-8">
        <p className="sb-ui-label text-primary">Account</p>
        <h1 className="mt-2 sb-section-title text-[#0a0a0a]">Track your delivery.</h1>
        <p className="mt-2 text-[12px] text-gray-600">See order status, payment, and order details.</p>
      </div>

      {loading ? (
        <PageSkeleton />
      ) : orders.length === 0 ? (
        <div className="border border-black/10 bg-[#f6f6f4] px-6 py-10 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-gray-400" />
          <h2 className="mt-4 sb-section-title text-gray-900">No orders yet</h2>
          <p className="mt-2 text-[12px] leading-relaxed text-gray-600">When you place an order, it will show up here.</p>
          <Button asChild variant="hero" className="mt-6 h-10 px-5 text-[10px] font-bold uppercase tracking-[0.14em]"><Link to="/shop">Shop now</Link></Button>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o.id}
              to={`/orders/${o.id}`}
              className="block border border-black/10 bg-white p-4 hover:border-primary/40 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold uppercase tracking-[0.02em] text-[#0a0a0a]">Order #{o.id.slice(0, 8).toUpperCase()}</p>
                  <p className="mt-1 text-[11px] text-gray-500">{format(new Date(o.created_at), "PPP")} • {o.customer_location}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${statusColor[o.status] ?? ""}`}>{o.status}</span>
                  <span className="text-[13px] font-bold text-primary">{formatMWK(o.total_mwk)}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;
