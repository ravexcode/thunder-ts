import type { Endpoints } from "@thunderts/api";

/** Typed against apps/api/src/api/endpoints.ts. */
const { api, useApi } = createApi<Endpoints>();

interface Stats {
  requests: number;
  failed: number;
  /** Sum of every successful round trip, for the average. */
  totalMs: number;
  lastMs?: number;
  fastestMs?: number;
  slowestMs?: number;
}

const empty: Stats = { requests: 0, failed: 0, totalMs: 0 };

const ms = (value?: number) => (value === undefined ? "–" : `${value.toFixed(1)} ms`);

export default function Home() {
  const saved = useApi("GET /clicks");
  const [stats, setStats] = useState<Stats>(empty);
  const [serverTotal, setServerTotal] = useState<number>();
  const [pending, setPending] = useState(0);

  async function click() {
    setPending((n) => n + 1);
    const start = performance.now();
    try {
      const { total } = await api("POST /clicks");
      const elapsed = performance.now() - start;
      setServerTotal(total);
      setStats((s) => ({
        requests: s.requests + 1,
        failed: s.failed,
        totalMs: s.totalMs + elapsed,
        lastMs: elapsed,
        fastestMs: Math.min(s.fastestMs ?? elapsed, elapsed),
        slowestMs: Math.max(s.slowestMs ?? elapsed, elapsed),
      }));
    } catch {
      setStats((s) => ({ ...s, requests: s.requests + 1, failed: s.failed + 1 }));
    } finally {
      setPending((n) => n - 1);
    }
  }

  const succeeded = stats.requests - stats.failed;
  const average = succeeded > 0 ? stats.totalMs / succeeded : undefined;
  const total = serverTotal ?? saved.data?.total;

  return (
    <div class="relative flex min-h-screen flex-col items-center justify-center gap-10 px-6 py-16">
      <Backdrop />

      <header class="space-y-3 text-center">
        <Badge>⚡ ThunderTS</Badge>
        <h1 class="text-silver text-5xl font-bold sm:text-6xl">
          Click. <span class="text-gold-gradient">Measure.</span>
        </h1>
        <p class="text-ink-300">Every click is a request to the API. Watch the round trip time.</p>
      </header>

      <Button size="lg" onClick={() => void click()} aria-label="Send a click to the API">
        {pending > 0 ? <Spinner /> : "⚡"} Click me
      </Button>

      <Card class="grid w-full max-w-2xl grid-cols-2 gap-6 sm:grid-cols-3">
        <Stat label="Requests" value={String(stats.requests)} />
        <Stat label="Last" value={ms(stats.lastMs)} />
        <Stat label="Average" value={ms(average)} />
        <Stat label="Fastest" value={ms(stats.fastestMs)} />
        <Stat label="Slowest" value={ms(stats.slowestMs)} />
        <Stat label="Failed" value={String(stats.failed)} />
      </Card>

      <p class="text-sm text-ink-400">
        Clicks saved in the database: <span class="text-gold-200">{total ?? "–"}</span>
        {stats.requests > 0 && (
          <button class="ml-3 text-ink-500 underline hover:text-white" onClick={() => setStats(empty)}>
            Reset stats
          </button>
        )}
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div class="space-y-1 text-center">
      <p class="text-xs tracking-[0.2em] text-ink-400 uppercase">{label}</p>
      <p class="font-mono text-2xl text-white" aria-label={label}>
        {value}
      </p>
    </div>
  );
}
