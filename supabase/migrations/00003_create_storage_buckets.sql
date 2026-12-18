-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('app-978gse9qsmpt_study_materials', 'app-978gse9qsmpt_study_materials', true, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']::text[]),
  ('app-978gse9qsmpt_payment_receipts', 'app-978gse9qsmpt_payment_receipts', false, 1048576, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[])
ON CONFLICT (id) DO NOTHING;

-- Storage policies for study materials
CREATE POLICY "Authenticated users can upload study materials"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'app-978gse9qsmpt_study_materials');

CREATE POLICY "Users can view their own study materials"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'app-978gse9qsmpt_study_materials');

CREATE POLICY "Users can delete their own study materials"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'app-978gse9qsmpt_study_materials' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies for payment receipts
CREATE POLICY "Authenticated users can upload payment receipts"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'app-978gse9qsmpt_payment_receipts');

CREATE POLICY "Users can view their own receipts"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'app-978gse9qsmpt_payment_receipts' AND 
    (auth.uid()::text = (storage.foldername(name))[1] OR 
     EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'::user_role))
  );

CREATE POLICY "Admins can view all receipts"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'app-978gse9qsmpt_payment_receipts' AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'::user_role)
  );