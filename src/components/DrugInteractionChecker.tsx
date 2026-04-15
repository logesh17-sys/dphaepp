import { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, CheckCircle, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { Medicine } from '@/types';

interface Interaction {
  pair: [string, string];
  warnings: string[];
}

interface Props {
  medicines: Pick<Medicine, 'name'>[];
}

async function fetchDrugWarnings(drugName: string): Promise<string[]> {
  const clean = drugName.replace(/\s*\d+.*$/, '').trim(); // strip dosage e.g. "500mg"
  try {
    const res = await fetch(
      `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${encodeURIComponent(clean)}"&limit=1`
    );
    if (!res.ok) {
      // try generic name fallback
      const res2 = await fetch(
        `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(clean)}"&limit=1`
      );
      if (!res2.ok) return [];
      const d2 = await res2.json();
      return d2.results?.[0]?.drug_interactions ?? [];
    }
    const d = await res.json();
    return d.results?.[0]?.drug_interactions ?? [];
  } catch {
    return [];
  }
}

export function DrugInteractionChecker({ medicines }: Props) {
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(true);
  const [checked, setChecked] = useState<string>('');

  const check = useCallback(async () => {
    const names = medicines.map((m) => m.name).filter(Boolean);
    if (names.length < 2) { setInteractions([]); return; }

    const key = names.join('|');
    if (key === checked) return;

    setLoading(true);
    const found: Interaction[] = [];

    // Fetch warnings for each drug, then search for mentions of other drugs
    const warningMap: Record<string, string[]> = {};
    await Promise.all(
      names.map(async (n) => {
        warningMap[n] = await fetchDrugWarnings(n);
      })
    );

    // Check each pair
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const a = names[i];
        const b = names[j];
        const bBase = b.replace(/\s*\d+.*$/, '').toLowerCase();
        const aBase = a.replace(/\s*\d+.*$/, '').toLowerCase();

        const relevantFromA = (warningMap[a] || [])
          .filter((w) => w.toLowerCase().includes(bBase))
          .flatMap((w) => w.split(/\.\s+/).filter((s) => s.toLowerCase().includes(bBase)).map((s) => s.trim()))
          .slice(0, 2);

        const relevantFromB = (warningMap[b] || [])
          .filter((w) => w.toLowerCase().includes(aBase))
          .flatMap((w) => w.split(/\.\s+/).filter((s) => s.toLowerCase().includes(aBase)).map((s) => s.trim()))
          .slice(0, 2);

        const combined = [...new Set([...relevantFromA, ...relevantFromB])];
        if (combined.length > 0) {
          found.push({ pair: [a, b], warnings: combined });
        }
      }
    }

    setInteractions(found);
    setChecked(key);
    setLoading(false);
  }, [medicines, checked]);

  useEffect(() => {
    const timer = setTimeout(check, 800); // debounce 800ms
    return () => clearTimeout(timer);
  }, [check]);

  if (medicines.filter((m) => m.name).length < 2) return null;

  return (
    <div
      className={`rounded-lg border text-sm ${
        loading
          ? 'border-border bg-muted/30'
          : interactions.length > 0
          ? 'border-destructive/30 bg-destructive/5'
          : checked
          ? 'border-green-500/30 bg-green-500/5'
          : 'border-border bg-muted/30'
      }`}
    >
      <button
        type="button"
        className="w-full flex items-center gap-3 px-4 py-3 text-left"
        onClick={() => setOpen((o) => !o)}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground shrink-0" />
        ) : interactions.length > 0 ? (
          <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
        ) : (
          <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
        )}
        <span className="font-medium text-foreground flex-1">
          {loading
            ? 'Checking drug interactions via OpenFDA…'
            : interactions.length > 0
            ? `${interactions.length} potential interaction${interactions.length > 1 ? 's' : ''} flagged`
            : checked
            ? 'No known interactions detected'
            : 'Drug Interaction Checker'}
        </span>
        {!loading && (open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />)}
      </button>

      {open && interactions.length > 0 && (
        <div className="px-4 pb-4 space-y-3">
          {interactions.map((int, i) => (
            <div key={i} className="rounded-md bg-destructive/10 border border-destructive/20 p-3">
              <p className="text-xs font-semibold text-destructive mb-1.5">
                ⚠️ {int.pair[0]} + {int.pair[1]}
              </p>
              {int.warnings.map((w, j) => (
                <p key={j} className="text-xs text-foreground/80 leading-relaxed">
                  {w.length > 200 ? w.slice(0, 200) + '…' : w}
                </p>
              ))}
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground">
            Source: OpenFDA drug label database. Always verify with clinical judgment.
          </p>
        </div>
      )}

      {open && !loading && checked && interactions.length === 0 && (
        <div className="px-4 pb-3">
          <p className="text-xs text-muted-foreground">
            No documented interactions found between the listed medicines in the OpenFDA database.
          </p>
        </div>
      )}
    </div>
  );
}
