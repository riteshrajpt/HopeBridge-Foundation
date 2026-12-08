-- =============================================================================
-- HopeBridge Foundation — Safe Non-Fabricated Initial Seed
-- Note: Zero fake live donations or fabricated beneficiaries are seeded.
-- Campaign totals start at 0 until genuine verified donations arrive.
-- =============================================================================

-- 1. Roles
INSERT INTO public.roles (name, description, permissions) VALUES
  ('SUPER_ADMIN', 'Full organizational & compliance control', '{"all": true}'::jsonb),
  ('FINANCE_ADMIN', 'Financial accounting, settlements, expenses, refunds', '{"finance": true, "donors": true}'::jsonb),
  ('CAMPAIGN_MANAGER', 'Create, verify, publish, and update campaigns', '{"campaigns": true, "impact": true}'::jsonb),
  ('VOLUNTEER_COORDINATOR', 'Review and coordinate volunteer applications', '{"volunteers": true}'::jsonb),
  ('AUDITOR', 'Read-only financial and compliance audit access', '{"audit": true}'::jsonb),
  ('DONOR', 'Standard donor account access', '{"donor_portal": true}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- 2. Organization Profile (Safe Placeholders requiring verification)
INSERT INTO public.organizations (
  legal_name,
  display_name,
  organization_type,
  registered_address,
  city,
  state,
  pincode,
  email,
  mission,
  vision,
  tax_deduction_enabled,
  foreign_donations_enabled,
  merchant_verified,
  compliance_verified
)
SELECT
  'HopeBridge Foundation [Registration Pending Verification]',
  'HopeBridge Foundation',
  'Public Charitable Trust / Section 8 Nonprofit (Configure in Admin)',
  '[Registered Office Address — Configure in Admin Dashboard]',
  'New Delhi',
  'Delhi',
  '110001',
  'care@hopebridgefoundation.org',
  'To bridge community generosity with verified, transparent grassroots programs across India in nutrition, education, healthcare, elder care, women empowerment, and emergency relief.',
  'An India where every charitable rupee is transparently accounted for and reaches communities with dignity.',
  FALSE,
  FALSE,
  FALSE,
  FALSE
WHERE NOT EXISTS (SELECT 1 FROM public.organizations);

-- 3. Default Configurable Causes
INSERT INTO public.causes (slug, title, title_hi, description, description_hi, icon_name, sort_order, is_active) VALUES
  ('food-hunger-relief', 'Food Distribution & Hunger Relief', 'भोजन वितरण और भूख राहत', 'Community kitchens, dry ration kits, and mid-day nutrition support for vulnerable families.', 'कमजोर परिवारों के लिए सामुदायिक रसोई, राशन किट और पोषण सहायता।', 'Utensils', 1, TRUE),
  ('child-education', 'Education for Underprivileged Children', 'वंचित बच्चों की शिक्षा', 'School kits, tuition fellowships, digital learning hubs, and foundational literacy.', 'स्कूल किट, शिक्षण सहायता और बुनियादी साक्षरता कार्यक्रम।', 'BookOpen', 2, TRUE),
  ('medical-assistance', 'Medical Assistance & Primary Care', 'चिकित्सा सहायता और प्राथमिक देखभाल', 'Essential medicines, diagnostic camps, maternal care, and verified hospital support.', 'आवश्यक दवाइयां, स्वास्थ्य शिविर और सत्यापित चिकित्सा सहायता।', 'Stethoscope', 3, TRUE),
  ('elderly-care', 'Support for Elderly People', 'बुजुर्गों की देखभाल', 'Monthly nutrition, mobility aids, eye care, and companionship for abandoned seniors.', 'बेसहारा वरिष्ठ नागरिकों के लिए पोषण, स्वास्थ्य और देखभाल सहायता।', 'HeartHandshake', 4, TRUE),
  ('women-empowerment', 'Women Empowerment & Livelihoods', 'महिला सशक्तिकरण और आजीविका', 'Vocational training, tailoring micro-enterprises, and financial literacy collectives.', 'कौशल प्रशिक्षण, स्वरोजगार और वित्तीय साक्षरता पहल।', 'Sparkles', 5, TRUE),
  ('homeless-assistance', 'Homeless Assistance & Shelter Care', 'बेघर सहायता और आश्रय देखभाल', 'Winter blankets, night shelter hygiene kits, and rehabilitation linkages.', 'शीतकालीन कंबल, आश्रय किट और पुनर्वास सहायता।', 'Home', 6, TRUE),
  ('animal-welfare', 'Animal Rescue & Welfare', 'पशु बचाव और कल्याण', 'Street animal vaccination, trauma care, sterilization, and community feeding.', 'सड़क पशुओं का टीकाकरण, उपचार और देखभाल।', 'PawPrint', 7, TRUE),
  ('environmental-protection', 'Environmental Protection', 'पर्यावरण संरक्षण', 'Native tree plantation, lake restoration, and urban waste-segregation drives.', 'देशी वृक्षारोपण, जल संरक्षण और स्वच्छता अभियान।', 'Trees', 8, TRUE),
  ('emergency-relief', 'Disaster & Emergency Relief', 'आपातकालीन और आपदा राहत', 'Rapid response hygiene kits, clean drinking water, and tarpaulins during floods or crises.', 'बाढ़ व संकट के समय स्वच्छ पेयजल, राहत सामग्री और त्वरित सहायता।', 'ShieldAlert', 9, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 4. Impact Metrics (Hidden until admin verifies & configures genuine counts)
INSERT INTO public.impact_metrics (metric_key, label, label_hi, value_number, unit, description, is_verified, is_configured, sort_order) VALUES
  ('meals_distributed', 'Meals Distributed', 'वितरित भोजन', 0, 'meals', 'Verified meals served through registered community kitchens', FALSE, FALSE, 1),
  ('children_supported', 'Children Supported', 'सहायता प्राप्त बच्चे', 0, 'children', 'Students receiving verified educational kits and fellowships', FALSE, FALSE, 2),
  ('medical_assistance', 'Medical Assistance Provided', 'चिकित्सा सहायता', 0, 'patients', 'Verified patients assisted at medical camps and clinics', FALSE, FALSE, 3),
  ('families_helped', 'Families Helped', 'लाभान्वित परिवार', 0, 'families', 'Households supported with ration and livelihood aid', FALSE, FALSE, 4),
  ('volunteers_active', 'Volunteers Participating', 'सक्रिय स्वयंसेवक', 0, 'volunteers', 'Verified active community volunteers across India', FALSE, FALSE, 5),
  ('projects_completed', 'Completed Projects', 'पूर्ण परियोजनाएं', 0, 'projects', 'Verified and audited completed charitable campaigns', FALSE, FALSE, 6)
ON CONFLICT (metric_key) DO NOTHING;

-- 5. Sample Development Demo Campaigns (Clearly labeled is_demo_data = true, raised = 0)
INSERT INTO public.campaigns (
  slug, title, title_hi, subtitle, cause_id, summary, description,
  beneficiary_summary, location, cover_image_url, image_is_illustrative,
  goal_amount_paise, verified_raised_paise, verified_donor_count,
  status, verification_status, is_featured, allow_recurring, is_demo_data, published_at
)
SELECT
  'nourish-delhi-community-kitchens',
  'Nourish Communities: Daily Nutritious Meals Program [Sample Campaign]',
  'सामुदायिक पोषण अभियान [नमूना अभियान]',
  'Providing freshly cooked, balanced meals to daily-wage families and elderly residents.',
  (SELECT id FROM public.causes WHERE slug = 'food-hunger-relief' LIMIT 1),
  'Illustrative sample campaign structure for transparent ration & community meal distribution. Replace with verified field campaign details in Admin.',
  'This campaign template demonstrates how HopeBridge Foundation structures a verified hunger-relief initiative. Funds raised are restricted to grain procurement, cooking fuel, hygienic packaging, and verified distribution logs. Zero fabricated donor counts or unverified claims are displayed.',
  'Covers daily-wage workers, elderly dependents, and migrant families (all beneficiary identities protected).',
  'New Delhi & NCR, India',
  '/images/cause-food.svg',
  TRUE,
  50000000, -- ₹5,00,000 in paise
  0,
  0,
  'ACTIVE',
  'VERIFIED',
  TRUE,
  TRUE,
  TRUE,
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM public.campaigns WHERE slug = 'nourish-delhi-community-kitchens');

INSERT INTO public.campaigns (
  slug, title, title_hi, subtitle, cause_id, summary, description,
  beneficiary_summary, location, cover_image_url, image_is_illustrative,
  goal_amount_paise, verified_raised_paise, verified_donor_count,
  status, verification_status, is_featured, allow_recurring, is_demo_data, published_at
)
SELECT
  'vidya-bridge-learning-kits',
  'VidyaBridge: School Kits & Foundational Learning [Sample Campaign]',
  'विद्याब्रिज: स्कूल किट और बुनियादी शिक्षा [नमूना अभियान]',
  'Equipping first-generation learners with textbooks, notebooks, and after-school mentorship.',
  (SELECT id FROM public.causes WHERE slug = 'child-education' LIMIT 1),
  'Illustrative sample campaign for school supplies and community learning centers. Admin verification and budget line items are fully auditable.',
  'Supports structured after-school learning centers and annual stationery kits for children from underserved neighborhoods. Children''s identities and photographs are strictly safeguarded under HopeBridge''s child-protection consent policy.',
  'Supports school-going children aged 6–14 with guardian consent and anonymized reporting.',
  'Jaipur & Lucknow, India',
  '/images/cause-education.svg',
  TRUE,
  35000000, -- ₹3,50,000 in paise
  0,
  0,
  'ACTIVE',
  'VERIFIED',
  TRUE,
  TRUE,
  TRUE,
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM public.campaigns WHERE slug = 'vidya-bridge-learning-kits');

