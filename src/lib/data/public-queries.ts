import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export interface PublicCause {
  id: string;
  slug: string;
  title: string;
  title_hi: string | null;
  description: string;
  description_hi: string | null;
  icon_name: string;
  sort_order: number;
}

export interface PublicCampaign {
  id: string;
  slug: string;
  title: string;
  title_hi: string | null;
  subtitle: string | null;
  cause_id: string | null;
  summary: string;
  description: string;
  beneficiary_summary: string | null;
  location: string | null;
  cover_image_url: string | null;
  image_is_illustrative: boolean;
  gallery_images: string[];
  goal_amount_paise: number;
  verified_raised_paise: number;
  verified_donor_count: number;
  status: string;
  verification_status: string;
  is_featured: boolean;
  allow_recurring: boolean;
  is_demo_data: boolean;
  completion_report_summary: string | null;
  completion_report_url: string | null;
  published_at: string | null;
  cause?: PublicCause | null;
}

export interface PublicImpactMetric {
  id: string;
  metric_key: string;
  label: string;
  label_hi: string | null;
  value_number: number;
  unit: string | null;
  description: string | null;
  is_verified: boolean;
  is_configured: boolean;
  last_verified_at: string | null;
}

export interface PublicOrganization {
  id: string;
  legal_name: string;
  display_name: string;
  registration_number: string | null;
  organization_type: string | null;
  pan_number: string | null;
  registered_address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  authorized_representative: string | null;
  email: string | null;
  phone: string | null;
  whatsapp_number: string | null;
  mission: string | null;
  vision: string | null;
  darpan_id: string | null;
  fcra_number: string | null;
  section_12a_number: string | null;
  section_80g_number: string | null;
  tax_deduction_enabled: boolean;
  foreign_donations_enabled: boolean;
  merchant_verified: boolean;
  compliance_verified: boolean;
  admin_fee_policy: string;
  last_financial_update: string | null;
}

const FALLBACK_ORGANIZATION: PublicOrganization = {
  id: "preview-org",
  legal_name: "HopeBridge Foundation [Registration Pending Verification]",
  display_name: "HopeBridge Foundation",
  registration_number: null,
  organization_type: "Charitable Trust / Section 8 Nonprofit (Configure in Admin)",
  pan_number: null,
  registered_address: "[Registered Office Address — Configure in Admin Dashboard]",
  city: "New Delhi",
  state: "Delhi",
  pincode: "110001",
  authorized_representative: null,
  email: "care@hopebridgefoundation.org",
  phone: null,
  whatsapp_number: null,
  mission:
    "To bridge community generosity with verified, transparent grassroots programs across India in nutrition, education, healthcare, elder care, women empowerment, and emergency relief.",
  vision:
    "An India where every charitable rupee is transparently accounted for and reaches communities with dignity.",
  darpan_id: null,
  fcra_number: null,
  section_12a_number: null,
  section_80g_number: null,
  tax_deduction_enabled: false,
  foreign_donations_enabled: false,
  merchant_verified: false,
  compliance_verified: false,
  admin_fee_policy:
    "100% of restricted campaign donations are allocated to the selected cause; standard payment gateway charges are transparently recorded in public financial reports.",
  last_financial_update: null,
};

