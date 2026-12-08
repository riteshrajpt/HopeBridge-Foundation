export type Language = "en" | "hi";

export const translations = {
  en: {
    brand: "HopeBridge Foundation",
    nav: {
      home: "Home",
      about: "About Us",
      causes: "Our Causes",
      impact: "Our Impact",
      transparency: "Financial Transparency",
      volunteer: "Volunteer",
      contact: "Contact",
      donateNow: "Donate Now",
    },
    hero: {
      badge: "Verified & Transparent Indian Nonprofit Platform",
      headline: "Small Acts of Kindness. Meaningful Change.",
      subheadline:
        "Support genuine grassroots programs in hunger relief, child education, primary healthcare, elder care, and emergency aid—every rupee reconciled against verified financial records.",
      donateCta: "Donate Now",
      exploreCta: "Explore Our Causes",
    },
    sections: {
      causesTitle: "Verified Causes & Active Campaigns",
      causesSubtitle:
        "Every campaign displays verified targets and real-time donations reconciled directly with Razorpay payment records.",
      impactTitle: "Verified Impact",
      impactSubtitle:
        "We only publish impact figures backed by audited program logs. Unconfigured metrics remain hidden.",
      howTitle: "How Your Donation Helps",
      monthlyTitle: "Monthly Giving Circle",
      transparencyTitle: "Radical Financial Transparency",
    },
    donation: {
      oneTime: "One-Time",
      monthly: "Monthly",
      selectAmount: "Select Donation Amount (INR)",
      customAmount: "Custom Amount (₹)",
      anonymous: "Keep my name anonymous on public supporter lists",
      proceed: "Proceed to Secure Razorpay Checkout",
      previewNotice:
        "Payments are currently in safe compliance preview mode until merchant onboarding is active.",
    },
  },
  hi: {
    brand: "होपब्रिज फाउंडेशन",
    nav: {
      home: "होम",
      about: "हमारे बारे में",
      causes: "हमारे अभियान",
      impact: "हमारा प्रभाव",
      transparency: "वित्तीय पारदर्शिता",
      volunteer: "स्वयंसेवक",
      contact: "संपर्क करें",
      donateNow: "अभी दान करें",
    },
    hero: {
      badge: "सत्यापित एवं पारदर्शी भारतीय गैर-लाभकारी मंच",
      headline: "दया के छोटे कदम। सार्थक बदलाव।",
      subheadline:
        "भूख राहत, बाल शिक्षा, प्राथमिक स्वास्थ्य सेवा, बुजुर्गों की देखभाल और आपदा राहत के सत्यापित अभियानों का समर्थन करें—हर रुपया सत्यापित वित्तीय रिकॉर्ड से जुड़ा है।",
      donateCta: "अभी दान करें",
      exploreCta: "हमारे अभियान देखें",
    },
    sections: {
      causesTitle: "सत्यापित अभियान और कारण",
      causesSubtitle:
        "प्रत्येक अभियान के लक्ष्य और प्राप्त राशि वास्तविक समय में सत्यापित भुगतान रिकॉर्ड से जुड़े हैं।",
      impactTitle: "सत्यापित प्रभाव",
      impactSubtitle:
        "हम केवल ऑडिट किए गए कार्यक्रम रिकॉर्ड पर आधारित प्रभाव आंकड़े ही प्रकाशित करते हैं।",
      howTitle: "आपका दान कैसे मदद करता है",
      monthlyTitle: "मासिक सहयोग कार्यक्रम",
      transparencyTitle: "पूर्ण वित्तीय पारदर्शिता",
    },
    donation: {
      oneTime: "एक बार",
      monthly: "मासिक",
      selectAmount: "दान राशि चुनें (INR)",
      customAmount: "अन्य राशि (₹)",
      anonymous: "सार्वजनिक सूची में मेरा नाम गोपनीय रखें",
      proceed: "सुरक्षित रेज़रपे भुगतान पर जाएं",
      previewNotice:
        "मर्चेंट सत्यापन सक्रिय होने तक भुगतान सुरक्षित पूर्वावलोकन मोड में हैं।",
    },
  },
} as const;
