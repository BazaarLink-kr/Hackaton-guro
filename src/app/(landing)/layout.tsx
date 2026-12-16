/** 서비스 안내(랜딩): 사이드바 없이 넓은 한 칼럼 */
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh">{children}</div>;
}