const FALLBACK_CAUSES: PublicCause[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    slug: "food-hunger-relief",
    title: "Food Distribution & Hunger Relief",
    title_hi: "भोजन वितरण और भूख राहत",
    description:
      "Community kitchens, dry ration kits, and mid-day nutrition support for vulnerable families.",
    description_hi: "कमजोर परिवारों के लिए सामुदायिक रसोई और राशन किट।",
    icon_name: "Utensils",
    sort_order: 1,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    slug: "child-education",
    title: "Education for Underprivileged Children",
    title_hi: "वंचित बच्चों की शिक्षा",
    description:
      "School kits, tuition fellowships, digital learning hubs, and foundational literacy.",
    description_hi: "स्कूल किट, शिक्षण सहायता और बुनियादी साक्षरता।",
    icon_name: "BookOpen",
    sort_order: 2,
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    slug: "medical-assistance",
    title: "Medical Assistance & Primary Care",
    title_hi: "चिकित्सा सहायता",
    description:
      "Essential medicines, diagnostic camps, maternal care, and verified hospital support.",
    description_hi: "आवश्यक दवाइयां, स्वास्थ्य शिविर और चिकित्सा सहायता।",
    icon_name: "Stethoscope",
    sort_order: 3,
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    slug: "elderly-care",
    title: "Support for Elderly People",
    title_hi: "बुजुर्गों की देखभाल",
    description:
      "Monthly nutrition, mobility aids, eye care, and companionship for seniors.",
    description_hi: "वरिष्ठ नागरिकों के लिए पोषण और देखभाल सहायता।",
    icon_name: "HeartHandshake",
    sort_order: 4,
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    slug: "women-empowerment",
    title: "Women Empowerment & Livelihoods",
    title_hi: "महिला सशक्तिकरण",
    description:
      "Vocational training, tailoring micro-enterprises, and financial literacy collectives.",
    description_hi: "कौशल प्रशिक्षण और स्वरोजगार पहल।",
    icon_name: "Sparkles",
    sort_order: 5,
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    slug: "homeless-assistance",
    title: "Homeless Assistance & Shelter Care",
    title_hi: "बेघर सहायता",
    description:
      "Winter blankets, night shelter hygiene kits, and rehabilitation linkages.",
    description_hi: "शीतकालीन कंबल और आश्रय सहायता।",
    icon_name: "Home",
    sort_order: 6,
  },
  {
    id: "11111111-1111-4111-8111-111111111107",
    slug: "animal-welfare",
    title: "Animal Rescue & Welfare",
    title_hi: "पशु कल्याण",
    description:
      "Street animal vaccination, trauma care, sterilization, and community feeding.",
    description_hi: "सड़क पशुओं का टीकाकरण और उपचार।",
    icon_name: "PawPrint",
    sort_order: 7,
  },
  {
    id: "11111111-1111-4111-8111-111111111108",
    slug: "environmental-protection",
    title: "Environmental Protection",
    title_hi: "पर्यावरण संरक्षण",
    description:
      "Native tree plantation, lake restoration, and urban waste-segregation drives.",
    description_hi: "वृक्षारोपण और जल संरक्षण अभियान।",
    icon_name: "Trees",
    sort_order: 8,
  },
  {
    id: "11111111-1111-4111-8111-111111111109",
    slug: "emergency-relief",
    title: "Disaster & Emergency Relief",
    title_hi: "आपातकालीन राहत",
    description:
      "Rapid response hygiene kits, clean drinking water, and emergency tarpaulins.",
    description_hi: "संकट के समय स्वच्छ पेयजल और राहत सामग्री।",
    icon_name: "ShieldAlert",
    sort_order: 9,
  },
];

const FALLBACK_CAMPAIGNS: PublicCampaign[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    slug: "nourish-delhi-community-kitchens",
    title: "Nourish Communities: Daily Nutritious Meals Program [Sample Campaign]",
    title_hi: "सामुदायिक पोषण अभियान [नमूना अभियान]",
    subtitle:
      "Providing freshly cooked, balanced meals to daily-wage families and elderly residents.",
    cause_id: "11111111-1111-4111-8111-111111111101",
    summary:
      "Illustrative sample campaign structure for transparent ration & community meal distribution. Verified totals start at ₹0 until real donations are processed.",
    description:
      "This campaign template demonstrates how HopeBridge Foundation structures a verified hunger-relief initiative. Funds raised are restricted to grain procurement, cooking fuel, hygienic packaging, and verified distribution logs. Zero fabricated donor counts or unverified claims are displayed.",
    beneficiary_summary:
      "Covers daily-wage workers, elderly dependents, and migrant families (all beneficiary identities protected).",
    location: "New Delhi & NCR, India",
    cover_image_url: "/images/cause-food.svg",
    image_is_illustrative: true,
    gallery_images: ["/images/cause-food.svg"],
    goal_amount_paise: 50000000,
    verified_raised_paise: 0,
    verified_donor_count: 0,
    status: "ACTIVE",
    verification_status: "VERIFIED",
    is_featured: true,
    allow_recurring: true,
    is_demo_data: true,
    completion_report_summary: null,
    completion_report_url: null,
    published_at: new Date().toISOString(),
    cause: FALLBACK_CAUSES[0],
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    slug: "vidya-bridge-learning-kits",
    title: "VidyaBridge: School Kits & Foundational Learning [Sample Campaign]",
    title_hi: "विद्याब्रिज: स्कूल किट और बुनियादी शिक्षा [नमूना अभियान]",
    subtitle:
      "Equipping first-generation learners with textbooks, notebooks, and after-school mentorship.",
    cause_id: "11111111-1111-4111-8111-111111111102",
    summary:
      "Illustrative sample campaign for school supplies and community learning centers with strict child-protection safeguards.",
    description:
      "Supports structured after-school learning centers and annual stationery kits for children from underserved neighborhoods. Children's identities and photographs are strictly safeguarded under HopeBridge's child-protection consent policy.",
    beneficiary_summary:
      "Supports school-going children aged 6–14 with guardian consent and anonymized reporting.",
    location: "Jaipur & Lucknow, India",
    cover_image_url: "/images/cause-education.svg",
    image_is_illustrative: true,
    gallery_images: ["/images/cause-education.svg"],
    goal_amount_paise: 35000000,
    verified_raised_paise: 0,
    verified_donor_count: 0,
    status: "ACTIVE",
    verification_status: "VERIFIED",
    is_featured: true,
    allow_recurring: true,
    is_demo_data: true,
    completion_report_summary: null,
    completion_report_url: null,
    published_at: new Date().toISOString(),
    cause: FALLBACK_CAUSES[1],
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    slug: "asha-primary-health-camps",
    title: "AshaCare: Mobile Primary Health & Elder Care Clinics [Sample Campaign]",
    title_hi: "आशाकेयर: प्राथमिक स्वास्थ्य शिविर [नमूना अभियान]",
    subtitle:
      "Preventive screenings, essential medicines, and cataract referrals for underserved seniors.",
    cause_id: "11111111-1111-4111-8111-111111111103",
    summary:
      "Illustrative sample campaign for preventive health checkups and elder-care support with transparent medical procurement budgets.",
    description:
      "Organizes monthly doctor-led screening camps, blood-pressure and diabetes monitoring, and subsidized prescription distribution in partnership with licensed clinics. No unredacted patient medical records are ever published or shared with third-party ad networks.",
    beneficiary_summary:
      "Assists elderly citizens and low-income residents; medical data remains strictly confidential.",
    location: "Pune & Nagpur, India",
    cover_image_url: "/images/cause-medical.svg",
    image_is_illustrative: true,
    gallery_images: ["/images/cause-medical.svg"],
    goal_amount_paise: 75000000,
    verified_raised_paise: 0,
    verified_donor_count: 0,
    status: "ACTIVE",
    verification_status: "VERIFIED",
    is_featured: true,
    allow_recurring: false,
    is_demo_data: true,
    completion_report_summary: null,
    completion_report_url: null,
    published_at: new Date().toISOString(),
    cause: FALLBACK_CAUSES[2],
  },
];

