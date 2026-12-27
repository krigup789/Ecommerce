-- ============================================================
-- Supabase Storage Buckets & Access Policies
-- Run in Supabase SQL Editor after 01_rls_policies.sql
-- ============================================================

-- Public-read storefront asset buckets (admin-write only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
  ('category-images', 'category-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
  ('collection-images', 'collection-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
  ('brand-logos', 'brand-logos', true, 2097152, ARRAY['image/jpeg','image/png','image/webp']),
  ('homepage-banners', 'homepage-banners', true, 8388608, ARRAY['image/jpeg','image/png','image/webp']),
  -- Private buckets (owner or admin only)
  ('profile-images', 'profile-images', false, 3145728, ARRAY['image/jpeg','image/png','image/webp']),
  ('custom-design-references', 'custom-design-references', false, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Public read on storefront asset buckets
CREATE POLICY "public_read_store_assets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'category-images', 'collection-images', 'brand-logos', 'homepage-banners'));

-- Admin write/update/delete on storefront asset buckets
CREATE POLICY "admin_write_store_assets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('product-images', 'category-images', 'collection-images', 'brand-logos', 'homepage-banners')
    AND public.is_admin()
  );

CREATE POLICY "admin_update_store_assets"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('product-images', 'category-images', 'collection-images', 'brand-logos', 'homepage-banners')
    AND public.is_admin()
  );

CREATE POLICY "admin_delete_store_assets"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('product-images', 'category-images', 'collection-images', 'brand-logos', 'homepage-banners')
    AND public.is_admin()
  );

-- Private buckets: folder-prefix scoped to auth.uid() or admin
CREATE POLICY "owner_read_private_uploads"
  ON storage.objects FOR SELECT
  USING (
    bucket_id IN ('profile-images', 'custom-design-references')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

CREATE POLICY "owner_insert_private_uploads"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('profile-images', 'custom-design-references')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

CREATE POLICY "owner_delete_private_uploads"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('profile-images', 'custom-design-references')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );
