-- Supabase Data API(PostgREST)는 public 스키마 테이블을 anon 키로 노출할 수 있다.
-- 앱은 Prisma(테이블 소유자 역할)로만 접근하므로, 정책 없이 RLS만 켜서 anon/authenticated 접근을 모두 막는다.
-- 테이블 소유자는 RLS를 우회하므로 앱 동작은 바뀌지 않는다.
-- 이후 새 테이블을 추가하는 마이그레이션도 같은 ALTER 를 함께 넣을 것.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