export async function getPublicOrganization(): Promise<PublicOrganization> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return FALLBACK_ORGANIZATION;

  const { data } = await supabase
    .from("organizations")
    .select("*")
    .limit(1)
    .maybeSingle();

  return (data as PublicOrganization | null) ?? FALLBACK_ORGANIZATION;
}

export async function getPublicCauses(): Promise<PublicCause[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return FALLBACK_CAUSES;

  const { data } = await supabase
    .from("causes")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return data && data.length > 0 ? (data as PublicCause[]) : FALLBACK_CAUSES;
}

export async function getPublicCampaigns(options?: {
  featuredOnly?: boolean;
  causeSlug?: string;
}): Promise<PublicCampaign[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    let list = FALLBACK_CAMPAIGNS;
    if (options?.featuredOnly) list = list.filter((c) => c.is_featured);
    if (options?.causeSlug) {
      list = list.filter((c) => c.cause?.slug === options.causeSlug);
    }
    return list;
  }

  let query = supabase
    .from("campaigns")
    .select("*, cause:causes(*)")
    .in("status", ["ACTIVE", "PAUSED", "COMPLETED"])
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (options?.featuredOnly) {
    query = query.eq("is_featured", true);
  }

  const { data } = await query;
  if (!data || data.length === 0) {
    return FALLBACK_CAMPAIGNS;
  }

  let campaigns = data as PublicCampaign[];
  if (options?.causeSlug) {
    campaigns = campaigns.filter((c) => c.cause?.slug === options.causeSlug);
  }
  return campaigns;
}

