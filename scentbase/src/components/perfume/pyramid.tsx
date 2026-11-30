import type { NormalizedPerfume } from "@/lib/fragrance-data-provider/types";
import { NOT_PROVIDED } from "@/lib/taxonomy";
import Link from "next/link";

const LAYERS = [
  { key: "top", label: "Notes de tête", hint: "les premières minutes" },
  { key: "heart", label: "Notes de cœur", hint: "le caractère, 30 min → 3 h" },
  { key: "base", label: "Notes de fond", hint: "le sillage durable" },
] as const;

export function Pyramid({ notes }: { notes: NormalizedPerfume["notes"] }) {
  const isLinear = !notes.top.length && !notes.heart.length && !notes.base.length;
  if (isLinear) {
    return notes.general.length ? <NoteList notes={notes.general} /> : <p className="text-muted-foreground">{NOT_PROVIDED}</p>;
  }
  return (
    <ol className="space-y-5">
      {LAYERS.map((l, i) => (
        <li key={l.key} className="relative">
          <div className="mb-2 flex items-baseline gap-3">
            <span className="font-serif text-2xl text-gold/70">{["I", "II", "III"][i]}</span>
            <div>
              <h4 className="text-sm font-medium">{l.label}</h4>
              <p className="text-xs text-muted-foreground">{l.hint}</p>
            </div>
          </div>
          {notes[l.key].length ? <NoteList notes={notes[l.key]} /> : <p className="text-sm text-muted-foreground">{NOT_PROVIDED}</p>}
        </li>
      ))}
    </ol>
  );
}

function NoteList({ notes }: { notes: { slug: string; name: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {notes.map((n) => (
        <li key={n.slug}>
          <Link
            href={`/recherche?note=${n.slug}`}
            className="inline-block rounded-full border border-border bg-secondary/50 px-3 py-1 text-sm transition hover:border-gold/60 hover:text-gold"
          >
            {n.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
