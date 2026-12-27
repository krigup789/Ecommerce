-- Non-destructive performance indexes for catalog sorting, account history, and admin order views
CREATE INDEX IF NOT EXISTS "products_status_created_at_idx" ON "products"("status", "created_at");
CREATE INDEX IF NOT EXISTS "products_status_selling_price_idx" ON "products"("status", "selling_price");
CREATE INDEX IF NOT EXISTS "product_variants_product_id_is_active_idx" ON "product_variants"("product_id", "is_active");
CREATE INDEX IF NOT EXISTS "orders_user_id_created_at_idx" ON "orders"("user_id", "created_at");
CREATE INDEX IF NOT EXISTS "orders_order_status_return_status_created_at_idx" ON "orders"("order_status", "return_status", "created_at");
