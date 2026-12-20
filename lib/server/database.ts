import { createClient, type SupabaseClient } from "@supabase/supabase-js";
export interface Database {
  acquire(key: string, seconds: number): Promise<string | null>;
  release(key: string, token: string): Promise<void>;
  rateLimit(key: string, limit: number, seconds: number): Promise<boolean>;
  getImage(key: string): Promise<string | null>;
  saveImage(key: string, bytes: Uint8Array): Promise<string>;
}

let admin: SupabaseClient | undefined;
export function getAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("서비스 저장소 연결을 준비 중입니다.");
  admin ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return admin;
}
function checked<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw new Error("저장소 요청을 완료하지 못했습니다.");
  return result.data;
}

export function createDatabase(): Database {
  const db = getAdmin();
  return {
    async acquire(key, seconds) {
      return checked(
        await db.rpc("birthdaygift_acquire", {
          lock_key: key,
          ttl_seconds: seconds,
        }),
      );
    },
    async release(key, token) {
      checked(
        await db.rpc("birthdaygift_release", {
          lock_key: key,
          lock_token: token,
        }),
      );
    },
    async rateLimit(key, limit, seconds) {
      return checked(
        await db.rpc("birthdaygift_rate_limit", {
          bucket_key: key,
          max_calls: limit,
          window_seconds: seconds,
        }),
      );
    },
    async getImage(key) {
      const row = checked(
        await db
          .from("birthdaygift_images")
          .select("url")
          .eq("id", key)
          .maybeSingle(),
      );
      return row?.url || null;
    },
    async saveImage(key, bytes) {
      const path = `${key}.png`;
      checked(
        await db.storage.from("day-pillar-images").upload(path, bytes, {
          contentType: "image/png",
          upsert: true,
          cacheControl: "31536000",
        }),
      );
      const url = db.storage.from("day-pillar-images").getPublicUrl(path)
        .data.publicUrl;
      checked(await db.from("birthdaygift_images").upsert({ id: key, url }));
      return url;
    },
  };
}
