import { POLICY_VERSION, REPORT_STREAM_TYPE, type ReportUpdate, type SearchInput } from "./product";

import { streamLines } from "./stream-lines";

export const GUEST_SEARCH_KEY = `birthdaygift-guest-search:${POLICY_VERSION}`;

function requestService(
  action: "search-create" | "report" | "image",
  body: Record<string, unknown>,
  signal?: AbortSignal,
  accept = "application/json",
) {
  const endpoint =
    process.env.NEXT_PUBLIC_SERVICE_API_URL || "https://ferfecday.vercel.app/api/service";
  return fetch(endpoint, {
    method: "POST",
    cache: "no-store",
    signal,
    headers: { "Content-Type": "application/json", Accept: accept },
    body: JSON.stringify({ action, ...body, policyVersion: POLICY_VERSION }),
  });
}

function serviceError(error?: string) {
  return new Error(error || "서비스 연결을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.");
}

export async function serviceRequest<T>(
  action: "search-create" | "image",
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await requestService(action, body, signal);
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw serviceError(result?.error);
  return result as T;
}

export async function loadReport(
  input: SearchInput,
  candidateId: string,
  update: (value: ReportUpdate) => void,
  signal: AbortSignal,
) {
  const response = await requestService("report", { input, candidateId }, signal, REPORT_STREAM_TYPE);
  if (!response.ok) throw serviceError((await response.json().catch(() => null))?.error);
  if (!response.body || !response.headers.get("Content-Type")?.includes(REPORT_STREAM_TYPE))
    throw serviceError();
  for await (const line of streamLines(response.body)) {
    if (!line) continue;
    const event = JSON.parse(line) as ReportUpdate;
    update(event);
    if (event.type === "done") return;
  }
  throw serviceError();
}
