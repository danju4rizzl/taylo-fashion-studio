CREATE POLICY "designers upload own files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'designs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "designers read own files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'designs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "designers delete own files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'designs' AND (storage.foldername(name))[1] = auth.uid()::text);