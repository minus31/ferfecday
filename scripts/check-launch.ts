import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile?.(".env.local");
const required = [
  "SUPABASE_URL",
  "OPENAI_API_KEY",
  "NEXT_PUBLIC_OPERATOR_NAME",
  "NEXT_PUBLIC_PRIVACY_OFFICER",
  "NEXT_PUBLIC_SUPABASE_COUNTRY",
];
const missing = required.filter((key) => !process.env[key]?.trim());
if (!process.env.SUPABASE_SECRET_KEY?.trim() && !process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())
  missing.push("SUPABASE_SECRET_KEY");
if (process.env.PRIVACY_REVIEW_COMPLETE !== "true")
  missing.push("PRIVACY_REVIEW_COMPLETE (위탁, 국가, 보유기간 실제 계약 검토)");

if (missing.length) {
  console.error("공개 출시 전 설정이 필요합니다.\n" + missing.map((key) => `- ${key}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log("기본 출시 설정을 확인했습니다. Vercel에서 비회원 검색, AI, 이미지, 정책 고지를 확인해 주세요.");
}
