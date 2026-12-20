import { SiteHeader } from "@/components/site-header";
import { POLICY_VERSION, SUPPORT_EMAIL } from "@/lib/product";
export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-shell max-w-3xl space-y-7 py-10 text-sm leading-8">
        <h1 className="text-3xl font-semibold">서비스 이용약관</h1>
        <p>
          시행일: {POLICY_VERSION}. 생일선물은 성인 부모와 보호자가 전통 사주를
          참고해 출산 후보일을 비교하도록 돕는 정보 서비스입니다.
        </p>
        <section>
          <h2 className="text-xl font-semibold">서비스의 성격</h2>
          <p>
            사주 계산에 따른 후보, 해설, 상징 이미지를 제공합니다. 해설과
            그림에는 생성형 AI를 사용하며 오류가 있을 수 있습니다. 사주는
            과학적인 예측, 의료 판단, 특정 미래의 보장이 아닙니다. 출산 방식과
            시점은 산모와 아기의 안전, 의료진의 판단을 우선해 결정해야 합니다.
            그림은 실제 자녀의 얼굴, 성별에 따른 외모, 유전적 특징을 예측하지
            않는 창작물입니다.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold">비회원 이용과 무료 열람</h2>
          <p>
            계정 없이 출산 후보일을 검색할 수 있습니다. 최근 검색 결과는 현재
            브라우저 탭에서 새로고침해도 열 수 있으며, 새로 검색하면 덮어씁니다.
            사주표, 오행, 신살, 용신, 신강과 신약, 대운 해설, 사주 해석 첫 장을
            무료로 제공합니다.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold">오류와 이용 문의</h2>
          <p>
            계산 오류, 결과 접근 문제, 개인정보 관련 문의는{" "}
            <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
            로 보내주세요. 서비스 장애나 변경 사항은 이용자에게 안내하고,
            운영자의 고의 또는 과실에 따른 법적 책임을 부당하게 제한하지
            않습니다.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold">운영 정보</h2>
          <p>
            운영자:{" "}
            {process.env.NEXT_PUBLIC_OPERATOR_NAME || "공개 출시 전 등록 예정"}
          </p>
        </section>
      </main>
    </>
  );
}
