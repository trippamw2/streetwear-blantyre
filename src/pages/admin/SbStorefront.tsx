import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit,
  Eye,
  EyeOff,
  ExternalLink,
  LayoutTemplate,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SB_BRAND_ID } from "@/data/sbArchitecture";
import {
  SB_SECTION_TYPES,
  SB_SECTION_TYPE_MAP,
  SB_STOREFRONT_PAGES,
  newSection,
  settingBoolean,
  settingNumber,
  settingString,
  settingStringArray,
  type SbSectionItem,
  type SbSectionType,
  type SbStorefrontSection,
} from "@/data/sbStorefront";
import { useAllSbStorefrontSections } from "@/hooks/useSbStorefront";
import { SbImageInput } from "@/components/admin/SbImageInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const emptyItems = (type: SbSectionType): SbSectionItem[] => {
  const definition = SB_SECTION_TYPE_MAP[type];
  if (!definition?.itemFields?.length) return [];
  return [];
};

const asPayload = (form: SbStorefrontSection) => ({
  brand_id: SB_BRAND_ID,
  page_key: form.pageKey,
  section_key: form.sectionKey,
  section_type: form.sectionType,
  eyebrow: form.eyebrow.trim() || null,
  heading: form.heading.trim() || null,
  heading_accent: form.headingAccent.trim() || null,
  subheading: form.subheading.trim() || null,
  body: form.body.trim() || null,
  cta_label: form.ctaLabel.trim() || null,
  cta_href: form.ctaHref.trim() || null,
  secondary_cta_label: form.secondaryCtaLabel.trim() || null,
  secondary_cta_href: form.secondaryCtaHref.trim() || null,
  image_url: form.imageUrl.trim() || null,
  image_alt: form.imageAlt.trim() || null,
  secondary_image_url: form.secondaryImageUrl.trim() || null,
  secondary_image_alt: form.secondaryImageAlt.trim() || null,
  items: form.items,
  settings: form.settings,
  sort_order: form.sortOrder,
  is_active: form.isActive,
});