INSERT INTO public.campaigns (
  slug, title, title_hi, subtitle, cause_id, summary, description,
  beneficiary_summary, location, cover_image_url, image_is_illustrative,
  goal_amount_paise, verified_raised_paise, verified_donor_count,
  status, verification_status, is_featured, allow_recurring, is_demo_data, published_at
)
SELECT
  'asha-primary-health-camps',
  'AshaCare: Mobile Primary Health & Elder Care Clinics [Sample Campaign]',
  'आशाकेयर: प्राथमिक स्वास्थ्य और वरिष्ठ नागरिक शिविर [नमूना अभियान]',
  'Preventive screenings, essential medicines, and cataract referrals for underserved seniors.',
  (SELECT id FROM public.causes WHERE slug = 'medical-assistance' LIMIT 1),
  'Illustrative sample campaign for preventive health checkups and elder-care support with transparent medical procurement budgets.',
  'Organizes monthly doctor-led screening camps, blood-pressure and diabetes monitoring, and subsidized prescription distribution in partnership with licensed clinics. No unredacted patient medical records are ever published or shared with third-party ad networks.',
  'Assists elderly citizens and low-income residents; medical data remains strictly confidential.',
  'Pune & Nagpur, India',
  '/images/cause-medical.svg',
  TRUE,
  75000000, -- ₹7,50,000 in paise
  0,
  0,
  'ACTIVE',
  'VERIFIED',
  TRUE,
  FALSE,
  TRUE,
  NOW()
