# 디자인 주문서 — BazaarLink · K-뷰티 일본 수출 AGENT (Guro 해커톤 ver.)

이 문서는 현재 구현된 화면 디자인의 기준입니다. 새 화면을 만들거나 기존 화면을 고칠 때 이 문서의 토큰·컴포넌트·패턴을 그대로 따르세요.
기능 범위와 데이터 원칙은 [spec.md](spec.md)를 따릅니다.

- **톤:** 밝은 회색 바탕 위에 흰 패널이 떠 있는, 여백이 넉넉하고 차분한 SaaS 홈 화면. 장식보다 숫자와 상태가 먼저 보이게 합니다.
- **스택:** Next.js App Router(`src/app`) · Tailwind CSS v4 · 아이콘 `lucide-react` · 공통 컴포넌트 `src/components/`
- **언어:** UI 문구는 한국어. 일본어는 일본어 초안·일본어 입력값에만 씁니다.

---

## 1. 디자인 원칙

1. **수치가 주인공.** 카드마다 제목 → 한 줄 설명 → 큰 숫자 → 보조 설명 순서로 읽히게 합니다.
2. **데이터를 지어내지 않는다.** 값이 없으면 `0`, `—`, `미입력`, `보완 필요` 중 하나로 표시하고 임의 숫자를 넣지 않습니다. 예시 데이터는 이름 앞에 `[예시]`를 붙입니다.
3. **다음 행동을 하나만 제안.** 빈 상태(Empty State)는 지금 할 일 한 가지와 버튼 하나만 보여줍니다.
4. **색은 의미가 있을 때만.** 기본은 무채색(zinc)이고, 색은 점수 등급·상태·차트·강조 액션에만 씁니다.
5. **실제 발송은 없다(1단계).** 발송·회신 상태는 "수동 기록"임을 화면에서 분명히 합니다.

---

## 2. 디자인 토큰

### 2.1 색상 — 표면

`src/app/globals.css`의 CSS 변수로 정의하고 Tailwind에서 `bg-background`, `bg-panel`로 씁니다. 다크 모드는 `prefers-color-scheme`를 따릅니다.

| 역할 | 변수 / 클래스 | Light | Dark |
| --- | --- | --- | --- |
| 바깥 배경 (사이드바 영역) | `--background` / `bg-background` | `#f7f7f8` | `#0c0c0e` |
| 메인 패널·카드 | `--panel` / `bg-panel` | `#ffffff` | `#18181b` |
| 기본 텍스트 | `--foreground` | `#18181b` | `#ededed` |
| 테두리 | `border-zinc-200` | zinc-200 | `dark:border-zinc-800` |
| 보조 텍스트 | `text-zinc-500` | zinc-500 | zinc-500 |
| 약한 텍스트·아이콘 | `text-zinc-400` | zinc-400 | zinc-400 |

### 2.2 색상 — 의미 색

| 의미 | 색 | 사용처 |
| --- | --- | --- |
| 점수 높음 (70점 이상, "제안 우선") | emerald (배지 `emerald-100/800`, 막대 `emerald-500`) | ScoreBadge, ScoreCard 막대 |
| 점수 중간 (40~69점, "보완 후 제안") | amber (`amber-100/800`, `amber-500`) | 〃 |
| 점수 낮음 (40점 미만, "근거 부족") | zinc (`zinc-200/700`, `zinc-400`) | 〃 |
| 보완 필요·경고 | amber 배경 박스 (`bg-amber-50 text-amber-800`) | 누락 항목, 일본어 초안 한글 경고, DB 미연결 |
| 신규 제안 (후속 액션) | violet (`border-violet-300 text-violet-700`) | "신규 제안 작성" 버튼, 신규 제안 KPI 링크, 신규 제안 진입 안내 |
| 정보·안내 | sky (`bg-sky-50 text-sky-800`) | 재평가·필터 컨텍스트 안내, SKU 링크 |
| 성공 메시지 | `text-emerald-600` | 저장 완료 등 |
| 오류 | `text-red-600`, `bg-red-50 text-red-700` | 검증 오류 |
| 브랜드 포인트 | `bg-violet-600` | 로고 원형 마크 |

회신 상태 글자색: 미입력 `zinc-500` · 미회신 `red-600` · 회신 대기 `amber-600` · 회신 수신 `emerald-600`.
신규 제안 상태 글자색: 필요 `violet-700`(굵게) · 완료 `emerald-600` · 보류·미정 `zinc-500` · 보완 필요 `amber-600`.

