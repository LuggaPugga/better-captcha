"use client";
import { useTrack } from "@faststats/react";
import { useFetchSearch } from "fumadocs-core/search/client";
import {
  SearchDialog as Dialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from "fumadocs-ui/components/dialog/search";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { useEffect } from "react";

/** The default fumadocs search dialog, plus a `search` event once the visitor stops typing. */
export default function SearchDialog(props: SharedProps) {
  const { locale } = useI18n();
  const search = useFetchSearch({ locale });
  const track = useTrack();
  const { data } = search;

  useEffect(() => {
    const query = data?.query.trim();
    if (!data || !query) return;
    const timer = setTimeout(() => track("search", { query, results: data.items.length, locale }), 1000);
    return () => clearTimeout(timer);
  }, [data, locale, track]);

  return (
    <Dialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </Dialog>
  );
}
