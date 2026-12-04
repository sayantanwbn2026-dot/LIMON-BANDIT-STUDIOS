import { X } from "lucide-react";
import { SORTS } from "@/data/shop";
import { type Filters } from "@/lib/shop-filters";
import { useWords } from "@/cms/hooks";
import { sortLabel } from "@/lib/shop-words";

/**
 * The filter panel, used twice: inline down the side on a desktop, and
 * inside a sheet on a phone.
 *
 * One component for both, because two would drift — a control added to the
 * desktop column and forgotten on the phone is exactly the bug this shape
 * prevents.
 *
 * ---------------------------------------------------------------------
 * WHAT IS NOT IN HERE ANY MORE, AND WHY
 *
 * Four price bands and six size chips were. Eighteen controls stood in
 * front of a catalogue of twenty things — and the cost of reading
 * eighteen options, deciding which narrows the thing you cannot yet name,
 * and pressing it, is higher than the cost of looking at twenty products.
 * Several bands returned one or two items. The size chips sat above CDs,
 * vinyl, posters and enamel pins, none of which come in a medium.
 *
 * Filtering starts to pay somewhere past fifty or a hundred items. Below
 * that it is furniture that asks a question the visitor did not have. The
 * eight category chips, the search field and the sort stay, because each
 * answers something somebody actually arrives wanting.
 *
 * `Filters` still carries `price` and `size` and the catalogue still
 * honours them, so bringing either back is a matter of rendering the
 * control again — nothing downstream was thrown away.
 * --------------------------------------------------------------------- */

export function FilterPanel({
  filters,
  onChange,
}: {
  filters: Filters;
  onChange: (next: Filters) => void;
}) {
  const w = useWords("shop");
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    onChange({ ...filters, [key]: value });

  return (
    <div className="space-y-8">
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={filters.inStock}
          onChange={(e) => set("inStock", e.target.checked)}
          className="h-5 w-5 accent-[color:var(--accent)]"
        />
        <span className="font-ui text-[14px] text-text">{w.filterInStockOnly}</span>
      </label>

      <fieldset>
        <legend className="t-label text-mute">{w.filterSort}</legend>
        <ul className="mt-3 space-y-2">
          {SORTS.map((s) => (
            <li key={s.id}>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="radio"
                  name="shop-sort-panel"
                  checked={filters.sort === s.id}
                  onChange={() => set("sort", s.id)}
                  className="h-4 w-4 accent-[color:var(--accent)]"
                />
                <span className="font-ui text-[14px] text-text">{sortLabel(w, s)}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
    </div>
  );
}

/** What is currently narrowing the grid, and a way to undo each one. */
export function ActiveFilters({
  filters,
  categoryLabel,
  onClearCategory,
  onChange,
  onClearAll,
}: {
  filters: Filters;
  categoryLabel: string | null;
  onClearCategory: () => void;
  onChange: (next: Filters) => void;
  onClearAll: () => void;
}) {
  const w = useWords("shop");
  const chips: { key: string; label: string; clear: () => void }[] = [];

  if (categoryLabel) chips.push({ key: "cat", label: categoryLabel, clear: onClearCategory });
  if (filters.inStock)
    chips.push({
      key: "stock",
      label: w.chipInStock,
      clear: () => onChange({ ...filters, inStock: false }),
    });

  if (chips.length === 0) return null;

  return (
    <ul className="mt-4 flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <li key={c.key}>
          <button
            type="button"
            onClick={c.clear}
            className="flex h-11 items-center gap-2 border border-line-strong px-3 font-ui text-[12px] text-text transition-colors duration-300 hover:border-acid-type"
          >
            {c.label}
            <X size={13} aria-hidden="true" />
            <span className="sr-only">{w.chipRemove}</span>
          </button>
        </li>
      ))}
      {chips.length > 1 ? (
        <li>
          <button
            type="button"
            onClick={onClearAll}
            className="tap h-11 px-2 font-ui text-[12px] text-mute underline decoration-line underline-offset-4 hover:text-text"
          >
            {w.chipClearAll}
          </button>
        </li>
      ) : null}
    </ul>
  );
}
