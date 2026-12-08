-- =============================================================================
-- HopeBridge Foundation — Initial PostgreSQL / Supabase Schema
-- Migration: 0001_initial_schema.sql
-- All monetary amounts are stored in integer paise (1 INR = 100 paise).
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Roles & User Profiles (Linked to Supabase auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (
    name IN (
      'SUPER_ADMIN',
      'FINANCE_ADMIN',
      'CAMPAIGN_MANAGER',
      'VOLUNTEER_COORDINATOR',
      'AUDITOR',
      'DONOR'
    )
  ),
  description TEXT NOT NULL,
  permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  role_id UUID REFERENCES public.roles(id) ON DELETE SET NULL,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi')),
  communication_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  deletion_requested_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. Organization & India-Specific Compliance Credentials
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT 'HopeBridge Foundation',
  registration_number TEXT,
  organization_type TEXT,
  pan_number TEXT,
  registered_address TEXT,
  city TEXT,
  state TEXT,
  pincode TEXT,
  authorized_representative TEXT,
  email TEXT,
  phone TEXT,
  whatsapp_number TEXT,
  website_url TEXT,
  mission TEXT,
  vision TEXT,
  darpan_id TEXT,
  fcra_number TEXT,
  fcra_valid_until DATE,
  section_12a_number TEXT,
  section_80g_number TEXT,
  section_80g_valid_until DATE,
  tax_deduction_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  foreign_donations_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  merchant_verified BOOLEAN NOT NULL DEFAULT FALSE,
  compliance_verified BOOLEAN NOT NULL DEFAULT FALSE,
  admin_fee_policy TEXT NOT NULL DEFAULT '100% of restricted campaign donations are allocated to the selected cause; standard payment gateway charges (typically ~2% + GST) are transparently recorded in financial reports.',
  last_financial_update TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.organization_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  credential_type TEXT NOT NULL CHECK (
    credential_type IN (
      'NGO_DARPAN',
      'SECTION_12A',
      'SECTION_80G',
      'FCRA',
      'TRUST_DEED',
      'SOCIETY_REG',
      'SECTION_8',
      'PAN',
      'CSR_1'
    )
  ),
  registration_number TEXT,
  issuing_authority TEXT,
  issued_on DATE,
  valid_until DATE,
  document_storage_path TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (
    verification_status IN ('UNVERIFIED', 'PENDING_REVIEW', 'VERIFIED', 'EXPIRED')
  ),
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. Causes, Campaigns, Updates, Documents & Budgets
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.causes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  title_hi TEXT,
  description TEXT NOT NULL,
  description_hi TEXT,
  icon_name TEXT NOT NULL DEFAULT 'HeartHandshake',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  title_hi TEXT,
  subtitle TEXT,
  cause_id UUID REFERENCES public.causes(id) ON DELETE SET NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  beneficiary_summary TEXT,
  location TEXT,
  cover_image_url TEXT,
  image_is_illustrative BOOLEAN NOT NULL DEFAULT TRUE,
  gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  goal_amount_paise BIGINT NOT NULL CHECK (goal_amount_paise > 0),
  verified_raised_paise BIGINT NOT NULL DEFAULT 0 CHECK (verified_raised_paise >= 0),
  verified_donor_count INTEGER NOT NULL DEFAULT 0 CHECK (verified_donor_count >= 0),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
    status IN ('DRAFT', 'PENDING_VERIFICATION', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED')
  ),
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (
    verification_status IN ('UNVERIFIED', 'VERIFIED')
  ),
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  allow_recurring BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  completion_report_summary TEXT,
  completion_report_url TEXT,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.campaign_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  image_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.campaign_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  document_type TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  is_redacted BOOLEAN NOT NULL DEFAULT TRUE,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.campaign_budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  allocated_paise BIGINT NOT NULL CHECK (allocated_paise >= 0),
  utilized_paise BIGINT NOT NULL DEFAULT 0 CHECK (utilized_paise >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. Donors, Donations, Razorpay Payment Orders, Payments, Webhooks, Refunds
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.donors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  citizenship_country TEXT NOT NULL DEFAULT 'IN',
  is_indian_citizen BOOLEAN NOT NULL DEFAULT TRUE,
  source_of_funds_declared TEXT,
  pan_masked TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  pincode TEXT,
  communication_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_reference TEXT NOT NULL UNIQUE,
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  donor_id UUID NOT NULL REFERENCES public.donors(id) ON DELETE RESTRICT,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  fund_type TEXT NOT NULL DEFAULT 'CAMPAIGN' CHECK (fund_type IN ('CAMPAIGN', 'GENERAL_FUND')),
  frequency TEXT NOT NULL DEFAULT 'ONE_TIME' CHECK (frequency IN ('ONE_TIME', 'MONTHLY')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 100),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (
    status IN ('PENDING', 'AUTHORIZED', 'VERIFIED', 'FAILED', 'REFUNDED', 'DISPUTED')
  ),
  is_anonymous_public BOOLEAN NOT NULL DEFAULT FALSE,
  message TEXT,
  privacy_consent_at TIMESTAMPTZ NOT NULL,
  marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  is_foreign_source BOOLEAN NOT NULL DEFAULT FALSE,
  eligibility_checked BOOLEAN NOT NULL DEFAULT FALSE,
  admin_fee_policy_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payment_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  razorpay_order_id TEXT NOT NULL UNIQUE,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'CREATED' CHECK (
    status IN ('CREATED', 'ATTEMPTED', 'PAID', 'EXPIRED', 'FAILED')
  ),
  payment_mode TEXT NOT NULL DEFAULT 'test' CHECK (payment_mode IN ('test', 'live')),
  notes JSONB NOT NULL DEFAULT '{}'::jsonb,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  payment_order_id UUID REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  razorpay_payment_id TEXT NOT NULL UNIQUE,
  razorpay_signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  method TEXT,
  bank_or_vpa_masked TEXT,
  gateway_fee_paise BIGINT NOT NULL DEFAULT 0,
  gateway_tax_paise BIGINT NOT NULL DEFAULT 0,
  net_amount_paise BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'CREATED' CHECK (
    status IN ('CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED')
  ),
  failure_code TEXT,
  failure_description TEXT,
  raw_status_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  razorpay_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  processing_status TEXT NOT NULL DEFAULT 'RECEIVED' CHECK (
    processing_status IN ('RECEIVED', 'PROCESSED', 'IGNORED', 'FAILED')
  ),
  error_message TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  razorpay_refund_id TEXT NOT NULL UNIQUE,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSED', 'FAILED')),
  initiated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.recurring_donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id UUID NOT NULL REFERENCES public.donors(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  razorpay_subscription_id TEXT NOT NULL UNIQUE,
  razorpay_plan_id TEXT NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 100),
  status TEXT NOT NULL DEFAULT 'CREATED' CHECK (
    status IN ('CREATED', 'AUTHENTICATED', 'ACTIVE', 'PAUSED', 'CANCELLED', 'COMPLETED', 'HALTED')
  ),
  next_charge_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID NOT NULL UNIQUE REFERENCES public.donations(id) ON DELETE CASCADE,
  receipt_number TEXT NOT NULL UNIQUE,
  financial_year TEXT NOT NULL,
  receipt_type TEXT NOT NULL DEFAULT 'ACKNOWLEDGMENT' CHECK (
    receipt_type IN ('ACKNOWLEDGMENT', '80G_CERTIFICATE')
  ),
  storage_path TEXT,
  access_token_hash TEXT NOT NULL,
  tax_deduction_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. Settlements, Expenses, Approvals & Financial Reports
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  razorpay_settlement_id TEXT NOT NULL UNIQUE,
  gross_amount_paise BIGINT NOT NULL,
  fee_paise BIGINT NOT NULL DEFAULT 0,
  tax_paise BIGINT NOT NULL DEFAULT 0,
  net_settled_paise BIGINT NOT NULL,
  utr_number TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SETTLED', 'RECONCILED')),
  settled_at TIMESTAMPTZ,
  reconciled_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  fund_source TEXT NOT NULL DEFAULT 'UNRESTRICTED' CHECK (
    fund_source IN ('CAMPAIGN_RESTRICTED', 'UNRESTRICTED')
  ),
  category TEXT NOT NULL CHECK (
    category IN ('PROGRAM', 'ADMINISTRATIVE', 'SALARY', 'MARKETING', 'OPERATING')
  ),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  vendor_name TEXT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  invoice_number TEXT,
  document_storage_path TEXT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (
    status IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'DISBURSED')
  ),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.expense_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  approver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  decision TEXT NOT NULL CHECK (decision IN ('APPROVED', 'REJECTED')),
  notes TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.financial_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  period_type TEXT NOT NULL CHECK (period_type IN ('MONTHLY', 'QUARTERLY', 'ANNUAL', 'AUDITED')),
  fiscal_year TEXT NOT NULL,
  period_label TEXT NOT NULL,
  total_donations_paise BIGINT NOT NULL DEFAULT 0,
  total_gateway_fees_paise BIGINT NOT NULL DEFAULT 0,
  total_program_paise BIGINT NOT NULL DEFAULT 0,
  total_admin_paise BIGINT NOT NULL DEFAULT 0,
  total_marketing_paise BIGINT NOT NULL DEFAULT 0,
  total_salary_paise BIGINT NOT NULL DEFAULT 0,
  report_storage_path TEXT,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 6. Volunteers, Impact Metrics, Beneficiary Consent & Attribution
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.volunteers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  skills TEXT[] NOT NULL DEFAULT '{}',
  availability TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.volunteer_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id UUID REFERENCES public.volunteers(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  areas_of_interest TEXT[] NOT NULL DEFAULT '{}',
  availability TEXT NOT NULL,
  skills TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (
    status IN ('NEW', 'REVIEWING', 'APPROVED', 'WAITLISTED', 'DECLINED')
  ),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.impact_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  label_hi TEXT,
  value_number BIGINT NOT NULL DEFAULT 0 CHECK (value_number >= 0),
  unit TEXT,
  description TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_configured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  last_verified_at TIMESTAMPTZ,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.beneficiary_consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  beneficiary_alias TEXT NOT NULL,
  story_title TEXT NOT NULL,
  story_excerpt TEXT NOT NULL,
  consent_obtained BOOLEAN NOT NULL DEFAULT FALSE,
  consent_type TEXT NOT NULL CHECK (consent_type IN ('WRITTEN', 'GUARDIAN_WRITTEN', 'ANONYMIZED')),
  consent_date DATE,
  guardian_verified BOOLEAN NOT NULL DEFAULT FALSE,
  sensitive_details_redacted BOOLEAN NOT NULL DEFAULT TRUE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.marketing_attribution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  fbclid TEXT,
  gclid TEXT,
  landing_path TEXT,
  referrer TEXT,
  consent_granted BOOLEAN NOT NULL DEFAULT FALSE,
  browser_event_id TEXT,
  capi_sent BOOLEAN NOT NULL DEFAULT FALSE,
  capi_event_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 7. Contact Messages, Notifications, Audit Logs, Settings & Newsletters
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_type TEXT NOT NULL DEFAULT 'GENERAL' CHECK (
    inquiry_type IN ('GENERAL', 'GRIEVANCE', 'CORPORATE_PARTNERSHIP', 'DONOR_QUERY')
  ),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  organization_name TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  response_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'IN_APP' CHECK (channel IN ('EMAIL', 'IN_APP')),
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  ip_hash TEXT,
  user_agent TEXT,
  previous_state JSONB,
  new_state JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  description TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi')),
  consent_given BOOLEAN NOT NULL DEFAULT TRUE,
  consent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 8. Performance & Integrity Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_cause_id ON public.campaigns(cause_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_featured ON public.campaigns(is_featured) WHERE status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_donations_campaign_status ON public.donations(campaign_id, status);
CREATE INDEX IF NOT EXISTS idx_donations_donor_id ON public.donations(donor_id);
CREATE INDEX IF NOT EXISTS idx_donations_user_id ON public.donations(user_id);
CREATE INDEX IF NOT EXISTS idx_donations_created_at ON public.donations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_donation_id ON public.payment_orders(donation_id);
CREATE INDEX IF NOT EXISTS idx_payments_donation_id ON public.payments(donation_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_type ON public.webhook_events(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_campaign_status ON public.expenses(campaign_id, status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON public.audit_logs(resource_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_marketing_utm_campaign ON public.marketing_attribution(utm_source, utm_campaign);
CREATE INDEX IF NOT EXISTS idx_volunteer_apps_status ON public.volunteer_applications(status, created_at DESC);
