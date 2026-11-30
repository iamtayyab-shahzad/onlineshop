"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronRight, Search, X } from "lucide-react";
import type { SearchSuggestion } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { ProductImage } from "@/components/product-image";

const MAX_SUGGESTIONS = 8;

/** The product list is downloaded once per visit and shared by every search box. */
let listPromise: Promise<SearchSuggestion[]> | null = null;
function loadList(): Promise<SearchSuggestion[]> {
  listPromise ??= fetch("/api/search-list")
    .then((r) => (r.ok ? (r.json() as Promise<SearchSuggestion[]>) : []))
    .catch(() => {
      listPromise = null; // try again next time (for example after the network comes back)
      return [];
    });
  return listPromise;
}

function clean(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Best matches first: names that START with what was typed, then names with a word that starts with it,
 * then names that only contain it. Every typed word must appear in the English or Urdu name.
 */
function suggest(list: SearchSuggestion[], query: string): SearchSuggestion[] {
  const q = clean(query);
  if (!q) return [];
  const words = q.split(" ");
  const scored: { item: SearchSuggestion; score: number }[] = [];
  for (const item of list) {
    const name = clean(item.name);
    const urdu = clean(item.name_urdu ?? "");
    if (!words.every((w) => name.includes(w) || urdu.includes(w))) continue;
    const starts = name.startsWith(q) || urdu.startsWith(q);
    const wordStarts = ` ${name} ${urdu}`.includes(` ${words[0]}`);
    scored.push({ item, score: starts ? 0 : wordStarts ? 1 : 2 });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.item.name.localeCompare(b.item.name))
    .slice(0, MAX_SUGGESTIONS)
    .map((s) => s.item);
}

/**
 * Search box with suggestions that appear while typing. Still a plain GET form to /search,
 * so pressing Search (or Enter) shows every result, even before JavaScript loads.
 */
export function SearchBox({ defaultValue, autoFocus }: { defaultValue?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const boxRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState(defaultValue ?? "");
  const [list, setList] = useState<SearchSuggestion[] | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const results = useMemo(() => (list ? suggest(list, query) : []), [list, query]);
  const showList = open && query.trim().length > 0 && list !== null;

  function startLoading() {
    if (list === null) loadList().then(setList);
  }

  // Close the suggestions when tapping anywhere else on the page.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showList || results.length === 0) {
      if (e.key === "Escape") setOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      setOpen(false);
      router.push(`/product/${results[active].slug}`);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <Form ref={boxRef} action="/search" role="search" className="relative z-20" onSubmit={() => setOpen(false)}>
      <label htmlFor="q" className="sr-only">
        Search products
      </label>
      <Search className="pointer-events-none absolute top-[1.75rem] left-4 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        id="q"
        name="q"
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(-1);
          startLoading();
        }}
        onFocus={() => {
          startLoading();
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus}
        autoComplete="off"
        placeholder="Search atta, rice, daal…"
        enterKeyHint="search"
        maxLength={60}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        className="h-14 w-full rounded-xl border-2 bg-background pr-24 pl-12 text-lg shadow-sm outline-none focus:border-primary [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setQuery("");
            setActive(-1);
            boxRef.current?.querySelector("input")?.focus();
          }}
          className="absolute top-1.5 right-[5.25rem] flex size-11 items-center justify-center rounded-full text-muted-foreground active:bg-secondary"
        >
          <X className="size-5" aria-hidden />
        </button>
      )}
      <button
        type="submit"
        className="absolute top-1.5 right-1.5 h-11 rounded-lg bg-primary px-4 text-base font-semibold text-primary-foreground active:opacity-80"
      >
        Search
      </button>

      {showList && (
        <div className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-2xl border bg-card shadow-xl">
          {results.length === 0 ? (
            <p className="p-4 text-base text-muted-foreground">
              No item found for “{query.trim()}”. Try another spelling.
            </p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Suggestions" className="max-h-[60dvh] overflow-y-auto">
              {results.map((p, i) => (
                <li key={p.slug} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <Link
                    href={`/product/${p.slug}`}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-16 items-center gap-3 border-b px-3 py-2 last:border-b-0 active:bg-secondary ${
                      i === active ? "bg-secondary" : ""
                    }`}
                  >
                    <ProductImage product={p} className="size-12 shrink-0 text-2xl" />
                    <span className="min-w-0 flex-1">
                      <Highlight text={p.name} query={query} />
                      <span className="flex items-baseline gap-2 text-sm text-muted-foreground">
                        {p.name_urdu && (
                          <span lang="ur" dir="rtl" className="truncate">
                            {p.name_urdu}
                          </span>
                        )}
                        <span className="shrink-0">{p.unit_label}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-base font-bold">{formatPrice(p.selling_price)}</span>
                      {!p.in_stock && <span className="block text-xs text-destructive">Out of stock</span>}
                    </span>
                  </Link>
                </li>
              ))}
              <li role="presentation">
                <button
                  type="submit"
                  className="flex h-12 w-full items-center justify-center gap-1 bg-secondary/60 text-base font-semibold text-primary active:bg-secondary"
                >
                  See all results for “{query.trim()}”
                  <ChevronRight className="size-5" aria-hidden />
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </Form>
  );
}

/** Bold the part of the name that matches what was typed. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (at < 0) return <span className="block truncate text-base font-medium">{text}</span>;
  return (
    <span className="block truncate text-base font-medium">
      {text.slice(0, at)}
      <mark className="bg-transparent font-extrabold text-primary">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </span>
  );
}
