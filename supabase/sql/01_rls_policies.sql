-- ============================================================
-- Supabase Row Level Security (RLS) Policies
-- Run in Supabase SQL Editor AFTER running Prisma migrations
-- Project: ecommerce (xnkipcsrhtqfxbstbfvk)
-- ============================================================

-- Helper function to check active admin role safely
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = auth.uid()
      AND role = 'ADMIN'::public."UserRole"
      AND is_active = true
  );
$$;

-- Trigger: auto-create customer profile on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, full_name, role, is_active, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    'CUSTOMER'::public."UserRole",
    true,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Trigger: block clients from self-promoting role or changing is_active
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active)
     AND NOT public.is_admin()
     AND current_setting('role', true) = 'authenticated' THEN
    RAISE EXCEPTION 'Forbidden: customers cannot modify role or account status';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_prevent_role_escalation ON public.user_profiles;
CREATE TRIGGER tr_prevent_role_escalation
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- Enable RLS on every public table
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'user_profiles', 'addresses', 'admin_audit_logs',
    'categories', 'subcategories', 'brands', 'products',
    'product_images', 'product_variants', 'collections',
    'collection_products', 'inventory', 'inventory_logs',
    'carts', 'cart_items', 'wishlists', 'wishlist_items',
    'coupons', 'orders', 'order_items', 'payments',
    'reviews', 'banners', 'newsletter_subscribers',
    'site_settings', 'custom_design_requests', 'customer_showcases'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- Public-read catalog policies (published / active only)
CREATE POLICY "public_read_categories" ON public.categories FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "public_read_subcategories" ON public.subcategories FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "public_read_brands" ON public.brands FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "public_read_collections" ON public.collections FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "public_read_collection_products" ON public.collection_products FOR SELECT USING (true);
CREATE POLICY "public_read_banners" ON public.banners FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "public_read_showcases" ON public.customer_showcases FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "public_read_site_settings" ON public.site_settings FOR SELECT USING (true);

CREATE POLICY "public_read_published_products" ON public.products
  FOR SELECT USING (status = 'PUBLISHED'::public."ProductStatus" OR public.is_admin());
CREATE POLICY "public_read_product_images" ON public.product_images FOR SELECT USING (true);
CREATE POLICY "public_read_product_variants" ON public.product_variants FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "public_read_inventory" ON public.inventory FOR SELECT USING (true);

-- Admin full management on catalog & CMS
CREATE POLICY "admin_all_categories" ON public.categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_subcategories" ON public.subcategories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_brands" ON public.brands FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_products" ON public.products FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_product_images" ON public.product_images FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_product_variants" ON public.product_variants FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_collections" ON public.collections FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_collection_products" ON public.collection_products FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_banners" ON public.banners FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_showcases" ON public.customer_showcases FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_all_site_settings" ON public.site_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- User profile isolation
CREATE POLICY "user_select_own_profile" ON public.user_profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "user_update_own_profile" ON public.user_profiles FOR UPDATE USING (auth.uid() = id OR public.is_admin()) WITH CHECK (auth.uid() = id OR public.is_admin());

-- Addresses / Carts / Wishlists (strictly owner-scoped)
CREATE POLICY "user_all_addresses" ON public.addresses FOR ALL USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "user_all_carts" ON public.carts FOR ALL USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "user_all_cart_items" ON public.cart_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()) OR public.is_admin())
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()) OR public.is_admin());
CREATE POLICY "user_all_wishlists" ON public.wishlists FOR ALL USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "user_all_wishlist_items" ON public.wishlist_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid()) OR public.is_admin())
  WITH CHECK (EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid()) OR public.is_admin());

-- Orders & Payments (read own only; writes exclusively via server Prisma/admin)
CREATE POLICY "user_read_own_orders" ON public.orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "user_read_own_order_items" ON public.order_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()) OR public.is_admin());
CREATE POLICY "user_read_own_payments" ON public.payments FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()) OR public.is_admin());

-- Reviews
CREATE POLICY "public_read_approved_reviews" ON public.reviews
  FOR SELECT USING (status = 'APPROVED'::public."ReviewStatus" OR auth.uid() = user_id OR public.is_admin());
CREATE POLICY "auth_insert_review" ON public.reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'PENDING'::public."ReviewStatus");
CREATE POLICY "admin_manage_reviews" ON public.reviews FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Custom design requests
CREATE POLICY "user_read_own_designs" ON public.custom_design_requests FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "user_insert_designs" ON public.custom_design_requests FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "admin_manage_designs" ON public.custom_design_requests FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Admin-only tables
CREATE POLICY "admin_only_coupons" ON public.coupons FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_only_inventory_logs" ON public.inventory_logs FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_only_newsletter" ON public.newsletter_subscribers FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin_only_audit_logs" ON public.admin_audit_logs FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