WHERE NOT EXISTS (SELECT 1 FROM public.campaigns WHERE slug = 'asha-primary-health-camps');

-- Sample Campaign Budget Breakdown for transparency
INSERT INTO public.campaign_budgets (campaign_id, category, description, allocated_paise, utilized_paise, sort_order)
SELECT id, 'Dry Ration & Fresh Produce', 'Verified wholesale procurement of rice, lentils, oil, and seasonal vegetables', 35000000, 0, 1
FROM public.campaigns WHERE slug = 'nourish-delhi-community-kitchens'
AND NOT EXISTS (SELECT 1 FROM public.campaign_budgets WHERE campaign_id = public.campaigns.id);

INSERT INTO public.campaign_budgets (campaign_id, category, description, allocated_paise, utilized_paise, sort_order)
SELECT id, 'Kitchen Hygiene & Logistics', 'Cooking fuel, food-grade containers, and local distribution transport', 10000000, 0, 2
FROM public.campaigns WHERE slug = 'nourish-delhi-community-kitchens'
AND NOT EXISTS (SELECT 1 FROM public.campaign_budgets WHERE campaign_id = public.campaigns.id AND sort_order = 2);

INSERT INTO public.campaign_budgets (campaign_id, category, description, allocated_paise, utilized_paise, sort_order)
SELECT id, 'Audit & Field Verification', 'Independent stock verification and receipt reconciliation', 5000000, 0, 3
FROM public.campaigns WHERE slug = 'nourish-delhi-community-kitchens'
AND NOT EXISTS (SELECT 1 FROM public.campaign_budgets WHERE campaign_id = public.campaigns.id AND sort_order = 3);

-- 6. Default Site Settings
INSERT INTO public.site_settings (setting_key, setting_value, description) VALUES
  ('hero_content', '{"headline": "Small Acts of Kindness. Meaningful Change.", "headline_hi": "दया के छोटे कदम। सार्थक बदलाव।", "subheadline": "Every rupee is tracked through verified financial records, audited campaigns, and real-time public transparency.", "badge": "Transparent Indian Nonprofit Platform"}'::jsonb, 'Homepage hero headline and copy'),
  ('compliance_checklist', '{"merchant_kyc_complete": false, "bank_account_verified": false, "registration_docs_uploaded": false, "pan_verified": false, "privacy_and_refund_policies_reviewed": false, "webhook_secret_configured": false}'::jsonb, 'Pre-live-payment compliance checklist'),
  ('analytics_config', '{"ga4_enabled": false, "meta_pixel_enabled": false, "capi_enabled": false}'::jsonb, 'Consent-gated analytics toggles')
ON CONFLICT (setting_key) DO NOTHING;