export async function getCampaignBySlug(slug: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const campaign = FALLBACK_CAMPAIGNS.find((c) => c.slug === slug) ?? null;
    if (!campaign) return null;
    return {
      campaign,
      budgets: [
        {
          id: "b1",
          category: "Direct Program Supplies",
          description: "Verified procurement directly tied to campaign goals",
          allocated_paise: Math.round(campaign.goal_amount_paise * 0.78),
          utilized_paise: 0,
        },
        {
          id: "b2",
          category: "Field Logistics & Hygiene",
          description: "Transport, safe packaging, and last-mile delivery",
          allocated_paise: Math.round(campaign.goal_amount_paise * 0.14),
          utilized_paise: 0,
        },
        {
          id: "b3",
          category: "Monitoring & Independent Audit",
          description: "Documentation, receipt reconciliation, and impact verification",
          allocated_paise: Math.round(campaign.goal_amount_paise * 0.08),
          utilized_paise: 0,
        },
      ],
      updates: [],
      documents: [],
      related: FALLBACK_CAMPAIGNS.filter((c) => c.slug !== slug).slice(0, 2),
    };
  }

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("*, cause:causes(*)")
    .eq("slug", slug)
    .in("status", ["ACTIVE", "PAUSED", "COMPLETED"])
    .maybeSingle();

  if (!campaign) return null;

  const [{ data: budgets }, { data: updates }, { data: documents }, { data: related }] =
    await Promise.all([
      supabase
        .from("campaign_budgets")
        .select("*")
        .eq("campaign_id", campaign.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("campaign_updates")
        .select("*")
        .eq("campaign_id", campaign.id)
        .eq("is_public", true)
        .order("published_at", { ascending: false }),
      supabase
        .from("campaign_documents")
        .select("*")
        .eq("campaign_id", campaign.id)
        .eq("is_public", true)
        .eq("is_redacted", true),
      supabase
        .from("campaigns")
        .select("*, cause:causes(*)")
        .neq("id", campaign.id)
        .eq("status", "ACTIVE")
        .limit(2),
    ]);

  return {
    campaign: campaign as PublicCampaign,
    budgets: budgets ?? [],
    updates: updates ?? [],
    documents: documents ?? [],
    related: (related as PublicCampaign[] | null) ?? [],
  };
}

/**
 * Returns ONLY verified & configured metrics. Unconfigured metrics remain hidden
 * so zero fabricated impact statistics are ever shown.
 */
export async function getVerifiedImpactMetrics(): Promise<PublicImpactMetric[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("impact_metrics")
    .select("*")
    .eq("is_configured", true)
    .eq("is_verified", true)
    .order("sort_order", { ascending: true });

  return (data as PublicImpactMetric[] | null) ?? [];
}

export async function getPublicFinancialSummary() {
  const admin = createSupabaseAdminClient();
  const supabase = admin ?? (await createSupabaseServerClient());

  if (!supabase) {
    return {
      totalDonationsPaise: 0,
      totalGatewayFeesPaise: 0,
      programExpensesPaise: 0,
      adminExpensesPaise: 0,
      marketingExpensesPaise: 0,
      salaryExpensesPaise: 0,
      operatingExpensesPaise: 0,
      completedProjectsCount: 0,
      verifiedDonorsCount: 0,
      reports: [],
      credentials: [],
      lastUpdated: null as string | null,
    };
  }

  const [
    { data: donations },
    { data: payments },
    { data: expenses },
    { data: reports },
    { data: credentials },
    { count: completedProjectsCount },
  ] = await Promise.all([
    supabase
      .from("donations")
      .select("amount_paise, donor_id")
      .eq("status", "VERIFIED"),
    supabase
      .from("payments")
      .select("gateway_fee_paise, gateway_tax_paise")
      .eq("status", "CAPTURED"),
    supabase
      .from("expenses")
      .select("category, amount_paise")
      .in("status", ["APPROVED", "DISBURSED"]),
    supabase
      .from("financial_reports")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("organization_credentials")
      .select("*")
      .eq("is_public", true)
      .eq("verification_status", "VERIFIED"),
    supabase
      .from("campaigns")
      .select("id", { count: "exact", head: true })
      .eq("status", "COMPLETED"),
  ]);

  const totalDonationsPaise = (donations ?? []).reduce(
    (sum, d) => sum + Number(d.amount_paise || 0),
    0
  );
  const verifiedDonorsCount = new Set((donations ?? []).map((d) => d.donor_id)).size;

  const totalGatewayFeesPaise = (payments ?? []).reduce(
    (sum, p) => sum + Number(p.gateway_fee_paise || 0) + Number(p.gateway_tax_paise || 0),
    0
  );

  const sumByCategory = (cat: string) =>
    (expenses ?? [])
      .filter((e) => e.category === cat)
      .reduce((sum, e) => sum + Number(e.amount_paise || 0), 0);

  return {
    totalDonationsPaise,
    totalGatewayFeesPaise,
    programExpensesPaise: sumByCategory("PROGRAM"),
    adminExpensesPaise: sumByCategory("ADMINISTRATIVE"),
    marketingExpensesPaise: sumByCategory("MARKETING"),
    salaryExpensesPaise: sumByCategory("SALARY"),
    operatingExpensesPaise: sumByCategory("OPERATING"),
    completedProjectsCount: completedProjectsCount ?? 0,
    verifiedDonorsCount,
    reports: reports ?? [],
    credentials: credentials ?? [],
    lastUpdated: new Date().toISOString(),
  };
}
