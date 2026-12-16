export const metadata = { title: "개인정보처리방침 — BazaarLink" };

/** 테스트 운영 단계 최소 문안 — 정식 운영 전 법률 검토 필요 */
export default function PrivacyPage() {
  return (
    <>
      <h1>개인정보처리방침</h1>
      <p className="text-zinc-500">시행일: 2026년 12월 · 테스트 운영 단계</p>
      <h2>1. 수집하는 항목</h2>
      <ul>
        <li>가입 시: 이메일, 이름, 회사명, 판매자 유형</li>
        <li>Google 계정으로 가입 시: Google이 제공하는 이메일과 이름(프로필)</li>
        <li>서비스 이용 중 직접 입력한 제품·바이어·제안·견적·발주 정보</li>
        <li>초대 코드 요청: 회사명, 담당자 이름, 이메일, 연락처(선택), 판매자 유형, 문의 내용</li>
        <li>바이어 등록: 회사명, 담당자 이름, 이메일, 전화번호(선택), 업태, 관심 카테고리, 희망 조건</li>
      </ul>
      <h2>2. 이용 목적</h2>
      <ul>
        <li>회원 확인과 로그인, 비밀번호 재설정</li>
        <li>회사별로 데이터를 구분해 본인 회사의 정보만 보여 주기</li>
        <li>서비스 개선을 위한 이용 현황 파악</li>
        <li>초대 코드 회신</li>
        <li>바이어에게 한국 판매자의 상품 제안 메일 발송과 판매자 연결</li>
      </ul>
      <h2>3. 보관과 삭제</h2>
      <p>
        회원 탈퇴를 요청하면 계정과 회사 데이터를 지체 없이 삭제합니다. 접수 정보(초대 코드 요청·바이어 등록)는 접수 후 1년 또는 삭제
        요청 시까지 보관합니다. 탈퇴·열람·정정·삭제는 <a href="mailto:info@bazaarlink.co.kr" className="underline">info@bazaarlink.co.kr</a> 로 요청해 주세요.
      </p>
      <h2>4. 처리 위탁</h2>
      <ul>
        <li>Supabase: 회원 인증과 데이터베이스 보관</li>
        <li>Resend: 가입 인증·비밀번호 재설정 메일 발송</li>
        <li>Vercel: 서비스 호스팅</li>
        <li>Google: Google 계정 로그인(선택한 경우)</li>
        <li>Cloudflare: 자동 입력 방지를 위한 보안 확인(Turnstile)</li>
      </ul>
      <h2>5. 제3자 제공</h2>
      <p>
        바이어 등록 시 제공에 동의한 경우에 한해, BazaarLink가 소개하는 한국 판매자에게 회사명·담당자 이름·이메일·전화번호·업태·관심
        카테고리·희망 조건을 제공합니다. 그 외에는 법령에 따른 경우를 제외하고 제공하지 않습니다.
      </p>

      <section lang="ja" id="ja" className="mt-8 flex scroll-mt-20 flex-col gap-4 border-t border-zinc-200 pt-8 dark:border-zinc-800 [&_h3]:mt-2 [&_h3]:font-semibold">
        <h2>個人情報の取り扱い（バイヤー様向け）</h2>
        <p className="text-zinc-500">施行日：2026年12月・試験運用段階</p>
        <h3>1. 取得する項目</h3>
        <p>会社名、ご担当者名、メールアドレス、電話番号（任意）、業態、関心カテゴリ、ご希望の条件</p>
        <h3>2. 利用目的</h3>
        <ul>
          <li>韓国の販売者による商品提案メールのお届け</li>
          <li>ご関心・ご希望の条件に合う韓国の販売者のご紹介</li>
        </ul>
        <h3>3. 第三者への提供</h3>
        <p>
          ご登録時に同意いただいた場合に限り、BazaarLink が紹介する韓国の販売者へ、会社名・ご担当者名・メールアドレス・電話番号・業態・関心カテゴリ・ご希望の条件を提供します。それ以外は、法令に基づく場合を除き提供しません。
        </p>
        <h3>4. 保管期間</h3>
        <p>ご登録から1年間、または削除のご依頼をいただくまで保管します。</p>
        <h3>5. 委託先</h3>
        <p>Supabase（データ保管）、Vercel（ホスティング）、Cloudflare（セキュリティ確認）</p>
        <h3>6. お問い合わせ</h3>
        <p>開示・訂正・削除のご依頼やお問い合わせは、<a href="mailto:info@bazaarlink.co.kr" className="underline">info@bazaarlink.co.kr</a> までご連絡ください。</p>
      </section>
    </>
  );
}
