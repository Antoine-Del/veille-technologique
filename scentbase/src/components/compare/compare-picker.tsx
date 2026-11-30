"use client";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Select } from "@/components/ui/input";

export function ComparePicker({ options, selected }: { options: { slug: string; label: string }[]; selected: string[] }) {
  const router = useRouter();
  const go = (list: string[]) => router.push(list.length ? `/comparateur?p=${list.join(",")}` : "/comparateur");
  return (
    <div className="flex flex-wrap items-center gap-2">
      {selected.map((s) => (
        <span key={s} className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-sm">
          {options.find((o) => o.slug === s)?.label ?? s}
          <button onClick={() => go(selected.filter((x) => x !== s))} aria-label={`Retirer ${s}`} className="text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>
        </span>
      ))}
      {selected.length < 4 && (
        <Select aria-label="Ajouter un parfum à comparer" className="w-auto min-w-56 rounded-full" value="" onChange={(e) => e.target.value && go([...selected, e.target.value])}>
          <option value="">+ Ajouter un parfum ({selected.length}/4)</option>
          {options.filter((o) => !selected.includes(o.slug)).map((o) => <option key={o.slug} value={o.slug}>{o.label}</option>)}
        </Select>
      )}
    </div>
  );
}