### 2.3 색상 — 차트

단일 시리즈 차트는 바이올렛 한 색만 씁니다. dataviz 검증 스크립트로 light(#fff)·dark(#18181b) 표면 모두 PASS를 확인했습니다.

| 변수 | Light | Dark |
| --- | --- | --- |
| `--chart-series` | `#6a4ce2` | `#9887ef` |
| `--chart-grid` | `#ececef` | `#27272a` |
| `--chart-surface` | `#ffffff` | `#18181b` |

시리즈를 2개 이상으로 늘릴 때는 고정 순서의 카테고리 팔레트를 쓰고, 검증 스크립트를 다시 통과시킨 뒤 범례를 붙입니다.

### 2.4 타이포그래피

폰트: Geist → Pretendard → Apple SD Gothic Neo → Malgun Gothic → system-ui (`--font-sans`).

**원칙: 주요 항목(제목·KPI·숫자·표 헤더·항목 이름·현재 메뉴)은 굵게(semibold/bold)·한 단계 크게, 설명·보조 정보는 regular·작게** 해서 한눈에 위계가 보이게 합니다.

| 용도 | 클래스 |
| --- | --- |
| 페이지 제목 | `text-[28px] font-bold tracking-tight` (`PageTitle`) |
| 섹션 제목 (예: "최근 30일") | `text-xl font-bold tracking-tight` |
| 홈 탭 (Summary/기간별) | `text-lg font-semibold` |
| 카드 제목·KPI 라벨·팝업 제목 | `text-base font-semibold` |
| 표 헤더 | `text-xs font-semibold text-zinc-600` (dark `zinc-300`) |
| 표 안 주요 이름 (제품·회사·바이어) | `font-semibold` |
| 좌측 메뉴 | `text-[15px]`, 현재 메뉴 `font-semibold` |
| 카드 부제·설명 | `text-sm text-zinc-500` |
| 본문·표 | `text-sm` |
| 캡션·축 라벨·보조 수치 | `text-xs` / `text-[11px] text-zinc-500` |
| 히어로 숫자 (화면당 1개) | `text-5xl font-bold tracking-tight` |
| 보조 큰 숫자 (차트 카드) | `text-3xl font-bold` |
| KPI 숫자 | `text-3xl font-bold` |
| 점수 카드 총점 | `text-5xl font-bold` |

팝업·드로어는 `createPortal`로 `body`에 렌더링해 트리거(굵은 KPI 숫자 등)의 글꼴 스타일을 물려받지 않게 합니다.

큰 단독 숫자는 기본 비례 숫자를 쓰고, 표·축처럼 세로 정렬이 필요한 숫자에만 `tabular-nums`를 씁니다.

### 2.5 모서리 · 그림자 · 간격

| 요소 | 값 |
| --- | --- |
| 카드·KPI 묶음 | `rounded-2xl` (16px), 그림자 없음 (팝업 레이어만 `shadow-xl`) |
| 메인 패널 | `rounded-xl` + `shadow-sm` |
| 사이드바 메뉴 항목 | `rounded-lg` |
| 버튼(pill)·세그먼트 컨트롤·필터 칩 | `rounded-full` |
| 입력 필드 | `rounded-md` |
| 막대 끝 | `rounded-t-[4px]` (기준선 쪽은 직각) |
| 페이지 여백 | `px-5 md:px-8 py-8` |
| 섹션 간격 | `gap-6` (차트 영역 내부 `gap-4`) |
| 카드 안쪽 여백 | `p-6` (KPI 칸 `p-5`) |
| 카드 제목 ↔ 본문 | `mb-5` |

---

## 3. 레이아웃 (App Shell)

구현: `src/components/app-shell.tsx`, `src/app/layout.tsx`

```
┌──────────────┬─────────────────────────────────────┐
│ ◉ BazaarLink │                                     │
│ K-뷰티 일본…  │  페이지 제목 (h1)                    │
│              │  (페이지 본문, 흰 패널, px-8 py-8)   │
│ ⌂ 홈         │                                     │
│ ✎ 제품 수요 검증│                                     │
│ ⊕ 신규 제안   │                                     │
│ 👥 바이어 관리 │                                     │
│ ──────────── │                                     │
│ « 접기        │                                     │
└──────────────┴─────────────────────────────────────┘
  w-60 (접기 시 w-16)   rounded-xl border shadow-sm, 바깥 여백 8px
```

- **사이드바 (w-60):** 상단에 로고(`public/logo.png` — 보라색 원 + 지구본·상승 화살표, 32px 원형, `next/image` + "BazaarLink" + 부제 2줄 "K-뷰티 일본 수출 AGENT"(zinc-500) / "Guro 해커톤 ver."(violet-600), 모두 `text-[11px]`), 아래에 메뉴 4개. **메뉴는 모두 왼쪽 세로 정렬**합니다.
  - 현재 메뉴: 흰 배경 + `border-zinc-200` + `shadow-sm` + `font-semibold`.
  - 나머지: `text-zinc-600`, hover 시 `bg-zinc-200/50`.
  - 아이콘: lucide `size-4`, `strokeWidth={1.75}` (House, SquarePen, MessageSquarePlus, Users).
- **상단 바 없음:** 메뉴 이름은 각 페이지 제목(h1)과 겹치므로 메인 패널 위에 페이지 이름·토글 바를 두지 않습니다.
- **접기:** 사이드바 하단(구분선 위 `mt-auto`)에 **[« 접기]** 하나만 둡니다. 누르면 아이콘만 남는 w-16 레일(메뉴 아이콘에 `title`·`aria-label`로 이름)이 되고, 버튼은 [»](펼치기)로 바뀝니다. 사이드바를 완전히 숨기는 "닫기"는 없습니다.
- **모바일(<768px):** 패널 맨 위에 햄버거(Menu) 버튼만 있는 h-12 줄 → 왼쪽 드로어. 드로어는 바깥 클릭·메뉴 이동 시 닫힙니다.
- **메뉴 추가 시:** `NAV` 배열에 `href / label / icon / match`를 추가합니다.

---

## 4. 공통 컴포넌트

| 컴포넌트 | 파일 | 용도 · 규칙 |
| --- | --- | --- |
| `PageTitle` | `ui.tsx` | 페이지 제목 + 설명 + 오른쪽 액션 버튼들 |
| `Card` | `ui.tsx` | 모든 박스의 기본. `title`, `subtitle`, `info`(제목 옆 ⓘ 툴팁), `actions`(오른쪽 위) |
| `InfoTip` | `ui.tsx` | ⓘ 아이콘. 지표 정의·계산 기준을 `title` 툴팁으로 설명 |
| `pillPrimary` / `pillSecondary` | `ui.tsx` | 주요 버튼 = 검은 pill, 보조 버튼 = 흰 pill + 테두리. 한 영역에 primary는 1개 |
| `ScoreBadge` | `ui.tsx` | 점수 + 등급 라벨 pill (emerald/amber/zinc) |
| `DbNotice` | `ui.tsx` | DB 미연결 안내 (amber 점선 박스) |
| `ScoreCard` | `score-card.tsx` | 총점 · 카테고리별 막대 · 근거(reasons) · 보완 필요(missing) |
| `SkuScoreDrawer` / `RecentAssessments` / `RecentAssessmentsPopup` | `sku-score-drawer.tsx` | 최근 평가 표 + SKU 클릭 시 오른쪽 드로어(max-w-md, 배경 `bg-black/30`, Esc로 닫기). Popup은 트리거(숫자·"전체 보기")를 감싸 표를 가운데 모달로 띄움 |
| `ActivityCharts` | `activity-charts.tsx` | 기간 세그먼트(7D/30D/90D) + 일별 막대 차트 + 상위 SKU |
| `OutreachSummaryTable` | `outreach-summary-table.tsx` | 제안 현황 표. 상태는 셀 안 select로 바로 변경, 회신·신규 제안 필터 |
| `OutreachRecorder` | `outreach-recorder.tsx` | 평가 상세에서 바이어 선택 → [Gmail로 작성]/[메일 앱으로 작성] → [발송 완료로 기록] 또는 제안 기록 추가 |
| `DraftEditor` | `draft-editor.tsx` | 일본어/한국어 탭, 제목·본문 편집, 버전 선택, 저장·재생성 |
| `CopyButton` | `copy-button.tsx` | 클립보드 복사 + "✓ 복사됨" 2초 피드백 |
| `KeywordRows` | `keyword-rows.tsx` | 검색 키워드 행 추가·삭제 + 행별 [Yahoo! JAPAN 조회] |
| `AssessmentForm` / `BuyerForm` | 각 파일 | 입력 폼. 입력 스타일은 `input-styles.ts`의 `inputCls` 공용 |

### 4.1 자주 쓰는 패턴

- **KPI 스트립:** 카드 하나(`rounded-2xl border`)를 칸으로 나누고 칸 사이에 세로선을 둡니다. 칸 구성: 제목 + ⓘ → 부제(`text-xs`) → 숫자(`text-3xl font-bold`) → 보조 설명(`text-xs`). 반응형 1 → 2(sm) → 4(lg)열.
- **세그먼트 컨트롤:** `rounded-full bg-zinc-100 p-1` 안에 버튼, 선택된 항목은 흰 배경 + `shadow-sm`. `role="radiogroup"`을 씁니다.
- **필터 칩 (바이어 관리):** URL 쿼리(`?channel=&priority=`)로 동작하는 링크 칩. 선택 = 검은 pill, 미선택 = 테두리 pill.
- **표:** 헤더 `text-xs font-semibold text-zinc-600`(thead에 지정), 행 구분 `border-t border-zinc-100`, 넓은 표는 `overflow-x-auto`.
- **안내 박스:** 정보 = sky, 경고·보완 = amber, 신규 제안 컨텍스트 = violet. 모두 `rounded-lg p-3 text-sm`.

---

## 5. 화면별 구성

### 5.1 홈 `/`
위에서 아래 순서:
1. **최상단 탭 줄:** 왼쪽 밑줄 탭 [Summary | 기간별](`text-lg font-semibold`, 활성 = 진한 글자 + 2px 밑줄, 비활성 `zinc-500`). 탭 줄 아래 1px 구분선. 홈에는 액션 버튼을 두지 않습니다(메뉴로 이동). 페이지 제목(h1 "홈")은 `sr-only`. URL `/`(Summary)·`/?tab=period`(기간별)로 공유할 수 있습니다. 상단 배너는 쓰지 않습니다.
2. **Summary 탭:**
   - KPI 스트립: 수요 평가(평균 점수) · 제안 발송 · 회신 완료(미회신 N건) · 신규 제안 필요(대상이 있으면 violet 링크).
   - **수요 평가 숫자를 누르면 최근 평가 팝업 레이어**(가운데 모달, max-w-4xl, 배경 `bg-black/30`, Esc·✕·바깥 클릭으로 닫힘)가 열립니다. 숫자에는 점선 밑줄로 클릭 가능함을 표시합니다. 팝업 표에서 제품(SKU)을 누르면 그 위로 스코어 드로어가 열리고, Esc는 드로어 → 팝업 순으로 닫습니다. 열: 제품 · 브랜드/카테고리 · 총점+막대 · 누락 배지 · 평가 일시.
   - 제안 상황 Summary 표. 카드 오른쪽 위 [회신 확인](violet 외곽선 + MailCheck 아이콘, 결과 문구는 왼쪽에 emerald/red). 자동 기록된 회신은 회신 칸 아래 접이식 "MM/DD 메일 수신"(제목·본문 앞부분·보낸 주소).
3. **기간별 탭:** "최근 N일" + 7D/30D/90D
   - 왼쪽 큰 카드: 수요 평가(일별 평가 건수, 기간 합계를 히어로 숫자로).
   - 오른쪽 위: 상위 SKU(점수순 5개, 얇은 바이올렛 막대).
   - 오른쪽 아래: 제안 기록(일별, 작은 차트).

### 5.2 제품 수요 검증 `/assessments/new`
- 2열: 왼쪽 입력 섹션 카드 5개(제품 정보 · 한국 실적 · 일본 검색 키워드 · 화제성/메리트 · 발신자), 오른쪽 sticky 실시간 점수 미리보기 + 제출 버튼.
- 진입 경로별 상단 안내: 재평가(sky) · 바이어 대상/신규 제안(violet).
- **제품 페이지에서 불러오기** (1. 제품 정보 맨 위, 점선 violet 박스): URL 입력 + [불러오기](violet). 서버가 페이지를 읽어 **규칙 기반**(외부 API·비용 없음)으로 제품명·브랜드(구조화 데이터·메타)·카테고리(제품명 키워드)·주요 성분/핵심 기능(사전 → 일본어 용어)·타겟 연령(본문에 명시된 경우)을 폼에 채웁니다(저장은 사용자가). 주의사항·사용법·시험 대상·다른 제품 비교 문장과 이미지 설명은 근거에서 제외. 일본어 제품명·타겟 니즈는 직접 입력. 결과: 채운 항목(emerald) · 비워 둔 항목(zinc) · 경고(amber) · 접이식 "추출 근거 보기"(원문 인용, 일본어 용어 변환 배지). 바깥 폼 안이므로 `<form>` 대신 div + Enter 처리.
- **Yahoo! JAPAN 조회** (3. 일본 검색 키워드, 각 행 아래): violet 외곽선 소형 버튼. 서버가 search.yahoo.co.jp를 검색해 웹 검색결과 수("約N件")를 **검색량 칸에 자동 기입**(출처 `Yahoo 검색`, 전년비 빈 값, 조회일 = 조회 날짜)하고, 쇼핑 상품 수·조회 시각은 참고로 함께 기록(`SearchKeyword.yahooWebHits/yahooShoppingHits/yahooCheckedAt`). 일본어 제안서에서는 월간 검색수가 아니라 "Yahoo! JAPAN検索結果件数 約N件"으로 따로 표기. 키워드를 바꾸면 Yahoo 값과 Yahoo로 채운 검색량 초기화. "새 탭에서 보기" 링크 제공.
- 필수 항목은 라벨에 `*`. 일본어 초안에 그대로 들어가는 입력란은 힌트로 "일본어 입력 권장"을 안내합니다.

### 5.3 평가 상세 `/assessments/[id]`
- 상단: 카테고리 · 평가일(작게) → 제품명(+일본어명) → 오른쪽 [수치 수정 후 재평가].
- 2열: 왼쪽 ScoreCard + 키워드 합산 표, 오른쪽 DraftEditor + 제안 기록 카드. (`lg:grid-cols-[340px_minmax(0,1fr)]` — 긴 내용이 가로로 넘치지 않게)
- 한국어 초안 = 일본어 발송본의 **줄 단위 번역**(같은 로직으로 생성). 스코어·보완 항목은 넣지 않고 스코어 카드에서 확인. 직접 입력한 문구(성분·기능·메모)는 원문 그대로.
- 메일 작성 패널(제안 기록 카드, 바이어 선택 시 점선 violet 박스): 저장된 최신 일본어 초안 + 바이어 이메일로 Gmail 작성 창(`mail.google.com/mail/?view=cm`) 또는 `mailto:`(Thunderbird·Outlook 등 기본 메일 앱)를 엶. 발송은 메일러에서 사용자가 직접. 남은 【】 플레이스홀더는 amber 경고. 연 뒤 [발송했어요 → 발송 완료로 기록].
- 일본어 초안에 한글 줄이 있으면 amber 경고를 접이식(details)으로 보여줍니다.

### 5.4 신규 제안 `/follow-ups`
신규 제안 필요 목록 → "다른 바이어에게 제안하기"(제품·바이어 선택 후 이동) → (`?productId=`일 때) 해당 SKU의 제안 이력.

### 5.5 바이어 관리 `/buyers`
- PageTitle + 버튼 순서 [+ 수동 바이어 등록(주요)] [CSV 일괄 등록(보조)].
- 채널·우선순위 필터 칩 + 집계("바이어 N명 · 세그먼트 M").
- **리스팅(표) 한 개**, 세그먼트 우선순위 → 채널 → 이름 순. 열: 회사명(+일본어명, 웹사이트 링크) · 세그먼트(우선순위 배지 A emerald / B sky / C zinc + 이름, 아래 채널) · 담당자 · 이메일 · 지역 · 출처 · 제안 N건 · [제안 작성(violet)] [수정]. 빈 값은 회색 `—`. 좁은 화면에서는 표가 가로 스크롤.
- 바이어가 없으면 빈 상태 카드에 같은 두 버튼.

### 5.6 바이어 CSV 일괄 등록 `/buyers/import`
- 카드 3단계: ① 템플릿 준비(열 목록, 세그먼트 이름 칩, [템플릿 CSV 내려받기]) → ② 파일 업로드(점선 드롭 영역) → ③ 미리보기 및 등록.
- 미리보기 표: 행 · 회사명 · 세그먼트 · 담당자 · 이메일 · 상태(신규 등록 emerald / 건너뜀·덮어쓰기 amber / 오류 red + 사유).
- 이미 있는 회사가 있으면 [건너뛰기 | 덮어쓰기] 라디오. 버튼 문구는 "N건 등록", 오류 행은 제외하고 등록합니다.
- 필수: 회사명·세그먼트(이름 일치). 최대 500행, UTF-8/CP949 자동 판별, 한글·영문 헤더 모두 허용.

---

## 6. 상태 표시 규칙

| 상황 | 표시 |
| --- | --- |
| DB 미연결 | `DbNotice` (홈은 탭 아래에 표시 + KPI는 0/—) |
| 로딩 | `LoadingText` "불러오는 중..." (Suspense fallback) |
| 빈 목록 | 회색 안내 문장 + 필요 시 검은 pill CTA 1개 |
| 값 없음 | 숫자 0, 평균 등 계산 불가 `—`, 정보 필드 `미입력`, 근거 누락 `보완 필요` |
| 저장 중 | 버튼 비활성화 + "저장 중..." 등 진행형 문구 |
| 성공/실패 | 버튼 옆 한 줄 메시지 (emerald / red) |

---

## 7. 차트 규칙 (dataviz 기준)

- 막대 두께 최대 24px(`max-w-6`), 위쪽 끝만 4px 라운드, 막대 사이 2px 간격.
- 그리드·축은 1px 실선(`--chart-grid`), 점선 금지. y축 눈금은 정수만 표시합니다.
- 값이 0인 날은 막대를 그리지 않습니다(빈 칸).
- **호버/포커스 툴팁:** 칼럼 전체가 히트 영역. 날짜 + 값을 보여주고 나머지 막대는 흐리게(opacity 0.45) 합니다.
- **표 보기 전환:** 카드 오른쪽 위 아이콘으로 차트 ↔ 표를 바꿉니다(접근성용 대체 뷰).
- 시리즈가 1개면 범례를 두지 않고 카드 제목이 무엇을 그렸는지 말합니다. 이중 y축은 금지입니다.
- 날짜는 한국 시간(KST) 기준으로 집계합니다.

---

## 8. 접근성

- 아이콘만 있는 버튼에는 `aria-label`(예: "메뉴 펼치기", "메뉴 열기", "표로 보기").
- 현재 메뉴 `aria-current="page"`, 드로어 `role="dialog" aria-modal`, 기간 선택 `role="radiogroup"`.
- 색만으로 의미를 전달하지 않습니다: 점수 등급·상태는 항상 텍스트 라벨과 함께 씁니다.
- 차트 막대는 버튼으로 만들어 키보드 포커스와 `aria-label`(날짜 + 값)을 제공합니다.

---

## 9. 구현 시 지켜야 할 기술 규칙

- `next.config.ts`의 `cacheComponents`가 켜져 있습니다.
  - DB를 읽는 컴포넌트는 `await connection()` 후 조회하고 `<Suspense>`로 감쌉니다.
  - `usePathname()` 등 URL을 읽는 클라이언트 컴포넌트도 `<Suspense>` 안에 둡니다(app-shell 참고).
  - 렌더 함수 안에서 `Date.now()` 같은 비순수 호출은 금지입니다(lint 오류). 데이터 함수(`src/lib/assessments.ts`)에서 처리합니다.
- 페이지 제목은 `PageTitle`, 박스는 `Card`, 주요 버튼은 `pillPrimary`를 우선 사용하고 새 스타일을 만들지 않습니다.
- 새 색을 추가해야 하면 이 문서의 의미 색 표에 먼저 추가합니다.
- 완료 기준: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` 통과 + 실제 화면을 열어 겹침·잘림 확인.

---

## 10. 새 화면 체크리스트

- [ ] 사이드바 `NAV`에 추가하고 페이지에 h1 제목이 있는가
- [ ] `PageTitle` → (필터) → `Card` 순서의 구조인가
- [ ] 빈 상태·DB 미연결·로딩 상태가 모두 있는가
- [ ] 값이 없는 곳에 임의 숫자 대신 `0 / — / 미입력 / 보완 필요`를 썼는가
- [ ] 주요 버튼이 한 영역에 1개인가
- [ ] 다크 모드에서 테두리(`dark:border-zinc-800`)·표면(`bg-panel`)이 맞는가
- [ ] 모바일(≈375~600px)에서 넘침 없이 1열로 떨어지는가
