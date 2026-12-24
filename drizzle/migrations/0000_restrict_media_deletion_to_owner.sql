ALTER POLICY "Public delete media" ON storage.objects
  TO authenticated
  USING (bucket_id = 'media' AND owner_id = (select auth.uid()::text));