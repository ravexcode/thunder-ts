import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { useLocation } from "@thunderts/core/client";
import { cx } from "@thunderts/ui";
import { searchIndex } from "../lib/content";
import { searchDocs } from "../lib/search";

/** Docs search. Focus with "/" or Ctrl+K, move with the arrow keys, open with Enter. */
export function SearchBox({ large = false, autoFocus = false }: { large?: boolean; autoFocus?: boolean }) {
  const { route } = useLocation();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hits = useMemo(() => searchDocs(query, searchIndex), [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);

  function go(slug: string) {
    setQuery("");
    setOpen(false);
    input.current?.blur();
    route(`/docs/${slug}`);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && hits[active]) {
      go(hits[active].slug);
    } else if (e.key === "Escape") {
      setOpen(false);
      input.current?.blur();
    }
  }

  return (
    <div class="relative w-full">
      <input
        ref={input}
        type="search"
        aria-expanded={open && hits.length > 0}
        aria-controls="docs-search-results"
        aria-label="Search the docs"
        placeholder={large ? "Search the docs…" : "Search…"}
        value={query}
        onInput={(e) => {
          setQuery(e.currentTarget.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
        class={cx(
          "w-full rounded-full border border-white/10 bg-black/40 pr-12 text-white placeholder:text-ink-500",
          "shadow-[inset_0_2px_6px_rgb(0_0_0/0.5)] transition focus:border-gold-400/60 focus:ring-4 focus:ring-gold-400/15 focus:outline-none",
          large ? "h-12 pl-5 text-sm" : "h-9 pl-4 text-xs",
        )}
      />
      <kbd class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-white/10 px-1.5 font-mono text-[10px] text-ink-400">
        /
      </kbd>
      {open && query && (
        <ul
          id="docs-search-results"
          role="listbox"
          class="glass absolute inset-x-0 top-full z-30 mt-2 max-h-96 overflow-auto rounded-2xl p-2 text-left"
        >
          {hits.length === 0 && <li class="px-3 py-2 text-sm text-ink-400">No results for “{query}”.</li>}
          {hits.map((hit, i) => (
            <li key={hit.slug} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(hit.slug)}
                onMouseEnter={() => setActive(i)}
                class={cx("w-full rounded-xl px-3 py-2 text-left transition", i === active && "bg-white/10")}
              >
                <span class="block text-sm font-medium text-white">{hit.title}</span>
                <span class="line-clamp-1 block text-xs text-ink-400">{hit.snippet}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
