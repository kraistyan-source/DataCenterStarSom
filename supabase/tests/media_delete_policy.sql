-- Read-only regression tests against the deployed DELETE policy.
-- Evaluate its actual predicate with synthetic callers and objects; no files change.
WITH policy AS (
  SELECT qual, roles
  FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Public delete media' AND cmd = 'DELETE'
), cases (test_name, caller_role, caller_id, object_owner, object_bucket, expected) AS (
  VALUES
    ('owner can delete', 'authenticated', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'media', true),
    ('other user cannot delete', 'authenticated', '22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 'media', false),
    ('signed-out caller cannot delete', 'anon', NULL, '11111111-1111-4111-8111-111111111111', 'media', false),
    ('ownerless object cannot be deleted', 'authenticated', '11111111-1111-4111-8111-111111111111', NULL, 'media', false),
    ('another bucket is not covered', 'authenticated', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'other', false)
), evaluated AS (
  SELECT test_name, expected,
    caller_role::name = ANY (roles) AND COALESCE(
      ((xpath('/table/row/allowed/text()', query_to_xml(
        format('SELECT (%s) AS allowed FROM (SELECT %L::text AS owner_id, %L::text AS bucket_id) AS object_fixture',
          replace(qual, 'auth.uid()', format('%L::uuid', caller_id)),
          object_owner, object_bucket), false, false, '')))[1]::text)::boolean,
      false) AS actual
  FROM cases CROSS JOIN policy
)
SELECT test_name, actual = expected AS passed FROM evaluated
UNION ALL
SELECT 'exactly one authenticated owner-bound delete policy',
  count(*) = 1 AND bool_and(
    roles = ARRAY['authenticated']::name[]
    AND qual LIKE '%owner_id%auth.uid()%'
    AND qual LIKE '%bucket_id%media%')
FROM pg_policies
WHERE schemaname = 'storage' AND tablename = 'objects'
  AND cmd IN ('DELETE', 'ALL');