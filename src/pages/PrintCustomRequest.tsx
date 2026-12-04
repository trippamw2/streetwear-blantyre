import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Loader2,
  MessageCircle,
} from "lucide-react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { formatMWK } from "@/data/products";
import {
  DEFAULT_PRINT_CLOTH_TYPE,
  buildPrintRequestRef,
  getPrintClothTypes,
  getPrintGarmentTypes,
  getPrintMethodsForCloth,
  resolvePrintGarment,
  resolvePrintMethod,
} from "@/data/sbPrintStudio";
import { usePrintGarmentTypes, usePrintMethods, usePrintPricing } from "@/hooks/useSbPrintStudio";
import { toast } from "@/hooks/use-toast";
import { PRINT_UPLOAD_ACCEPT, uploadPrintArtwork } from "@/lib/sbPrintUpload";

const selectClass =
  "flex h-11 w-full rounded-none border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

const STYLES = ["Typographic", "Photo / illustration", "Minimal", "Something else"];

const PrintCustomRequest = () => {
  const { pricing } = usePrintPricing();
  const { methods } = usePrintMethods();
  const { garments } = usePrintGarmentTypes();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    occasion: "",
    wording: "",
    style: "",
    colour: "",
    garmentTypeKey: "standard",
    clothType: DEFAULT_PRINT_CLOTH_TYPE,
    printMethodKey: "",
    quantity: 1,
    deadline: "",
    notes: "",
  });
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [requestRef, setRequestRef] = useState<string | null>(null);

  const garmentList = useMemo(() => getPrintGarmentTypes(garments), [garments]);
  const selectedGarment = useMemo(
    () => resolvePrintGarment(garments, form.garmentTypeKey),
    [garments, form.garmentTypeKey],
  );
  const clothTypes = useMemo(() => getPrintClothTypes(methods), [methods]);
  const compatibleMethods = useMemo(
    () => getPrintMethodsForCloth(methods, form.clothType),
    [methods, form.clothType],
  );
  const selectedMethod = useMemo(
    () => resolvePrintMethod(methods, form.clothType, form.printMethodKey),
    [methods, form.clothType, form.printMethodKey],
  );

  useEffect(() => {
    if (selectedMethod && selectedMethod.key !== form.printMethodKey) {
      setForm((current) => ({ ...current, printMethodKey: selectedMethod.key }));
    }
  }, [selectedMethod, form.printMethodKey]);

  const update = (key: keyof typeof form, value: string | number) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.occasion.trim() || !form.wording.trim()) {
      toast({
        title: "Tell us the essentials",
        description: "Add your name, phone, occasion, and the wording you want.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      let referenceImageUrl: string | null = null;
      if (referenceFile) {
        const uploaded = await uploadPrintArtwork(referenceFile, "requests");
        referenceImageUrl = uploaded.url;
      }

      const ref = buildPrintRequestRef();
      const { error } = await (supabase as any).from("sb_print_custom_requests").insert({
        brand_id: "11111111-1111-1111-1111-111111111111",
        request_ref: ref,
        customer_name: form.name.trim(),
        customer_phone: form.phone.trim(),
        customer_email: form.email.trim() || null,
        occasion: form.occasion.trim(),
        desired_wording: form.wording.trim(),
        preferred_style: form.style || null,
        tshirt_colour: form.colour || null,
        garment_type: selectedGarment.name,
        cloth_type: form.clothType || null,
        print_method_key: form.printMethodKey || null,
        print_method_name: selectedMethod?.name || null,
        quantity: Math.max(1, Number(form.quantity) || 1),
        reference_image_url: referenceImageUrl,
        deadline_date: form.deadline || null,
        notes: form.notes.trim() || null,
        status: "new",
      });
      if (error) throw error;
      setRequestRef(ref);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast({
        title: "Could not send request",
        description: error instanceof Error ? error.message : "Try again or message SB on WhatsApp.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (requestRef) {
    return (
      <div className="bg-[#fbfbfc] text-[#141414]">
        <SEO
          title="Custom Design Request Sent | SB Print Studio"
          description="SB Print Studio has received your custom T-shirt request."
          path="/print-studio/custom"
        />
        <div className="container flex min-h-[60vh] max-w-2xl flex-col items-center justify-center py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Check className="h-8 w-8" />
          </span>
          <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight">Request received.</h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-gray-600 sm:text-base">
            Your reference is <span className="font-bold text-[#141414]">{requestRef}</span>. SB will review the idea,
            confirm the design direction, and send you a quote on WhatsApp.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild variant="whatsapp" size="lg">
              <a
                href={`https://wa.me/265982972977?text=${encodeURIComponent(`Hi SB, I sent Print Studio custom request ${requestRef}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle /> Message SB
              </a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/print-studio">Back to Print Studio</Link>
            </Button>
          </div>
          <p className="mt-6 text-xs text-gray-500">
            Custom design review fee: {formatMWK(pricing.customDesignFeeMwk)}. We only start production after you approve the quote.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#fbfbfc] text-[#141414]">
      <SEO
        title="Custom T-Shirt Design Request | SB Print Studio"
        description="Tell SB Print Studio what you want to wear. Share the occasion, wording, style, colours, quantity, and deadline for a custom T-shirt quote."
        path="/print-studio/custom"
      />
      <section className="relative overflow-hidden bg-[#0a0a0a] text-white">
        <div className="absolute inset-0">
          <img src="/images/sb/street-campaign.jpg" alt="" className="h-full w-full object-cover object-center opacity-35" loading="eager" decoding="async" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/30" />
        </div>
        <div className="container relative py-16 sm:py-24">
          <Link to="/print-studio" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/70 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Print Studio
          </Link>
          <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.3em] text-white/60">Custom design request</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.03em] sm:text-6xl">
            Your idea. Our craft.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
            Tell us the moment, the wording, and the vibe. SB will review it before anything goes to production.
          </p>
        </div>
      </section>

      <div className="container max-w-4xl py-12 sm:py-16">
        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
          <div className="space-y-6">
            <section className="border border-black/[0.06] bg-white p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold">Your details</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="custom-name" className="text-xs font-semibold">Full name *</Label>
                  <Input id="custom-name" value={form.name} onChange={(event) => update("name", event.target.value)} className="mt-1 rounded-none" required />
                </div>
                <div>
                  <Label htmlFor="custom-phone" className="text-xs font-semibold">WhatsApp number *</Label>
                  <Input id="custom-phone" value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="+265..." className="mt-1 rounded-none" required />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="custom-email" className="text-xs font-semibold">Email (optional)</Label>
                  <Input id="custom-email" type="email" value={form.email} onChange={(event) => update("email", event.target.value)} className="mt-1 rounded-none" />
                </div>
              </div>
            </section>

            <section className="border border-black/[0.06] bg-white p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold">The moment</h2>
              <div className="mt-4 space-y-4">
                <div>
                  <Label htmlFor="custom-occasion" className="text-xs font-semibold">Occasion *</Label>
                  <Input id="custom-occasion" value={form.occasion} onChange={(event) => update("occasion", event.target.value)} placeholder="Birthday, wedding, team, business, trip..." className="mt-1 rounded-none" required />
                </div>
                <div>
                  <Label htmlFor="custom-wording" className="text-xs font-semibold">What should it say? *</Label>
                  <Textarea id="custom-wording" value={form.wording} onChange={(event) => update("wording", event.target.value)} placeholder="Names, dates, phrase, numbers, or the full idea." rows={4} className="mt-1 rounded-none" required />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="custom-style" className="text-xs font-semibold">Preferred style</Label>
                    <select id="custom-style" className={selectClass} value={form.style} onChange={(event) => update("style", event.target.value)}>
                      <option value="">SB can recommend</option>
                      {STYLES.map((style) => <option key={style} value={style}>{style}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="custom-garment" className="text-xs font-semibold">Garment</Label>
                    <select id="custom-garment" className={selectClass} value={selectedGarment.key} onChange={(event) => update("garmentTypeKey", event.target.value)}>
                      {garmentList.map((garment) => (
                        <option key={garment.key} value={garment.key}>{garment.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="custom-colour" className="text-xs font-semibold">Tee colour</Label>
                    <select id="custom-colour" className={selectClass} value={form.colour} onChange={(event) => update("colour", event.target.value)}>
                      <option value="">SB can recommend</option>
                      {selectedGarment.colours.map((colour) => <option key={colour} value={colour}>{colour}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="custom-cloth" className="text-xs font-semibold">Cloth type</Label>
                    <select id="custom-cloth" className={selectClass} value={form.clothType} onChange={(event) => update("clothType", event.target.value)}>
                      {clothTypes.map((clothType) => <option key={clothType} value={clothType}>{clothType}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="custom-method" className="text-xs font-semibold">Printing method</Label>
                    <select id="custom-method" className={selectClass} value={form.printMethodKey} onChange={(event) => update("printMethodKey", event.target.value)}>
                      {compatibleMethods.length === 0 && <option value="">SB can recommend</option>}
                      {compatibleMethods.map((method) => (
                        <option key={method.key} value={method.key}>{method.name}</option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] leading-relaxed text-gray-500">
                      {compatibleMethods.length} method{compatibleMethods.length === 1 ? "" : "s"} suit this cloth. SB confirms the final price in your quote.
                    </p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="custom-qty" className="text-xs font-semibold">Quantity</Label>
                    <Input id="custom-qty" type="number" min={1} max={1000} value={form.quantity} onChange={(event) => update("quantity", event.target.value)} className="mt-1 rounded-none" />
                  </div>
                  <div>
                    <Label htmlFor="custom-deadline" className="text-xs font-semibold">Deadline</Label>
                    <Input id="custom-deadline" type="date" value={form.deadline} onChange={(event) => update("deadline", event.target.value)} className="mt-1 rounded-none" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="custom-notes" className="text-xs font-semibold">Anything else?</Label>
                  <Textarea id="custom-notes" value={form.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Delivery area, specific instructions, reference links..." rows={3} className="mt-1 rounded-none" />
                </div>
                <div>
                  <Label htmlFor="custom-reference" className="text-xs font-semibold">Reference image (optional)</Label>
                  <label htmlFor="custom-reference" className="mt-1 flex cursor-pointer items-center gap-3 border border-dashed border-gray-300 bg-[#fafafa] px-4 py-4 text-sm text-gray-600 hover:border-primary">
                    <ImagePlus className="h-5 w-5 text-primary" />
                    <span>{referenceFile ? referenceFile.name : "Upload a screenshot, logo, or inspiration image"}</span>
                  </label>
                  <input
                    id="custom-reference"
                    type="file"
                    accept={PRINT_UPLOAD_ACCEPT}
                    className="sr-only"
                    onChange={(event) => setReferenceFile(event.target.files?.[0] || null)}
                  />
                </div>
              </div>
            </section>

            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
              {submitting ? <><Loader2 className="animate-spin" /> Sending...</> : <>Send Request <ArrowRight /></>}
            </Button>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="border border-black/[0.06] bg-[#141414] p-5 text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/55">The plan</p>
              <h2 className="mt-4 font-display text-xl font-bold">How custom works</h2>
              <ol className="mt-4 space-y-3 text-sm text-white/70">
                {[
                  "Send your idea and deadline.",
                  "SB reviews it and confirms the design direction.",
                  "You approve the quote and pay.",
                  "We print, quality-check, and arrange collection or delivery.",
                ].map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-white">{index + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-5 border-t border-white/10 pt-4 text-xs text-white/55">
                Custom design review: {formatMWK(pricing.customDesignFeeMwk)}. Final price depends on quantity, blank, print method, and deadline.
              </p>
            </div>
            <div className="border border-black/[0.06] bg-white p-5 text-sm text-gray-600">
              <p className="font-semibold text-[#141414]">Need to talk it through?</p>
              <p className="mt-2 text-xs leading-relaxed">Message SB directly on WhatsApp. We will help shape the idea before you send the form.</p>
              <Button asChild variant="whatsapp" className="mt-4 w-full">
                <a href="https://wa.me/265982972977" target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> +265 982 972 977
                </a>
              </Button>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
};

export default PrintCustomRequest;
