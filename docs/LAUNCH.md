# 생일선물 비회원 웹 출시 체크리스트

대상은 `fix/public-access` 브랜치의 비회원 웹입니다. 운영 도메인은 `www.balancemindlab.com`입니다.

## 1. 운영자 확인

- [ ] 서비스 운영자명, 개인정보 보호책임자 이름 또는 담당 부서, 문의 메일 `rouf____@naver.com`을 확인합니다. 기존 계정 기록의 열람, 정정, 삭제 요청을 누가 처리하는지도 정합니다.
- [ ] Supabase, Vercel, OpenAI별 실제 처리 국가와 사용 중인 계약 또는 설정을 확인합니다. Supabase DB는 대한민국 서울입니다. 운영 지원 처리 지역, Vercel 요청 로그와 Supabase 백업의 보유기간, OpenAI API 데이터 보유 조건도 확인합니다.
- [ ] 확인한 내용을 전달해 [개인정보처리방침 초안](../app/privacy/page.tsx)에 반영한 뒤 최종 문구를 승인합니다. 검색 전 국외이전 안내와 동의 화면에도 최종 내용이 연결돼야 합니다.

확인 자료는 [Vercel 프로젝트 설정](https://vercel.com/conorkim/ferfecday/settings), [Supabase ServiceAX](https://supabase.com/dashboard/project/zovframdhzaqlcrzjjfi), [OpenAI API 데이터 처리 문서](https://developers.openai.com/api/docs/guides/your-data)에서 볼 수 있습니다.

## 2. Vercel Production 환경 변수 확인

[ferfecday 환경 변수](https://vercel.com/conorkim/ferfecday/settings/environment-variables)에서 **Production** 기준으로 확인합니다. 기존 값이 맞으면 그대로 사용합니다.

| 확인 | 변수 | 값 |
| --- | --- | --- |
| [ ] | `SUPABASE_URL` | `https://zovframdhzaqlcrzjjfi.supabase.co` |
| [ ] | `SUPABASE_SECRET_KEY` | ServiceAX의 서버용 secret 키. 기존 `SUPABASE_SERVICE_ROLE_KEY`도 코드에서 지원합니다. |
| [ ] | `OPENAI_API_KEY` | 운영 OpenAI 프로젝트의 서버용 API 키 |
| [ ] | `NEXT_PUBLIC_OPERATOR_NAME` | 1단계에서 승인한 운영자명 |
| [ ] | `NEXT_PUBLIC_PRIVACY_OFFICER` | 1단계에서 승인한 보호책임자명 또는 담당 부서 |
| [ ] | `NEXT_PUBLIC_SUPABASE_COUNTRY` | `대한민국 서울` |
| [ ] | `PRIVACY_REVIEW_COMPLETE` | 개인정보처리방침을 승인한 뒤 `true` |

비밀 키는 Vercel에서 **Secret**으로 관리하고 채팅에 공유하지 않습니다. 읽을 수 없는 기존 키는 배포 환경의 연결 테스트로 확인합니다. 환경 변수 변경은 다음 배포부터 적용됩니다. [Vercel 환경 변수 문서](https://vercel.com/docs/environment-variables)

## 3. 배포 검증

- [x] 기존 Supabase ServiceAX 복원, SQL 접속, 기존 계정 데이터의 공개 읽기 권한 차단 확인
- [x] 로컬에서 7일 검색과 8일 제한, 데스크톱 및 모바일 흐름, API 번들과 웹 빌드 확인
- [x] 실제 서비스 키로 Supabase와 OpenAI 연결, 비회원 검색, 해설 생성, 삽화 생성 및 저장 확인
- [ ] 승인된 정책 문구 반영 후 `npm run check:launch` 실행
- [ ] 보호된 Vercel Preview에서 해당 빌드의 API로 7일 검색, 8일 거절, 새로고침, 상세 해설과 삽화, 약관과 개인정보처리방침을 확인합니다. `/account`, `/history`, 기존 계정 API도 종료됐는지 확인합니다.
- [ ] 공개 승인 후 신규 버전을 운영에 반영합니다. `www.balancemindlab.com`에서 같은 흐름을 한 차례 더 확인합니다.
