import { withBasePath } from "./assets";

export const BRAND = {
  nepaliName: "प्रदेशिक खबर",
  englishName: "PRADESHIK KHABAR",
  descriptor: "",
  tagline: "सत्य, तथ्य र निष्पक्षताको आवाज।",
  company: "Pradeshik Khabar Private Limited",
  companyNepali: "प्रदेशिक खबर प्रा.लि.",
  location: "Birgunj, Parsa, Nepal",
  locationNepali: "वीरगञ्ज, पर्सा, नेपाल",
  email: "info.pradeshikkhabar@gmail.com",
  positioning:
    "A professional Nepali digital news platform delivering news, information and public-interest journalism.",
  positioningNepali:
    "सत्य, तथ्य र निष्पक्ष पत्रकारितामा आधारित नेपाली डिजिटल समाचार माध्यम। स्थानीय, प्रादेशिक, राष्ट्रिय तथा अन्तर्राष्ट्रिय सरोकारका सूचना र समाचार प्रवाहमा समर्पित।",
  colors: {
    primary: "#F4750E",
    secondary: "#061B38",
    background: "#FFFFFF",
    neutral: "#F3F4F6",
  },
  logos: {
    primary: withBasePath("logo.jpg"),
    horizontal: withBasePath("logo.jpg"),
    icon: withBasePath("logo-icon.png"),
    white: withBasePath("logo.jpg"),
    favicon: withBasePath("favicon.png"),
  },
} as const;

interface NavItem {
  label: string;
  englishLabel: string;
  path: string;
}

export const INFO_NAV_ITEMS: NavItem[] = [
  { label: "हाम्रो बारेमा", englishLabel: "About Us", path: "/about" },
  { label: "हाम्रो टिम", englishLabel: "Team", path: "/team" },
  { label: "सम्पर्क", englishLabel: "Contact", path: "/contact" },
  {
    label: "गोपनीयता नीति",
    englishLabel: "Privacy Policy",
    path: "/privacy-policy",
  },
  {
    label: "नियम तथा सर्तहरू",
    englishLabel: "Terms and Conditions",
    path: "/terms-and-conditions",
  },
];
