// Runs `next start` in several worker processes that share one port (Node cluster, round-robin).
// One Next process only uses one CPU core; the VPS has 4, shared with other bots, so 3 workers by default.
// Shared state (rate limits, locks) lives in SQLite, never in a worker's memory.
//   WEB_WORKERS=3 PORT=3030 HOST_BIND=127.0.0.1 node server-cluster.mjs
import cluster from "node:cluster";
import { availableParallelism } from "node:os";
import path from "node:path";

const N = Number(process.env.WEB_WORKERS) || Math.max(1, Math.min(3, availableParallelism() - 1));
const PORT = process.env.PORT || "3030";
const HOST = process.env.HOST_BIND || "127.0.0.1";

cluster.schedulingPolicy = cluster.SCHED_RR;
cluster.setupPrimary({
  exec: path.resolve("node_modules/next/dist/bin/next"),
  args: ["start", "-p", PORT, "-H", HOST],
});

let stopping = false;
const fork = () => cluster.fork();
cluster.on("exit", (w, code, signal) => {
  if (stopping) {
    if (!Object.keys(cluster.workers ?? {}).length) process.exit(0);
    return;
  }
  console.error(`worker ${w.process.pid} died (${signal || code}), restarting`);
  setTimeout(fork, 1000);
});
for (let i = 0; i < N; i++) fork();
console.log(`cluster: ${N} Next workers on ${HOST}:${PORT}`);

function stop() {
  if (stopping) return;
  stopping = true;
  for (const w of Object.values(cluster.workers ?? {})) w?.process.kill("SIGTERM");
  setTimeout(() => process.exit(0), 10_000).unref(); // don't hang a restart on a stuck worker
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
