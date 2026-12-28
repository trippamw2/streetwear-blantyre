import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Settings, Save, Loader2, Info } from "lucide-react";

interface SiteSettings {
  id: string;
  key: string;
  value: string;
}

const AdminSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    promo_banner_text: "",
    free_delivery_threshold: "50000",
    delivery_fee: "5000",
    express_delivery_fee: "8500",
    whatsapp_number: "",
    whatsapp_default_message: "Hi! I'd like to place an order.",
    paychangu_public_key: "",
    paychangu_secret_key: "",
    paychangu_webhook_key: "",
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("*");
    
    if (data) {
      const settingsMap: Record<string, string> = {};
      data.forEach((s: SiteSettings) => {
        settingsMap[s.key] = s.value;
      });
      setSettings(prev => ({
        ...prev,
        promo_banner_text: settingsMap.promo_banner_text || "",
        free_delivery_threshold: settingsMap.free_delivery_threshold || "50000",
        delivery_fee: settingsMap.delivery_fee || "5000",
        express_delivery_fee: settingsMap.express_delivery_fee || "8500",
        whatsapp_number: settingsMap.whatsapp_number || "",
        whatsapp_default_message: settingsMap.whatsapp_default_message || "",
        paychangu_public_key: settingsMap.paychangu_public_key || "",
        paychangu_secret_key: settingsMap.paychangu_secret_key || "",
        paychangu_webhook_key: settingsMap.paychangu_webhook_key || "",
      }));
    }
    setLoading(false);
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const settingsToSave = [
        { key: "promo_banner_text", value: settings.promo_banner_text },
        { key: "free_delivery_threshold", value: settings.free_delivery_threshold },
        { key: "delivery_fee", value: settings.delivery_fee },
        { key: "express_delivery_fee", value: settings.express_delivery_fee },
        { key: "whatsapp_number", value: settings.whatsapp_number },
        { key: "whatsapp_default_message", value: settings.whatsapp_default_message },
        { key: "paychangu_public_key", value: settings.paychangu_public_key },
        { key: "paychangu_secret_key", value: settings.paychangu_secret_key },
        { key: "paychangu_webhook_key", value: settings.paychangu_webhook_key },
      ];

      for (const setting of settingsToSave) {
        const { error } = await supabase
          .from("site_settings")
          .upsert({ key: setting.key, value: setting.value }, { onConflict: "key" });
        if (error) {
          toast({ title: "Error", description: error.message, variant: "destructive" });
          return;
        }
      }

      toast({ title: "Settings saved!", description: "Your changes have been saved successfully." });
    } catch {
      toast({ title: "Error", description: "Failed to save settings.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Site Settings</h1>
          <p className="text-sm text-muted-foreground">Configure your store settings</p>
        </div>
        <Button onClick={saveSettings} disabled={saving} className="">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </Button>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-semibold">What controls checkout right now</p>
        <p className="mt-1 text-amber-800">
          Checkout delivery pricing is controlled by the code delivery rules (Blantyre same day, outside Blantyre standard/express, free over MK 50,000). Promo codes are validated from Admin Promo Codes. This page saves store/contact/payment reference settings only.
        </p>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b">
            <Info className="h-5 w-5 text-gray-900" />
            <h2 className="font-semibold">Promotional Settings</h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Promotional Banner Text</Label>
              <Textarea
                value={settings.promo_banner_text}
                onChange={e => setSettings(s => ({ ...s, promo_banner_text: e.target.value }))}
                placeholder="Free delivery on orders over MWK 50,000. New deals added daily."
                className="min-h-[100px]"
              />
              <p className="text-xs text-muted-foreground">
                This text appears in the promotional banner above the navigation bar. Use emojis for visual appeal.
              </p>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium mb-2">Preview:</p>
                <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg text-sm">
                  {settings.promo_banner_text || "Enter your promotional text above..."}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b">
            <Settings className="h-5 w-5 text-gray-900" />
            <h2 className="font-semibold">Delivery Reference (not used by checkout)</h2>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
            <p className="font-medium text-gray-900">Live checkout rules</p>
            <p className="mt-1">Free delivery at MK 50,000+. Blantyre under MK 50,000: same day MK 5,000. Outside Blantyre under MK 50,000: standard MK 5,000 (5 working days) or express MK 7,000 (2 to 3 working days). Outside Blantyre over MK 50,000: standard free, express MK 2,000.</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Free Delivery Threshold (MWK)</Label>
              <Input
                type="number"
                value={settings.free_delivery_threshold}
                onChange={e => setSettings(s => ({ ...s, free_delivery_threshold: e.target.value }))}
                placeholder="50000"
              />
            </div>

            <div className="space-y-2">
              <Label>Standard Delivery Fee (MWK)</Label>
              <Input
                type="number"
                value={settings.delivery_fee}
                onChange={e => setSettings(s => ({ ...s, delivery_fee: e.target.value }))}
                placeholder="5000"
              />
            </div>

            <div className="space-y-2">
              <Label>Express Delivery Fee (MWK)</Label>
              <Input
                type="number"
                value={settings.express_delivery_fee}
                onChange={e => setSettings(s => ({ ...s, express_delivery_fee: e.target.value }))}
                placeholder="8500"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b">
            <Settings className="h-5 w-5 text-gray-900" />
            <h2 className="font-semibold">WhatsApp Settings</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>WhatsApp Number</Label>
              <Input
                value={settings.whatsapp_number}
                onChange={e => setSettings(s => ({ ...s, whatsapp_number: e.target.value }))}
                placeholder="+265..."
              />
            </div>

            <div className="space-y-2">
              <Label>Default Message</Label>
              <Input
                value={settings.whatsapp_default_message}
                onChange={e => setSettings(s => ({ ...s, whatsapp_default_message: e.target.value }))}
                placeholder="Hi! I'd like to place an order."
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b">
            <Settings className="h-5 w-5 text-gray-900" />
            <h2 className="font-semibold">PayChangu Payment Settings</h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Public Key</Label>
              <Input
                type="password"
                value={settings.paychangu_public_key}
                onChange={e => setSettings(s => ({ ...s, paychangu_public_key: e.target.value }))}
                placeholder="PUB-..."
              />
              <p className="text-xs text-muted-foreground">Used on the client side for the HTML checkout form.</p>
            </div>

            <div className="space-y-2">
              <Label>Secret Key</Label>
              <Input
                type="password"
                value={settings.paychangu_secret_key}
                onChange={e => setSettings(s => ({ ...s, paychangu_secret_key: e.target.value }))}
                placeholder="SEC-..."
              />
              <p className="text-xs text-muted-foreground">Used on the server side for API verification. Never exposed to the client.</p>
            </div>

            <div className="space-y-2">
              <Label>Webhook Key</Label>
              <Input
                type="password"
                value={settings.paychangu_webhook_key}
                onChange={e => setSettings(s => ({ ...s, paychangu_webhook_key: e.target.value }))}
                placeholder="WHK-..."
              />
              <p className="text-xs text-muted-foreground">Used to verify incoming webhook callbacks from PayChangu.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;