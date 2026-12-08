-- =============================================================================
-- HopeBridge Foundation — Row Level Security (RLS) & Supabase Storage Buckets
-- Migration: 0002_rls_and_storage.sql
-- =============================================================================

-- Security-definer helper to check whether the current JWT user holds an admin role.
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.roles r ON r.id = p.role_id
    WHERE p.id = auth.uid()
      AND p.is_active = TRUE
      AND r.name IN ('SUPER_ADMIN', 'FINANCE_ADMIN', 'CAMPAIGN_MANAGER', 'VOLUNTEER_COORDINATOR', 'AUDITOR')
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role(target_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.roles r ON r.id = p.role_id
    WHERE p.id = auth.uid()
      AND p.is_active = TRUE
      AND r.name = ANY(target_roles)
  );
$$;

-- Enable RLS on ALL tables
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.causes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impact_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beneficiary_consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_attribution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Public Read Policies (Strictly non-sensitive public data only)
-- -----------------------------------------------------------------------------
CREATE POLICY "Public can read active causes"
  ON public.causes FOR SELECT
  USING (is_active = TRUE OR public.is_admin_user());

CREATE POLICY "Public can read published campaigns"
  ON public.campaigns FOR SELECT
  USING (status IN ('ACTIVE', 'PAUSED', 'COMPLETED') OR public.is_admin_user());

CREATE POLICY "Public can read campaign updates for visible campaigns"
  ON public.campaign_updates FOR SELECT
  USING (
    is_public = TRUE AND EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_id AND c.status IN ('ACTIVE', 'PAUSED', 'COMPLETED')
    )
    OR public.is_admin_user()
  );

CREATE POLICY "Public can read redacted public campaign documents"
  ON public.campaign_documents FOR SELECT
  USING ((is_public = TRUE AND is_redacted = TRUE) OR public.is_admin_user());

CREATE POLICY "Public can read campaign budgets for visible campaigns"
  ON public.campaign_budgets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_id AND c.status IN ('ACTIVE', 'PAUSED', 'COMPLETED')
    )
    OR public.is_admin_user()
  );

CREATE POLICY "Public can read organization summary"
  ON public.organizations FOR SELECT
  USING (TRUE);

CREATE POLICY "Public can read verified public credentials"
  ON public.organization_credentials FOR SELECT
  USING ((is_public = TRUE AND verification_status = 'VERIFIED') OR public.is_admin_user());

CREATE POLICY "Public can read configured verified impact metrics"
  ON public.impact_metrics FOR SELECT
  USING ((is_configured = TRUE AND is_verified = TRUE) OR public.is_admin_user());

CREATE POLICY "Public can read published financial reports"
  ON public.financial_reports FOR SELECT
  USING (is_published = TRUE OR public.is_admin_user());

CREATE POLICY "Public can read approved expenses summary"
  ON public.expenses FOR SELECT
  USING (status IN ('APPROVED', 'DISBURSED') OR public.is_admin_user());

CREATE POLICY "Public can read consented redacted beneficiary stories"
  ON public.beneficiary_consent_records FOR SELECT
  USING (
    (is_published = TRUE AND consent_obtained = TRUE AND sensitive_details_redacted = TRUE)
    OR public.is_admin_user()
  );

CREATE POLICY "Public can read public site settings"
  ON public.site_settings FOR SELECT
  USING (setting_key NOT LIKE 'private_%' OR public.is_admin_user());

-- -----------------------------------------------------------------------------
-- Authenticated User / Donor Policies (Own records only)
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view and update own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin_user());

CREATE POLICY "Users can update own safe profile fields"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Donors can read own donor record"
  ON public.donors FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin_user());

CREATE POLICY "Donors can read own donations"
  ON public.donations FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin_user());

CREATE POLICY "Donors can read own receipts"
  ON public.receipts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.donations d
      WHERE d.id = donation_id AND d.user_id = auth.uid()
    )
    OR public.is_admin_user()
  );

CREATE POLICY "Donors can read own recurring donations"
  ON public.recurring_donations FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin_user());

