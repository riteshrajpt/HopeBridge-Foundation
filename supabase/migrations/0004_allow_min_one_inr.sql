-- =============================================================================
-- HopeBridge Foundation — Allow ₹1 (100 paise) Minimum Donation
-- Migration: 0004_allow_min_one_inr.sql
-- =============================================================================

ALTER TABLE public.donations
  DROP CONSTRAINT IF EXISTS donations_amount_paise_check;
ALTER TABLE public.donations
  ADD CONSTRAINT donations_amount_paise_check CHECK (amount_paise >= 100);

ALTER TABLE public.recurring_donations
  DROP CONSTRAINT IF EXISTS recurring_donations_amount_paise_check;
ALTER TABLE public.recurring_donations
  ADD CONSTRAINT recurring_donations_amount_paise_check CHECK (amount_paise >= 100);
