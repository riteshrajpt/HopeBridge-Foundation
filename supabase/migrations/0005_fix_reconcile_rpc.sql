-- =============================================================================
-- HopeBridge Foundation — Fix PL/pgSQL OUT Parameter Column Ambiguity
-- Migration: 0005_fix_reconcile_rpc.sql
-- =============================================================================

CREATE OR REPLACE FUNCTION public.reconcile_verified_donation(
  p_donation_id UUID,
  p_razorpay_order_id TEXT,
  p_razorpay_payment_id TEXT,
  p_signature_verified BOOLEAN,
  p_method TEXT,
  p_bank_or_vpa_masked TEXT,
  p_gateway_fee_paise BIGINT,
  p_gateway_tax_paise BIGINT,
  p_amount_paise BIGINT,
  p_receipt_number TEXT,
  p_financial_year TEXT,
  p_access_token_hash TEXT,
  p_tax_deduction_eligible BOOLEAN
)
RETURNS TABLE (
  donation_id UUID,
  already_verified BOOLEAN,
  receipt_number TEXT,
  campaign_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_donation RECORD;
  v_order_id UUID;
  v_already BOOLEAN := FALSE;
  v_net_paise BIGINT;
BEGIN
  SELECT * INTO v_donation
  FROM public.donations
  WHERE id = p_donation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Donation not found: %', p_donation_id;
  END IF;

  IF v_donation.amount_paise <> p_amount_paise THEN
    RAISE EXCEPTION 'Payment amount mismatch for donation %: expected %, got %',
      p_donation_id, v_donation.amount_paise, p_amount_paise;
  END IF;

  IF v_donation.status = 'VERIFIED' THEN
    v_already := TRUE;
  END IF;

  SELECT id INTO v_order_id
  FROM public.payment_orders
  WHERE razorpay_order_id = p_razorpay_order_id;

  IF v_order_id IS NOT NULL THEN
    UPDATE public.payment_orders
    SET status = 'PAID'
    WHERE id = v_order_id AND status <> 'PAID';
  END IF;

  v_net_paise := GREATEST(0, p_amount_paise - COALESCE(p_gateway_fee_paise, 0) - COALESCE(p_gateway_tax_paise, 0));

  INSERT INTO public.payments (
    donation_id,
    payment_order_id,
    razorpay_payment_id,
    razorpay_signature_verified,
    method,
    bank_or_vpa_masked,
    gateway_fee_paise,
    gateway_tax_paise,
    net_amount_paise,
    status,
    raw_status_verified_at
  )
  VALUES (
    p_donation_id,
    v_order_id,
    p_razorpay_payment_id,
    p_signature_verified,
    p_method,
    p_bank_or_vpa_masked,
    COALESCE(p_gateway_fee_paise, 0),
    COALESCE(p_gateway_tax_paise, 0),
    v_net_paise,
    'CAPTURED',
    NOW()
  )
  ON CONFLICT (razorpay_payment_id) DO UPDATE
  SET
    razorpay_signature_verified = EXCLUDED.razorpay_signature_verified OR public.payments.razorpay_signature_verified,
    method = COALESCE(EXCLUDED.method, public.payments.method),
    gateway_fee_paise = GREATEST(EXCLUDED.gateway_fee_paise, public.payments.gateway_fee_paise),
    gateway_tax_paise = GREATEST(EXCLUDED.gateway_tax_paise, public.payments.gateway_tax_paise),
    net_amount_paise = EXCLUDED.net_amount_paise,
    status = 'CAPTURED',
    raw_status_verified_at = NOW();

  IF NOT v_already THEN
    UPDATE public.donations
    SET status = 'VERIFIED',
        verified_at = NOW()
    WHERE id = p_donation_id;

    IF v_donation.campaign_id IS NOT NULL THEN
      UPDATE public.campaigns
      SET verified_raised_paise = verified_raised_paise + v_donation.amount_paise,
          verified_donor_count = verified_donor_count + 1
      WHERE id = v_donation.campaign_id;
    END IF;
  END IF;

  INSERT INTO public.receipts (
    donation_id,
    receipt_number,
    financial_year,
    receipt_type,
    access_token_hash,
    tax_deduction_eligible
  )
  VALUES (
    p_donation_id,
    p_receipt_number,
    p_financial_year,
    CASE WHEN p_tax_deduction_eligible THEN '80G_CERTIFICATE' ELSE 'ACKNOWLEDGMENT' END,
    p_access_token_hash,
    p_tax_deduction_eligible
  )
  ON CONFLICT (donation_id) DO NOTHING;

  RETURN QUERY
  SELECT
    p_donation_id,
    v_already,
    (SELECT r.receipt_number FROM public.receipts r WHERE r.donation_id = p_donation_id LIMIT 1),
    v_donation.campaign_id;
END;
$$;
