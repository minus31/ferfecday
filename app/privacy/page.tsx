import { SiteHeader } from "@/components/site-header";
import { POLICY_VERSION, SUPPORT_EMAIL } from "@/lib/product";
export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-shell max-w-3xl space-y-8 py-10 text-sm leading-8">
        <h1 className="text-3xl font-semibold">개인정보처리방침</h1>
        <p>
          버전 {POLICY_VERSION}. 생일선물 비회원 검색에서 처리하는 정보와
          이용자가 권리를 행사하는 방법을 안내합니다.
        </p>
        <section>
          <h2 className="text-xl font-semibold">1. 처리 항목, 목적과 보유기간</h2>
          <p>
            출산 후보 기간, 선택한 성별과 지역을 길일 계산과 해설 생성에 사용합니다.
            현재 검색 조건과 결과는 브라우저 탭의 세션 저장소에 보관되며 새 검색으로
            덮어쓰거나 브라우저의 사이트 데이터 삭제 기능으로 지울 수 있습니다.
            서비스 데이터베이스에는 비회원 검색 조건과 결과를 보관하지 않습니다.
          </p>
          <p>
            접속 IP와 서비스 이용 로그는 인프라의 운영 및 보안 기능에서 처리될 수
            있습니다. API 호출량을 제한하기 위해 IP에서 만든 해시값과 호출 횟수를
            만료 시각과 함께 저장합니다. 해당 집계는 최대 24시간 동안 적용되고
            만료된 집계는 후속 요청에서 정리합니다. 플랫폼 로그와 백업에
            관한 제공자별 조건은 아래에 안내합니다.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold">2. 개인정보 처리 위탁</h2>
          <p>
            Vercel은 웹사이트와 API를 운영합니다. Supabase는 호출량 집계와 일주, 성별에 따른 공용
            삽화를 저장합니다. OpenAI는 계산된 사주 구성과 생애 시기 정보를 받아
            해설을 만듭니다. 공용 삽화에 필요한 경우 일주를 나타내는 상징과 기질,
            선택한 성별을 사용해 이미지를 생성합니다.
            실제 아이의 사진은 수집하지 않습니다. 배포 설정에 따라 AI 요청은
            Vercel AI Gateway를 경유할 수 있습니다.
          </p>
        </section>
        <section id="overseas">
          <h2 className="text-xl font-semibold">3. 개인정보 국외이전 안내와 동의</h2>
          <p>
            검색 전에 아래 제공자와 처리 방식을 안내하고 별도 동의를 받습니다.
            동의를 거부하면 검색을 시작할 수 없습니다. 문의와 동의 철회는
            {SUPPORT_EMAIL}로 요청할 수 있습니다.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left text-xs leading-6">
              <caption className="mb-3 text-left">
                서비스 제공자별 처리 항목과 보유 조건
              </caption>
              <thead>
                <tr>
                  {[
                    "받는 자와 연락처",
                    "국가",
                    "항목, 목적",
                    "시점, 방법, 보유기간",
                  ].map((item) => (
                    <th className="border p-3" key={item}>
                      {item}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border p-3">
                    Supabase Inc.
                    <br />
                    <a
                      className="underline"
                      href="https://supabase.com/privacy"
                    >
                      개인정보 문의 채널
                    </a>
                  </td>
                  <td className="border p-3">
                    {process.env.NEXT_PUBLIC_SUPABASE_COUNTRY ||
                      "대한민국 서울"}
                     (데이터베이스 저장 지역). 지원 업무의 처리 지역은 제공자의 개인정보 정책에 따릅니다.
                  </td>
                  <td className="border p-3">
                    호출량 집계용 IP 해시, 호출 횟수, 만료 시각. 공용 삽화 저장
                  </td>
                  <td className="border p-3">
                    API 호출 시 암호화 통신. 만료된 집계는 후속 요청에서 정리합니다. 백업이 적용되는 경우 Supabase의 요금제 및 백업 설정에 따라 보유됩니다.
                  </td>
                </tr>
                <tr>
                  <td className="border p-3">
                    Vercel Inc.
                    <br />
                    <a
                      className="underline"
                      href="https://vercel.com/legal/privacy-policy"
                    >
                      개인정보 문의 채널
                    </a>
                  </td>
                  <td className="border p-3">
                    미국 (검색 API 실행 지역). 웹 요청은 Vercel의 글로벌 네트워크를 거칠 수 있습니다.
                  </td>
                  <td className="border p-3">
                    요청 처리에 필요한 검색 정보와 접속 정보. 서비스
                    운영과 보안 목적
                  </td>
                  <td className="border p-3">
                    접속과 API 요청 시 암호화 통신. Vercel의 런타임 로그는 요금제와
                    설정에 따라 최대 30일 보유될 수 있습니다.
                  </td>
                </tr>
                <tr>
                  <td className="border p-3">
                    OpenAI, L.L.C.
                    <br />
                    <a
                      className="underline"
                      href="https://openai.com/policies/privacy-policy/"
                    >
                      개인정보 문의 채널
                    </a>
                  </td>
                  <td className="border p-3">
                    미국 등 OpenAI의 API 데이터 처리 지역
                  </td>
                  <td className="border p-3">
                    해설 생성에는 계산된 사주와 시기 정보, 공용 삽화 생성에는 일주를 나타내는 상징과 기질, 선택한 성별을 사용합니다.
                  </td>
                  <td className="border p-3">
                    해설 및 삽화 요청 시 암호화 API 통신. 해설 응답 저장 옵션은 비활성화하며,
                    악용 방지 로그는 기본 정책상 최대 30일 보관될 수 있음
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="text-xl font-semibold">4. 정보주체의 권리와 삭제</h2>
          <p>
            기존 계정으로 이용할 때 저장한 기록에 대한 열람, 정정 및 삭제 요청과
            비회원 이용 관련 문의는 {SUPPORT_EMAIL}로 보내 주세요. 본인 확인에
            비밀번호를 사용하지 않습니다.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold">5. 안전조치와 접근권한</h2>
          <p>
            암호화 통신과 서버 권한 분리로 정보를 보호합니다. 공용 기기에서는
            사용 후 탭을 닫고 필요하면 사이트 데이터를 지워 주세요. 카메라, 연락처,
            사진, 기기 위치 권한은 요청하지 않습니다. 출산 지역은 직접 선택하며,
            광고나 마케팅 목적의 개인정보는 수집하지 않습니다.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold">
            6. 개인정보 보호책임자와 고충처리
          </h2>
          <p>
            운영자:{" "}
            {process.env.NEXT_PUBLIC_OPERATOR_NAME || "공개 출시 전 등록 예정"}
            <br />
            개인정보 보호책임자:{" "}
            {process.env.NEXT_PUBLIC_PRIVACY_OFFICER ||
              "공개 출시 전 실제 담당자 또는 부서 등록 예정"}
            <br />
            연락처:{" "}
            <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </p>
          <p>
            개인정보 침해 상담은 개인정보침해신고센터(국번 없이 118), 분쟁조정은
            개인정보분쟁조정위원회(1833-6972)를 이용할 수 있습니다. 방침이
            변경되면 서비스 내에서 변경 내용과 시행일을 안내합니다.
          </p>
        </section>
      </main>
    </>
  );
}
