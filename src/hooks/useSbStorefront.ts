import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SB_BRAND_ID } from "@/data/sbArchitecture";
import {
  defaultSectionsForPage,
  mapStorefrontRow,
  type SbStorefrontSection,
  type SbSectionType,
} from "@/data/sbStorefront";

function sortSections(sections: SbStorefrontSection[]) {
  return [...sections].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function useSbStorefrontSections(pageKey: string) {
  const [sections, setSections] = useState<SbStorefrontSection[]>(() =>
    sortSections(defaultSectionsForPage(pageKey)),
  );
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("sb_storefront_sections")
        .select("*")
        .eq("brand_id", SB_BRAND_ID)
        .eq("page_key", pageKey)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      setSections(sortSections((data || []).map((row) => mapStorefrontRow(row))));
    } catch {
      // Keep the storefront usable if the CMS table or network is unavailable.
      setSections(sortSections(defaultSectionsForPage(pageKey)));
    } finally {
      setLoading(false);
    }
  }, [pageKey]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("sb_storefront_sections")
          .select("*")
          .eq("brand_id", SB_BRAND_ID)
          .eq("page_key", pageKey)
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (error) throw error;
        if (!cancelled) {
          setSections(
            sortSections((data || []).map((row) => mapStorefrontRow(row))),
          );
        }
      } catch {
        if (!cancelled) {
          setSections(sortSections(defaultSectionsForPage(pageKey)));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pageKey]);

  return { sections, loading, refresh };
}

export function useAllSbStorefrontSections() {
  const [sections, setSections] = useState<SbStorefrontSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: queryError } = await supabase
        .from("sb_storefront_sections")
        .select("*")
        .eq("brand_id", SB_BRAND_ID)
        .order("page_key", { ascending: true })
        .order("sort_order", { ascending: true });

      if (queryError) throw queryError;
      setSections(sortSections((data || []).map((row) => mapStorefrontRow(row))));
    } catch (queryError) {
      setError(
        queryError instanceof Error
          ? queryError.message
          : "Unable to load storefront sections.",
      );
      setSections([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { sections, loading, error, refresh };
}

export function useSbStorefrontSection(
  pageKey: string,
  sectionType: SbSectionType,
) {
  const { sections, loading } = useSbStorefrontSections(pageKey);
  return {
    section: sections.find((entry) => entry.sectionType === sectionType) || null,
    sections,
    loading,
  };
}