CREATE POLICY "Users can read own notifications"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin_user());

CREATE POLICY "Users can mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Admin Management Policies
-- -----------------------------------------------------------------------------
CREATE POLICY "Admins manage causes" ON public.causes
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'CAMPAIGN_MANAGER']));

CREATE POLICY "Admins manage campaigns" ON public.campaigns
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'CAMPAIGN_MANAGER']));

CREATE POLICY "Admins manage campaign updates" ON public.campaign_updates
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'CAMPAIGN_MANAGER']));

CREATE POLICY "Admins manage campaign documents" ON public.campaign_documents
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'CAMPAIGN_MANAGER', 'AUDITOR']));

CREATE POLICY "Admins manage campaign budgets" ON public.campaign_budgets
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'CAMPAIGN_MANAGER', 'FINANCE_ADMIN']));

CREATE POLICY "Finance admins read payments and orders" ON public.payment_orders
  FOR SELECT USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN', 'AUDITOR']));

CREATE POLICY "Finance admins read payments" ON public.payments
  FOR SELECT USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN', 'AUDITOR']));

CREATE POLICY "Finance admins read webhook events" ON public.webhook_events
  FOR SELECT USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN', 'AUDITOR']));

CREATE POLICY "Finance admins manage settlements" ON public.settlements
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN']));

CREATE POLICY "Finance admins manage expenses" ON public.expenses
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN']));

CREATE POLICY "Finance admins manage expense approvals" ON public.expense_approvals
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN', 'AUDITOR']));

CREATE POLICY "Finance admins manage financial reports" ON public.financial_reports
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN']));

CREATE POLICY "Coordinators manage volunteers" ON public.volunteers
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'VOLUNTEER_COORDINATOR']));

CREATE POLICY "Coordinators manage volunteer applications" ON public.volunteer_applications
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'VOLUNTEER_COORDINATOR']));

CREATE POLICY "Admins manage impact metrics" ON public.impact_metrics
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'CAMPAIGN_MANAGER']));

CREATE POLICY "Admins manage beneficiary consent" ON public.beneficiary_consent_records
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'CAMPAIGN_MANAGER']));

CREATE POLICY "Admins read audit logs" ON public.audit_logs
  FOR SELECT USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN', 'AUDITOR']));

CREATE POLICY "Super admins manage organizations" ON public.organizations
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN']));

CREATE POLICY "Super admins manage credentials" ON public.organization_credentials
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN']));

CREATE POLICY "Super admins manage site settings" ON public.site_settings
  FOR ALL USING (public.has_role(ARRAY['SUPER_ADMIN']));

CREATE POLICY "Admins manage contact messages" ON public.contact_messages
  FOR ALL USING (public.is_admin_user());

CREATE POLICY "Admins read marketing attribution" ON public.marketing_attribution
  FOR SELECT USING (public.has_role(ARRAY['SUPER_ADMIN', 'FINANCE_ADMIN', 'CAMPAIGN_MANAGER']));

-- -----------------------------------------------------------------------------
-- Supabase Storage Buckets & Policies
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('campaign-images', 'campaign-images', TRUE),
  ('ngo-documents', 'ngo-documents', FALSE),
  ('donation-receipts', 'donation-receipts', FALSE),
  ('impact-reports', 'impact-reports', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read campaign images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('campaign-images', 'impact-reports'));

CREATE POLICY "Admins upload campaign images and reports"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('campaign-images', 'impact-reports', 'ngo-documents')
    AND public.is_admin_user()
  );

CREATE POLICY "Admins read private ngo documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'ngo-documents' AND public.is_admin_user());

CREATE POLICY "Donors or admins read own donation receipts"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'donation-receipts'
    AND (
      public.is_admin_user()
      OR EXISTS (
        SELECT 1
        FROM public.receipts r
        JOIN public.donations d ON d.id = r.donation_id
        WHERE r.storage_path = storage.objects.name
          AND d.user_id = auth.uid()
      )
    )
  );
