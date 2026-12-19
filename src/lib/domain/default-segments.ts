/**
 * 새 판매자 회사에 처음부터 주는 기본 세그먼트(바이어 유형).
 * 채널 유형(큰 분류)마다 2개씩, 카테고리 선호 문구는 추천 바이어 매칭(segment-match)이 읽는 단어를 담는다.
 * 회사별로 복사되므로 우선순위·메모는 각 회사가 고칠 수 있다. 바이어에게는 노출되지 않는다.
 */
export const DEFAULT_SEGMENTS = [
  { name: "K-뷰티 취급 도매", channelType: "WHOLESALER", priority: "A", categoryPreference: "스킨케어 전반", description: "한국 화장품 취급 이력이 있는 일본 화장품 도매상" },
  { name: "일반 화장품 도매", channelType: "WHOLESALER", priority: "C", categoryPreference: null, description: "K-뷰티 취급 이력이 확인되지 않은 도매상" },
  { name: "한국 화장품 수입 벤더", channelType: "DISTRIBUTOR_TRADER", priority: "A", categoryPreference: "기능성 스킨케어", description: "한국 화장품 수입·유통 이력이 있는 벤더" },
  { name: "전시회·상담회 접점 벤더", channelType: "DISTRIBUTOR_TRADER", priority: "C", categoryPreference: null, description: "전시회·상담회에서 확보한 신규 접점" },
  { name: "버라이어티숍 바이어", channelType: "RETAIL_VARIETY_DRUG", priority: "B", categoryPreference: "트렌드·화제성 제품", description: "버라이어티숍 체인 화장품 바이어" },
  { name: "드럭스토어 바이어", channelType: "RETAIL_VARIETY_DRUG", priority: "B", categoryPreference: "성분·기능성, 가성비", description: "드럭스토어 체인 화장품 바이어" },
  { name: "EC 몰 K-뷰티 셀러", channelType: "EC_PLATFORM", priority: "A", categoryPreference: "리뷰·랭킹 강한 제품", description: "일본 EC 몰에서 K-뷰티를 판매하는 셀러" },
  { name: "SNS·D2C 셀러", channelType: "EC_PLATFORM", priority: "B", categoryPreference: "화제성 제품", description: "SNS 기반 D2C·편집숍 셀러" },
] as const;