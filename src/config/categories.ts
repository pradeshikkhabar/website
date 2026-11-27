import type { CategoryConfig, CategorySlug } from "../types/news";

export const CATEGORIES: CategoryConfig[] = [
  {
    slug: "politics",
    nepaliName: "राजनीति",
    englishName: "Politics",
    description:
      "संसदीय अभ्यास, नीति निर्माण, संघीय शासन प्रणाली, राजनीतिक संवाद र सार्वजनिक प्रशासनसम्बन्धी समाचार तथा विश्लेषण।",
    seoTitle: "राजनीति समाचार | प्रदेशिक खबर – Pradeshik Khabar",
    seoDescription:
      "नेपालको संघीय, प्रादेशिक तथा स्थानीय राजनीति, नीतिगत बहस र संसदीय गतिविधिका निष्पक्ष समाचार।",
  },
  {
    slug: "society",
    nepaliName: "समाज",
    englishName: "Society",
    description:
      "शिक्षा, जनस्वास्थ्य, नागरिक सरोकार, सामुदायिक पहल, पर्यावरण र सामाजिक रूपान्तरणका विषयमा केन्द्रित समाचार।",
    seoTitle: "समाज समाचार | प्रदेशिक खबर – Pradeshik Khabar",
    seoDescription:
      "समाज, शिक्षा, स्वास्थ्य, सामुदायिक विकास र जनसरोकारका विश्वसनीय नेपाली समाचार।",
  },
  {
    slug: "economy",
    nepaliName: "अर्थतन्त्र",
    englishName: "Economy",
    description:
      "उद्योग, वाणिज्य, भन्सार तथा पारवहन, कृषि अर्थतन्त्र, बैंकिङ, बजार व्यवस्था र आर्थिक नीतिसम्बन्धी समाचार।",
    seoTitle: "अर्थतन्त्र समाचार | प्रदेशिक खबर – Pradeshik Khabar",
    seoDescription:
      "नेपालको अर्थतन्त्र, वीरगञ्ज व्यापार कोरिडोर, उद्योग, वाणिज्य र वित्तीय क्षेत्रका ताजा समाचार।",
  },
  {
    slug: "province",
    nepaliName: "प्रदेश समाचार",
    englishName: "Province News",
    description:
      "वीरगञ्ज, पर्सा, मधेश प्रदेश र देशका सबै सातै प्रदेशका स्थानीय सरकार, विकास निर्माण र प्रादेशिक सरोकारका समाचार।",
    seoTitle: "प्रदेश समाचार | प्रदेशिक खबर – Pradeshik Khabar",
    seoDescription:
      "वीरगञ्ज, पर्सा र सबै प्रदेशका स्थानीय तह, विकास पूर्वाधार र प्रादेशिक जनसरोकारका समाचार।",
  },
  {
    slug: "national",
    nepaliName: "देश",
    englishName: "National",
    description:
      "राष्ट्रिय पूर्वाधार, यातायात, ऊर्जा, कानुनी व्यवस्था, सार्वजनिक सेवा र देशव्यापी महत्त्वका प्रमुख समाचार।",
    seoTitle: "देश समाचार | प्रदेशिक खबर – Pradeshik Khabar",
    seoDescription:
      "देशभरका प्रमुख राष्ट्रिय घटनाक्रम, पूर्वाधार विकास र सार्वजनिक सेवाका विश्वसनीय समाचार।",
  },
  {
    slug: "international",
    nepaliName: "अन्तर्राष्ट्रिय",
    englishName: "International",
    description:
      "विश्व कूटनीति, क्षेत्रीय सहकार्य, दक्षिण एसियाली मामिला, जलवायु संवाद र अन्तर्राष्ट्रिय अर्थ–राजनीतिका समाचार।",
    seoTitle: "अन्तर्राष्ट्रिय समाचार | प्रदेशिक खबर – Pradeshik Khabar",
    seoDescription:
      "अन्तर्राष्ट्रिय कूटनीति, क्षेत्रीय सहकार्य र विश्वव्यापी घटनाक्रमका सन्तुलित नेपाली समाचार।",
  },
  {
    slug: "sports",
    nepaliName: "खेलकुद",
    englishName: "Sports",
    description:
      "क्रिकेट, फुटबल, एथलेटिक्स, स्थानीय खेल पूर्वाधार तथा राष्ट्रिय–अन्तर्राष्ट्रिय खेलकुद गतिविधिका समाचार।",
    seoTitle: "खेलकुद समाचार | प्रदेशिक खबर – Pradeshik Khabar",
    seoDescription:
      "नेपाली क्रिकेट, फुटबल र विविध खेलकुद प्रतियोगिता तथा पूर्वाधार विकासका ताजा समाचार।",
  },
  {
    slug: "entertainment",
    nepaliName: "मनोरञ्जन",
    englishName: "Entertainment",
    description:
      "नेपाली कला, संस्कृति, लोकसंगीत, मिथिला तथा परम्परागत चित्रकला, साहित्य र चलचित्र क्षेत्रका समाचार।",
    seoTitle: "मनोरञ्जन तथा कला समाचार | प्रदेशिक खबर – Pradeshik Khabar",
    seoDescription:
      "नेपाली कला, संस्कृति, साहित्य, संगीत र चलचित्र क्षेत्रका सिर्जनात्मक तथा विश्वसनीय समाचार।",
  },
];

export const CATEGORY_MAP: Record<CategorySlug, CategoryConfig> =
  CATEGORIES.reduce(
    (acc, item) => {
      acc[item.slug] = item;
      return acc;
    },
    {} as Record<CategorySlug, CategoryConfig>,
  );
