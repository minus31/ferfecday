import { POLICY_VERSION } from "./product";

export const GUEST_SEARCH_KEY = `birthdaygift-guest-search:${POLICY_VERSION}`;

export async function serviceRequest<T>(
  action: "search-create" | "report" | "image",
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const endpoint =
    process.env.NEXT_PUBLIC_SERVICE_API_URL || "https://ferfecday.vercel.app/api/service";
  const response = await fetch(endpoint, {
    method: "POST",
    cache: "no-store",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...body, policyVersion: POLICY_VERSION }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(result?.error || "서비스 연결을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  return result as T;
}
