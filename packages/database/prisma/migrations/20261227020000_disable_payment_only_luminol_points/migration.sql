-- Disable legacy payment-only earning at both entry points without modifying historical ledger rows.
-- The old EARN trigger delegates to luminol_points_earn_amount, so direct INSERT also fails.
-- Retain all original functions for reading balances, reservations and historical compensation.
CREATE OR REPLACE FUNCTION luminol_points_earn_amount(p_policy TEXT, p_enrollment TEXT, p_payment TEXT, p_user TEXT)
RETURNS INTEGER LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  RAISE EXCEPTION 'Payment-only points awards disabled; verified attendance required';
END $$;

CREATE OR REPLACE FUNCTION luminol_points_award(p_actor TEXT, p_enrollment TEXT, p_payment TEXT)
RETURNS TEXT LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  PERFORM luminol_points_require_admin(p_actor);
  RAISE EXCEPTION 'Payment-only points awards disabled; verified attendance required';
END $$;
