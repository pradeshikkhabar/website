import { useMemo } from 'react';
import { Mail, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { BRAND } from '../config/brand';
import { useAppSelector } from '../store/hooks';
import {
  buildAbsoluteRouteUrl,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  useDocumentSeo,
} from '../utils/seo';

export function AboutPage() {
  const categories = useAppSelector((state) => state.cms.categories);
  const general = useAppSelector((state) => state.cms.settings.general);
  const activeCategories = categories.filter((c) => c.isActive);

  const aboutStructuredData = useMemo(
    () => [
      {
        '@type': 'AboutPage',
        url: buildAbsoluteRouteUrl('/about'),
        name: `हाम्रो बारेमा | ${BRAND.nepaliName}`,
        description: `${BRAND.company} (${general.location || BRAND.location}) द्वारा सञ्चालित डिजिटल समाचार पोर्टल प्रदेशिक खबरको परिचय र सम्पादकीय मूल्यमान्यता।`,
        inLanguage: 'ne',
        mainEntity: buildOrganizationSchema({
          email: general.contactEmail || BRAND.email,
          location: general.location || BRAND.location,
        }),
      },
      buildBreadcrumbSchema([
        { name: 'गृहपृष्ठ', path: '/' },
        { name: 'हाम्रो बारेमा', path: '/about' },
      ]),
    ],
    [general.contactEmail, general.location]
  );

  useDocumentSeo({
    title: `हाम्रो बारेमा | ${general.nepaliBrandName || BRAND.nepaliName} – ${general.siteName || BRAND.englishName}`,
    description: `${BRAND.company} (${general.location || BRAND.location}) द्वारा सञ्चालित डिजिटल समाचार पोर्टल प्रदेशिक खबरको परिचय, उद्देश्य र सम्पादकीय मूल्यमान्यता।`,
    keywords: [
      'हाम्रो बारेमा',
      BRAND.company,
      BRAND.nepaliName,
      BRAND.englishName,
      'Birgunj Media',
    ],
    structuredData: aboutStructuredData,
  });

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#F5F6F7]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-9 sm:py-11">
          <nav aria-label="ब्रेडक्रम्ब" className="mb-3 flex items-center gap-2 text-xs text-[#777777]">
            <Link to="/" className="hover:text-[#F4750E]">
              गृहपृष्ठ
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#061B38]">हाम्रो बारेमा</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#061B38]">
            हाम्रो बारेमा
          </h1>
          <p className="mt-2 font-[family-name:var(--font-english)] text-sm font-semibold tracking-wider text-[#F4750E]">
            About {BRAND.company}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 max-w-[68ch] space-y-6 text-[16px] leading-[1.85] text-[#252525]">
            <p className="text-lg font-semibold text-[#061B38]">
              {BRAND.nepaliName} ({BRAND.englishName}) — {BRAND.tagline}
            </p>

            <p>
              <strong>{BRAND.company}</strong> ({BRAND.companyNepali}) द्वारा सञ्चालित{' '}
              <strong>{BRAND.nepaliName}</strong> नेपालको वीरगञ्ज, पर्साबाट प्रकाशित डिजिटल समाचार
              तथा सूचना माध्यम हो। यसको उद्देश्य नागरिकका लागि विश्वसनीय समाचार, सार्वजनिक सरोकारका
              सूचना र सन्तुलित पत्रकारिता प्रस्तुत गर्नु हो।
            </p>

            <h2 className="pt-2 text-xl font-bold text-[#061B38] border-b border-[#E5E5E5] pb-2">
              सम्पादकीय दृष्टिकोण
            </h2>
            <p>
              हाम्रो प्रकाशन सत्य, तथ्य र निष्पक्षताको आधारभूत पत्रकारिता मूल्यमान्यतामा केन्द्रित छ।
              समाचार संकलन, सम्पादन र प्रकाशनका क्रममा सन्तुलन, स्पष्टता र सार्वजनिक उत्तरदायित्वलाई
              प्राथमिकता दिइन्छ।
            </p>

            <ul className="space-y-2.5 pl-5 list-disc text-[#333333]">
              <li>तथ्यमा आधारित र सन्तुलित समाचार प्रस्तुति।</li>
              <li>स्थानीय, प्रादेशिक, राष्ट्रिय तथा अन्तर्राष्ट्रिय सरोकारका विषयमा समान ध्यान।</li>
              <li>सरल, शुद्ध र पठनीय नेपाली भाषाको प्रयोग।</li>
              <li>पाठकको विश्वास र सार्वजनिक हितप्रति उत्तरदायी डिजिटल प्रकाशन।</li>
            </ul>

            <h2 className="pt-2 text-xl font-bold text-[#061B38] border-b border-[#E5E5E5] pb-2">
              समाचार क्षेत्रहरू
            </h2>
            <p>
              पोर्टलले मुख्य रूपमा निम्न विषयगत वर्गहरूमा समाचार तथा सूचना समेट्छ:
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {activeCategories.map((category) => (
                <Link
                  key={category.slug}
                  to={`/category/${category.slug}`}
                  className="font-semibold text-[#F4750E] hover:underline"
                >
                  {category.nepaliName} ({category.englishName})
                </Link>
              ))}
            </div>
          </div>

          {/* Institutional Facts Card */}
          <aside className="lg:col-span-4 border border-[#E5E5E5] bg-[#F5F6F7] p-6">
            <div className="mb-5 flex justify-center border-b border-[#E5E5E5] bg-white px-4 py-5">
              <BrandLogo
                variant="primary"
                size="medium"
                showTagline
                linkToHome={false}
              />
            </div>

            <h2 className="border-t-2 border-t-[#F4750E] border-b border-b-[#E5E5E5] pt-2.5 pb-2 text-base font-bold text-[#061B38]">
              संस्थागत विवरण
            </h2>

            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-xs font-semibold text-[#777777]">प्रकाशन नाम</dt>
                <dd className="mt-0.5 font-bold text-[#061B38]">
                  {BRAND.nepaliName} ({BRAND.englishName})
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#777777]">कम्पनी</dt>
                <dd className="mt-0.5 font-[family-name:var(--font-english)] font-medium text-[#061B38]">
                  {BRAND.company}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#777777]">ठेगाना</dt>
                <dd className="mt-0.5 flex items-center gap-2 text-[#061B38]">
                  <MapPin className="h-4 w-4 text-[#F4750E] shrink-0" aria-hidden="true" />
                  <span>{general.location || BRAND.location}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#777777]">आधिकारिक इमेल</dt>
                <dd className="mt-0.5 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#F4750E] shrink-0" aria-hidden="true" />
                  <a
                    href={`mailto:${general.contactEmail || BRAND.email}`}
                    className="font-[family-name:var(--font-english)] font-medium text-[#F4750E] hover:underline break-all"
                  >
                    {general.contactEmail || BRAND.email}
                  </a>
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-[#E5E5E5] pt-5">
              <Link
                to="/contact"
                className="inline-flex w-full min-h-[44px] items-center justify-center bg-[#061B38] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#F4750E]"
              >
                सम्पर्क पृष्ठमा जानुहोस्
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
