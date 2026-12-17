// Every buyer tries to book 1 ticket, all at about the same moment.
import http from "k6/http";
import exec from "k6/execution";
import { Counter } from "k6/metrics";
import { SharedArray } from "k6/data";

const data = JSON.parse(open("./data.json"));
const tokens = new SharedArray("tokens", () => data.tokens);
const BASE_URL = __ENV.BASE_URL || "http://localhost:4001";

const booked = new Counter("booked");
const soldOut = new Counter("sold_out");
const busy = new Counter("busy");
const failed = new Counter("failed");

export const options = {
  scenarios: {
    rush: {
      executor: "shared-iterations",
      vus: Number(__ENV.VUS || 500), // 500 buyers clicking at the same time
      iterations: tokens.length,     // every buyer tries once
      maxDuration: "2m",
    },
  },
};

export default function () {
  const token = tokens[exec.scenario.iterationInTest];
  const res = http.post(
    `${BASE_URL}/orders`,
    JSON.stringify({ ticket_type_id: data.ticketTypeId, quantity: 1 }),
    { headers: { "content-type": "application/json", authorization: `Bearer ${token}` } },
  );

  if (res.status === 201) booked.add(1);
  else if (res.status === 409) soldOut.add(1);
  else if (res.status === 503) busy.add(1);
  else failed.add(1);
}

// Print one JSON line that run.sh can read.
export function handleSummary(summary) {
  const count = (name) => (summary.metrics[name] ? summary.metrics[name].values.count : 0);
  const duration = summary.metrics.http_req_duration.values;

  const result = {
    requests: summary.metrics.http_reqs.values.count,
    booked: count("booked"),
    sold_out: count("sold_out"),
    busy: count("busy"),
    failed: count("failed"),
    p50_ms: Math.round(duration.med),
    p95_ms: Math.round(duration["p(95)"]),
    max_ms: Math.round(duration.max),
  };
  return { stdout: `RESULT ${JSON.stringify(result)}\n` };
}