const AdminSbStorefront = () => {
  const { sections, loading, error, refresh } = useAllSbStorefrontSections();
  const [activePage, setActivePage] = useState<string>("home");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SbStorefrontSection | null>(null);
  const [form, setForm] = useState<SbStorefrontSection>(() =>
    newSection("home", "hero", 10),
  );
  const [saving, setSaving] = useState(false);
  const [addType, setAddType] = useState<SbSectionType>("hero");
  const [busyId, setBusyId] = useState<string | null>(null);

  const pageDefinition =
    SB_STOREFRONT_PAGES.find((page) => page.key === activePage) ||
    SB_STOREFRONT_PAGES[0];

  const pageSections = useMemo(
    () =>
      sections
        .filter((section) => section.pageKey === activePage)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [sections, activePage],
  );

  const nextSortOrder = () =>
    pageSections.length > 0
      ? Math.max(...pageSections.map((section) => section.sortOrder)) + 10
      : 10;

  const openCreate = () => {
    const created = newSection(activePage, addType, nextSortOrder());
    setEditing(null);
    setForm({
      ...created,
      items: emptyItems(addType),
      settings: { ...(SB_SECTION_TYPE_MAP[addType]?.defaults?.settings || {}) },
    });
    setDialogOpen(true);
  };

  const openEdit = (section: SbStorefrontSection) => {
    setEditing(section);
    setForm({
      ...section,
      settings: { ...section.settings },
      items: section.items.map((item) => ({ ...item })),
    });
    setDialogOpen(true);
  };

  const updateForm = <K extends keyof SbStorefrontSection>(
    key: K,
    value: SbStorefrontSection[K],
  ) => setForm((previous) => ({ ...previous, [key]: value }));

  const updateItem = (index: number, key: string, value: string) => {
    setForm((previous) => {
      const items = previous.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      );
      return { ...previous, items };
    });
  };

  const addItem = () => {
    const definition = SB_SECTION_TYPE_MAP[form.sectionType];
    const item = (definition?.itemFields || []).reduce(
      (accumulator, field) => {
        accumulator[field.key] = "";
        return accumulator;
      },
      {} as SbSectionItem,
    );
    setForm((previous) => ({ ...previous, items: [...previous.items, item] }));
  };

  const removeItem = (index: number) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const updateSetting = (key: string, value: unknown) => {
    setForm((previous) => ({
      ...previous,
      settings: { ...previous.settings, [key]: value },
    }));
  };

  const saveSection = async () => {
    if (!form.heading.trim() && !form.imageUrl.trim() && form.sectionType !== "marquee") {
      toast({
        title: "Add a heading or image",
        description: "A section needs visible content before it can be saved.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = asPayload(form);
      if (editing?.id) {
        const { error: updateError } = await supabase
          .from("sb_storefront_sections")
          .update(payload)
          .eq("id", editing.id)
          .eq("brand_id", SB_BRAND_ID);
        if (updateError) throw updateError;
        toast({ title: "Section updated" });
      } else {
        const { error: insertError } = await supabase
          .from("sb_storefront_sections")
          .insert(payload);
        if (insertError) throw insertError;
        toast({ title: "Section added" });
      }
      setDialogOpen(false);
      setEditing(null);
      await refresh();
    } catch (saveError) {
      toast({
        title: "Could not save section",
        description:
          saveError instanceof Error ? saveError.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const removeSection = async (section: SbStorefrontSection) => {
    if (!section.id) return;
    if (!confirm(`Remove "${section.heading || section.sectionKey}" from this page?`)) {
      return;
    }
    setBusyId(section.id);
    const { error: deleteError } = await supabase
      .from("sb_storefront_sections")
      .delete()
      .eq("id", section.id)
      .eq("brand_id", SB_BRAND_ID);
    setBusyId(null);
    if (deleteError) {
      toast({
        title: "Could not remove section",
        description: deleteError.message,
        variant: "destructive",
      });
      return;
    }
    toast({ title: "Section removed" });
    refresh();
  };

  const toggleSection = async (section: SbStorefrontSection) => {
    if (!section.id) return;
    setBusyId(section.id);
    const { error: toggleError } = await supabase
      .from("sb_storefront_sections")
      .update({ is_active: !section.isActive })
      .eq("id", section.id)
      .eq("brand_id", SB_BRAND_ID);
    setBusyId(null);
    if (toggleError) {
      toast({
        title: "Could not update visibility",
        description: toggleError.message,
        variant: "destructive",
      });
      return;
    }
    refresh();
  };

  const moveSection = async (section: SbStorefrontSection, direction: -1 | 1) => {
    const index = pageSections.findIndex((entry) => entry.sectionKey === section.sectionKey);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= pageSections.length) return;

    const reordered = [...pageSections];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setBusyId(section.id || section.sectionKey);

    const updates = reordered.map((entry, orderIndex) =>
      entry.id
        ? supabase
            .from("sb_storefront_sections")
            .update({ sort_order: (orderIndex + 1) * 10 })
            .eq("id", entry.id)
            .eq("brand_id", SB_BRAND_ID)
        : Promise.resolve({ error: null }),
    );
    const results = await Promise.all(updates);
    setBusyId(null);
    const failed = results.find((result) => "error" in result && result.error);
    if (failed && "error" in failed && failed.error) {
      toast({
        title: "Could not reorder",
        description: failed.error.message,
        variant: "destructive",
      });
      return;
    }
    refresh();
  };

  const definition = SB_SECTION_TYPE_MAP[form.sectionType];
  const itemFields = definition?.itemFields || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Storefront</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Add, edit, reorder, hide, or remove storefront sections and replace
            every image. Changes go live on the next page load.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={pageDefinition.path}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 hover:border-primary hover:text-primary"
          >
            <ExternalLink className="h-4 w-4" /> Preview page
          </a>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" /> Add section
          </Button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {SB_STOREFRONT_PAGES.map((page) => {
          const count = sections.filter((section) => section.pageKey === page.key).length;
          return (
            <button
              key={page.key}
              type="button"
              onClick={() => setActivePage(page.key)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] transition-colors ${
                activePage === page.key
                  ? "border-primary bg-primary text-white"
                  : "border-gray-200 bg-white text-gray-600 hover:border-primary/40 hover:text-primary"
              }`}
            >
              {page.label} <span className="ml-1 opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">{pageDefinition.label}</p>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            {pageDefinition.description}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={addType}
            onChange={(event) => setAddType(event.target.value as SbSectionType)}
            className={`${selectClass} min-w-[220px]`}
            aria-label="Section type"
          >
            {SB_SECTION_TYPES.map((type) => (
              <option key={type.type} value={type.type}>
                {type.label}
              </option>
            ))}
          </select>
          <Button variant="outline" onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error} The storefront is still using its built-in defaults.
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : pageSections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-16 text-center">
          <LayoutTemplate className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-4 font-display text-xl font-bold text-gray-900">
            Nothing on this page yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            Add a section to publish marketing content here. You can change the
            order and hide sections at any time.
          </p>
          <Button onClick={openCreate} className="mt-6 gap-2">
            <Plus className="h-4 w-4" /> Add the first section
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {pageSections.map((section, index) => {
            const sectionDefinition = SB_SECTION_TYPE_MAP[section.sectionType];
            const previewImage =
              section.imageUrl ||
              section.secondaryImageUrl ||
              section.items.find((item) => item.image)?.image ||
              "";
            const isBusy = busyId === (section.id || section.sectionKey);
            return (
              <div
                key={section.id || section.sectionKey}
                className={`flex flex-col gap-4 rounded-xl border bg-white p-4 sm:flex-row sm:items-center ${
                  section.isActive ? "border-gray-100" : "border-dashed border-gray-200 opacity-70"
                }`}
              >
                <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-50">
                  {previewImage ? (
                    <img src={previewImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <LayoutTemplate className="h-6 w-6 text-gray-300" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-gray-600">
                      {sectionDefinition?.label || section.sectionType}
                    </span>
                    {!section.isActive && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700">
                        Hidden
                      </span>
                    )}
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-400">
                      #{index + 1}
                    </span>
                  </div>
                  <p className="mt-2 truncate font-display text-lg font-bold text-gray-900">
                    {section.heading || section.eyebrow || section.sectionKey}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {section.eyebrow || section.subheading || section.sectionKey}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSection(section, -1)}
                    disabled={index === 0 || Boolean(busyId)}
                    className="rounded-md p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(section, 1)}
                    disabled={index === pageSections.length - 1 || Boolean(busyId)}
                    className="rounded-md p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSection(section)}
                    disabled={isBusy}
                    className="rounded-md p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
                    aria-label={section.isActive ? "Hide section" : "Show section"}
                  >
                    {section.isActive ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(section)}
                    className="rounded-md p-2 text-gray-600 hover:bg-gray-100"
                    aria-label="Edit section"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSection(section)}
                    disabled={isBusy}
                    className="rounded-md p-2 text-red-500 hover:bg-red-50 disabled:opacity-40"
                    aria-label="Remove section"
                  >
                    {isBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit section" : "Add section"} — {pageDefinition.label}
            </DialogTitle>
          </DialogHeader>

          <div className="mt-2 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="section-type">Section type</Label>
                <select
                  id="section-type"
                  value={form.sectionType}
                  onChange={(event) => {
                    const nextType = event.target.value as SbSectionType;
                    setForm((previous) => ({
                      ...previous,
                      sectionType: nextType,
                      settings: {
                        ...(SB_SECTION_TYPE_MAP[nextType]?.defaults?.settings || {}),
                      },
                    }));
                  }}
                  className={selectClass}
                  disabled={Boolean(editing)}
                >
                  {SB_SECTION_TYPES.map((type) => (
                    <option key={type.type} value={type.type}>
                      {type.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500">{definition?.description}</p>
              </div>
              <div className="space-y-2">
                <Label>Visibility</Label>
                <label className="flex h-10 items-center gap-2 rounded-md border border-gray-200 px-3 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) => updateForm("isActive", event.target.checked)}
                  />
                  Show this section on the storefront
                </label>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="section-eyebrow">Small label</Label>
                <Input
                  id="section-eyebrow"
                  value={form.eyebrow}
                  onChange={(event) => updateForm("eyebrow", event.target.value)}
                  placeholder="e.g. The wardrobe"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="section-heading">Heading</Label>
                <Input
                  id="section-heading"
                  value={form.heading}
                  onChange={(event) => updateForm("heading", event.target.value)}
                  placeholder="Main headline"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="section-heading-accent">Heading accent</Label>
                <Input
                  id="section-heading-accent"
                  value={form.headingAccent}
                  onChange={(event) => updateForm("headingAccent", event.target.value)}
                  placeholder="Optional second line"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="section-subheading">Subheading</Label>
                <Input
                  id="section-subheading"
                  value={form.subheading}
                  onChange={(event) => updateForm("subheading", event.target.value)}
                  placeholder="Short supporting line"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="section-body">Body copy</Label>
              <Textarea
                id="section-body"
                value={form.body}
                onChange={(event) => updateForm("body", event.target.value)}
                rows={3}
                placeholder="Longer copy for this section"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="section-cta-label">Primary button label</Label>
                <Input
                  id="section-cta-label"
                  value={form.ctaLabel}
                  onChange={(event) => updateForm("ctaLabel", event.target.value)}
                  placeholder="Shop now"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="section-cta-href">Primary button link</Label>
                <Input
                  id="section-cta-href"
                  value={form.ctaHref}
                  onChange={(event) => updateForm("ctaHref", event.target.value)}
                  placeholder="/shop"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="section-secondary-label">Secondary button label</Label>
                <Input
                  id="section-secondary-label"
                  value={form.secondaryCtaLabel}
                  onChange={(event) =>
                    updateForm("secondaryCtaLabel", event.target.value)
                  }
                  placeholder="View collections"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="section-secondary-href">Secondary button link</Label>
                <Input
                  id="section-secondary-href"
                  value={form.secondaryCtaHref}
                  onChange={(event) =>
                    updateForm("secondaryCtaHref", event.target.value)
                  }
                  placeholder="/collections"
                />
              </div>
            </div>

            {definition?.imageLabel && (
              <div className="grid gap-4 sm:grid-cols-2">
                <SbImageInput
                  label={definition.imageLabel}
                  value={form.imageUrl}
                  onChange={(value) => updateForm("imageUrl", value)}
                />
                <div className="space-y-2">
                  <Label htmlFor="section-image-alt">Image description</Label>
                  <Input
                    id="section-image-alt"
                    value={form.imageAlt}
                    onChange={(event) => updateForm("imageAlt", event.target.value)}
                    placeholder="Describe the image for accessibility"
                  />
                </div>
                {definition.secondaryImageLabel && (
                  <>
                    <SbImageInput
                      label={definition.secondaryImageLabel}
                      value={form.secondaryImageUrl}
                      onChange={(value) => updateForm("secondaryImageUrl", value)}
                    />
                    <div className="space-y-2">
                      <Label htmlFor="section-secondary-image-alt">
                        Second image description
                      </Label>
                      <Input
                        id="section-secondary-image-alt"
                        value={form.secondaryImageAlt}
                        onChange={(event) =>
                          updateForm("secondaryImageAlt", event.target.value)
                        }
                        placeholder="Describe the second image"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {form.sectionType === "product_grid" && (
              <div className="grid gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Products to show</Label>
                  <select
                    value={settingString(form.settings, "source", "featured")}
                    onChange={(event) => updateSetting("source", event.target.value)}
                    className={selectClass}
                  >
                    <option value="featured">Featured, new, and best sellers</option>
                    <option value="new">New arrivals</option>
                    <option value="best">Best sellers</option>
                    <option value="all">All active products</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Maximum products</Label>
                  <Input
                    type="number"
                    min={1}
                    max={24}
                    value={settingNumber(form.settings, "limit", 8)}
                    onChange={(event) =>
                      updateSetting("limit", Number(event.target.value) || 8)
                    }
                  />
                </div>
              </div>
            )}

            {form.sectionType === "trust_support" && (
              <div className="grid gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={settingBoolean(form.settings, "showTestimonials", true)}
                    onChange={(event) =>
                      updateSetting("showTestimonials", event.target.checked)
                    }
                  />
                  Show active customer reviews
                </label>
                <div className="space-y-2">
                  <Label>Payment badges</Label>
                  <Input
                    value={settingStringArray(
                      form.settings,
                      "paymentBadges",
                      [],
                    ).join(", ")}
                    onChange={(event) =>
                      updateSetting(
                        "paymentBadges",
                        event.target.value
                          .split(",")
                          .map((entry) => entry.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder="PayChangu, Airtel Money, TNM Mpamba"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Reviews label</Label>
                  <Input
                    value={settingString(form.settings, "testimonialsEyebrow", "")}
                    onChange={(event) =>
                      updateSetting("testimonialsEyebrow", event.target.value)
                    }
                    placeholder="Real reviews"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Reviews heading</Label>
                  <Input
                    value={settingString(form.settings, "testimonialsHeading", "")}
                    onChange={(event) =>
                      updateSetting("testimonialsHeading", event.target.value)
                    }
                    placeholder="Worn by real people."
                  />
                </div>
              </div>
            )}

            {form.sectionType === "page_hero" && (
              <div className="grid gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Image strength</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={settingNumber(form.settings, "imageOpacity", 30)}
                    onChange={(event) =>
                      updateSetting("imageOpacity", Number(event.target.value) || 0)
                    }
                  />
                  <p className="text-xs text-gray-500">
                    Lower is darker. 25 to 35 matches the current pages.
                  </p>
                </div>
              </div>
            )}

            {form.sectionType === "feature_columns" && (
              <div className="space-y-2 rounded-xl border border-gray-100 bg-gray-50 p-4">
                <Label>Layout</Label>
                <select
                  value={settingString(form.settings, "variant", "centered")}
                  onChange={(event) => updateSetting("variant", event.target.value)}
                  className={selectClass}
                >
                  <option value="centered">Centered header with cards</option>
                  <option value="split">Split header with grid</option>
                </select>
              </div>
            )}

            {itemFields.length > 0 && (
              <div className="space-y-3 rounded-xl border border-gray-100 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label>{definition?.itemLabel || "Items"}</Label>
                    <p className="text-xs text-gray-500">
                      Add, edit, reorder, or remove the rows inside this section.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addItem}
                    className="gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add row
                  </Button>
                </div>

                {form.items.length === 0 ? (
                  <p className="rounded-md bg-gray-50 px-3 py-6 text-center text-xs text-gray-500">
                    No rows yet. Add one to start filling this section.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {form.items.map((item, index) => (
                      <div
                        key={index}
                        className="rounded-lg border border-gray-100 bg-gray-50 p-3"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">
                            Row {index + 1}
                          </span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (index === 0) return;
                                setForm((previous) => {
                                  const items = [...previous.items];
                                  [items[index - 1], items[index]] = [
                                    items[index],
                                    items[index - 1],
                                  ];
                                  return { ...previous, items };
                                });
                              }}
                              disabled={index === 0}
                              className="rounded p-1 text-gray-500 hover:bg-white disabled:opacity-30"
                              aria-label="Move row up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (index === form.items.length - 1) return;
                                setForm((previous) => {
                                  const items = [...previous.items];
                                  [items[index + 1], items[index]] = [
                                    items[index],
                                    items[index + 1],
                                  ];
                                  return { ...previous, items };
                                });
                              }}
                              disabled={index === form.items.length - 1}
                              className="rounded p-1 text-gray-500 hover:bg-white disabled:opacity-30"
                              aria-label="Move row down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(index)}
                              className="rounded p-1 text-red-500 hover:bg-white"
                              aria-label="Remove row"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {itemFields.map((field) =>
                            field.type === "image" ? (
                              <SbImageInput
                                key={field.key}
                                label={field.label}
                                value={item[field.key] || ""}
                                onChange={(value) =>
                                  updateItem(index, field.key, value)
                                }
                              />
                            ) : (
                              <div key={field.key} className="space-y-1.5">
                                <Label className="text-xs">{field.label}</Label>
                                {field.type === "textarea" ? (
                                  <Textarea
                                    value={item[field.key] || ""}
                                    onChange={(event) =>
                                      updateItem(index, field.key, event.target.value)
                                    }
                                    rows={2}
                                    placeholder={field.placeholder}
                                  />
                                ) : (
                                  <Input
                                    value={item[field.key] || ""}
                                    onChange={(event) =>
                                      updateItem(index, field.key, event.target.value)
                                    }
                                    placeholder={field.placeholder}
                                  />
                                )}
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" onClick={saveSection} disabled={saving} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save changes" : "Add section"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSbStorefront;
