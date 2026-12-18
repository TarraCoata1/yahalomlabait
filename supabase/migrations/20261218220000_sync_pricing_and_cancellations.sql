-- Sync pricing rules with src/data/pricing.ts (TarraCoata v1.2 SSOT):
-- 1. Insured shipping: ₪59, free at >= ₪1,800 (previously > 1800).
-- 2. Custom print studio prep & digital proof surcharge: +₪900 VAT-inclusive.
-- 3. Israeli Consumer Protection Law: cancellation_requests table (admin-readable,
--    writes performed exclusively via validated server endpoint using service role).
-- 4. NOTE: `public.place_order` remains REVOKED from PUBLIC/anon! Guest checkout
--    runs through the validated TanStack Start server route `/api/guest-checkout`.

CREATE OR REPLACE FUNCTION app_private.custom_surcharge()
RETURNS integer
LANGUAGE sql IMMUTABLE
AS $$ SELECT 900; $$;

CREATE OR REPLACE FUNCTION public.place_order(
  _items jsonb,
  _customer jsonb,
  _payment_method text,
  _payment_meta jsonb,
  _fulfillment text,
  _shipping_address jsonb,
  _notes text
)
RETURNS TABLE(order_id uuid, order_number bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_item jsonb;
  v_product_id text;
  v_orientation text;
  v_size_id text;
  v_size_label text;
  v_with_inst boolean;
  v_qty integer;
  v_is_custom boolean;
  v_unit integer;
  v_inst integer;
  v_subtotal integer := 0;
  v_inst_total integer := 0;
  v_shipping integer := 0;
  v_total integer := 0;
  v_order_id uuid;
  v_order_number bigint;
  v_expected_orient text;
BEGIN
  IF _items IS NULL OR jsonb_typeof(_items) <> 'array' OR jsonb_array_length(_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  IF _fulfillment NOT IN ('shipping', 'pickup') THEN
    RAISE EXCEPTION 'Invalid fulfillment method: %', _fulfillment;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(_items) LOOP
    v_product_id := COALESCE(v_item->>'product_id', '');
    v_size_id := COALESCE(v_item->>'size_id', '');
    v_orientation := COALESCE(v_item->>'orientation', '');
    v_with_inst := COALESCE((v_item->>'with_installation')::boolean, false);
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::integer, 1));
    v_is_custom := v_product_id LIKE 'custom-print-%';

    v_expected_orient := app_private.size_orientation(v_size_id);
    IF v_orientation <> '' AND v_orientation <> v_expected_orient THEN
      RAISE EXCEPTION 'Size % does not match orientation %', v_size_id, v_orientation;
    END IF;

    v_unit := app_private.size_price(v_size_id) + CASE WHEN v_is_custom THEN app_private.custom_surcharge() ELSE 0 END;
    IF v_unit IS NULL THEN
      RAISE EXCEPTION 'Unknown size_id: %', v_size_id;
    END IF;

    v_inst := CASE WHEN v_with_inst THEN app_private.installation_fee_for(v_size_id) ELSE 0 END;
    v_subtotal := v_subtotal + (v_unit * v_qty);
    v_inst_total := v_inst_total + (v_inst * v_qty);
  END LOOP;

  -- Free insured shipping at >= ₪1,800 product subtotal (VAT-inclusive).
  IF _fulfillment = 'pickup' THEN
    v_shipping := 0;
  ELSE
    v_shipping := CASE WHEN v_subtotal >= 1800 THEN 0 ELSE 59 END;
  END IF;

  v_total := v_subtotal + v_inst_total + v_shipping;

  INSERT INTO public.orders (
    user_id, customer_name, customer_email, customer_phone,
    payment_method, payment_meta, fulfillment, shipping_address, notes,
    subtotal, shipping_fee, installation_fee, discount, total,
    status, payment_status
  )
  VALUES (
    v_user_id,
    COALESCE(_customer->>'name', ''),
    COALESCE(_customer->>'email', ''),
    COALESCE(_customer->>'phone', ''),
    _payment_method,
    COALESCE(_payment_meta, '{}'::jsonb),
    _fulfillment,
    COALESCE(_shipping_address, '{}'::jsonb),
    COALESCE(_notes, ''),
    v_subtotal, v_shipping, v_inst_total, 0, v_total,
    'new', 'pending'
  )
  RETURNING id, orders.order_number INTO v_order_id, v_order_number;

  FOR v_item IN SELECT * FROM jsonb_array_elements(_items) LOOP
    v_product_id := COALESCE(v_item->>'product_id', '');
    v_size_id := COALESCE(v_item->>'size_id', '');
    v_size_label := COALESCE(v_item->>'size_label', v_size_id);
    v_orientation := COALESCE(NULLIF(v_item->>'orientation', ''), app_private.size_orientation(v_size_id));
    v_with_inst := COALESCE((v_item->>'with_installation')::boolean, false);
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::integer, 1));
    v_is_custom := v_product_id LIKE 'custom-print-%';

    v_unit := app_private.size_price(v_size_id) + CASE WHEN v_is_custom THEN app_private.custom_surcharge() ELSE 0 END;
    v_inst := CASE WHEN v_with_inst THEN app_private.installation_fee_for(v_size_id) ELSE 0 END;

    INSERT INTO public.order_items (
      order_id, product_id, size_id, size_label, with_installation,
      installation_fee, quantity, unit_price, line_total, customization, orientation
    )
    VALUES (
      v_order_id, v_product_id, v_size_id, v_size_label, v_with_inst,
      v_inst, v_qty, v_unit + v_inst, (v_unit + v_inst) * v_qty,
      COALESCE(v_item->'customization', '{}'::jsonb), v_orientation
    );
  END LOOP;

  RETURN QUERY SELECT v_order_id, v_order_number;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(jsonb, jsonb, text, jsonb, text, jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb, jsonb, text, jsonb, text, jsonb, text) TO authenticated;

-- Dedicated cancellation_requests table (Israeli Consumer Protection Law)
CREATE TABLE IF NOT EXISTS public.cancellation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  item_type text NOT NULL CHECK (item_type IN ('standard_catalog', 'custom_print', 'unsure')),
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cancellation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cancellation_requests admin read" ON public.cancellation_requests;
CREATE POLICY "cancellation_requests admin read"
  ON public.cancellation_requests FOR SELECT TO authenticated
  USING (app_private.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "cancellation_requests admin update" ON public.cancellation_requests;
CREATE POLICY "cancellation_requests admin update"
  ON public.cancellation_requests FOR UPDATE TO authenticated
  USING (app_private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (app_private.has_role(auth.uid(), 'admin'::app_role));
