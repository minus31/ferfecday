# 생일선물, BirthdayGift

출산 후보 기간의 사주를 비교하고, 아이의 기질과 생애 가능성을 살펴보는 서비스입니다. 출산 일정은 의료진의 판단이 우선입니다.

## 제품 흐름

1. 과거를 포함한 2~7일의 날짜 범위, 성별, 출산 지역을 선택합니다.
2. 약관과 개인정보 안내를 확인하면 가입 없이 Top 10을 조회할 수 있습니다. 최근 결과는 현재 탭에 저장돼 새로고침해도 남습니다.
3. 상세 보고서에서 사주표, 오행, 신살과 길성, 용신, 신강과 신약, 전체 대운, 12개 주제 해설을 무료로 봅니다.

## 개발과 검증

Node.js 24 이상이 필요합니다. `.env.example`을 참고해 `.env.local`을 구성합니다.

```sh
npm ci
npm run dev
npm run verify
npx playwright install chromium
npm run test:e2e
npm run build
npm run check:launch
```

웹은 Next.js 정적 export를 사용하며 Vercel의 `api/service.ts`가 검색, 보고서, 공용 삽화를 처리합니다. Supabase는 호출량 제한, 삽화 캐시와 생성 잠금에 사용합니다. 브라우저에는 Supabase 서버 키와 OpenAI 키가 포함되지 않습니다.

Playwright는 로컬 테스트 저장소에서 비회원 검색과 상세 페이지를 확인합니다. PGlite 기반 SQL 검증은 마이그레이션 권한과 잠금을 확인합니다. [출시 점검 절차](docs/LAUNCH.md)에 운영 연결, 정책, Vercel 확인 항목을 정리했습니다.
