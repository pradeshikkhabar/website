import { useMemo, useState, type FormEvent } from 'react';
import { Info, Mail, MapPin, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '../config/brand';
import { publicApi } from '../services/apiClient';
import { extractErrorMessage } from '../utils/errorUtils';
import {
  buildAbsoluteRouteUrl,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  useDocumentSeo,
} from '../utils/seo';
import { SearchSelect, type SearchSelectOption } from '../components/common/SearchSelect';

const CONTACT_DEPARTMENTS: SearchSelectOption[] = [
  {
    value: 'editorial',
    label: 'सम्पादकीय डेस्क',
    description: 'Editorial Desk & Corrections',
    keywords: 'editorial desk newsroom correction सम्पादकीय',
  },
  {
    value: 'news-tip',
    label: 'समाचार सुझाव तथा प्रेस विज्ञप्ति',
    description: 'News Tips & Press Releases',
    keywords: 'news tip press release समाचार सुझाव प्रेस विज्ञप्ति',
  },
  {
    value: 'advertising',
    label: 'विज्ञापन तथा व्यावसायिक साझेदारी',
    description: 'Advertising & Sponsorship',
    keywords: 'advertising business partnership विज्ञापन साझेदारी',
  },
  {
    value: 'technical',
    label: 'प्राविधिक सहयोग',
    description: 'Website & Technical Support',
    keywords: 'technical support bug website प्राविधिक सहयोग',
  },
  {
    value: 'general',
    label: 'सामान्य सोधपुछ',
    description: 'General Inquiry',
    keywords: 'general inquiry contact सामान्य सोधपुछ',
  },
];

interface ContactFormState {
  name: string;
  email: string;
  department: string;
  subject: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export function ContactPage() {
  const [form, setForm] = useState<ContactFormState>({
    name: '',
    email: '',
    department: 'editorial',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const contactStructuredData = useMemo(
    () => [
      {
        '@type': 'ContactPage',
        url: buildAbsoluteRouteUrl('/contact'),
        name: `सम्पर्क | ${BRAND.nepaliName}`,
        description: `${BRAND.company}, ${BRAND.location} सँग सम्पर्क गर्न आधिकारिक इमेल ${BRAND.email} वा सम्पर्क फारम प्रयोग गर्नुहोस्।`,
        inLanguage: 'ne',
        mainEntity: {
          ...buildOrganizationSchema(),
          contactPoint: [
            {
              '@type': 'ContactPoint',
              contactType: 'editorial',
              email: BRAND.email,
              areaServed: 'NP',
              availableLanguage: ['Nepali', 'English'],
            },
          ],
        },
      },
      buildBreadcrumbSchema([
        { name: 'गृहपृष्ठ', path: '/' },
        { name: 'सम्पर्क', path: '/contact' },
      ]),
    ],
    []
  );

  useDocumentSeo({
    title: `सम्पर्क | ${BRAND.nepaliName} – ${BRAND.englishName}`,
    description: `${BRAND.company}, ${BRAND.location} सँग सम्पर्क गर्न आधिकारिक इमेल ${BRAND.email} वा सम्पर्क फारम प्रयोग गर्नुहोस्।`,
    keywords: ['सम्पर्क', 'Contact Pradeshik Khabar', BRAND.nepaliName, BRAND.location],
    structuredData: contactStructuredData,
  });

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'कृपया कम्तीमा २ अक्षरको पूरा नाम लेख्नुहोस्।';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!form.email.trim() || !emailPattern.test(form.email.trim())) {
      nextErrors.email = 'कृपया मान्य इमेल ठेगाना लेख्नुहोस्।';
    }
    if (!form.subject.trim() || form.subject.trim().length < 3) {
      nextErrors.subject = 'कृपया सन्देशको विषय लेख्नुहोस्।';
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = 'कृपया कम्तीमा १० अक्षरको सन्देश लेख्नुहोस्।';
    }
    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    setSubmitError(null);
    if (Object.keys(validationErrors).length > 0) {
      setSubmittedNotice(false);
      return;
    }

    setSubmitting(true);
    try {
      await publicApi.submitEnquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        department: form.department,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSubmittedNotice(true);
      setForm({
        name: '',
        email: '',
        department: 'editorial',
        subject: '',
        message: '',
      });
    } catch (err) {
      setSubmittedNotice(false);
      setSubmitError(
        extractErrorMessage(err, 'सन्देश पठाउन समस्या भयो। कृपया पुनः प्रयास गर्नुहोस्।'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedDepartmentLabel =
    CONTACT_DEPARTMENTS.find((d) => d.value === form.department)?.label ?? 'सम्पादकीय डेस्क';

  const mailtoHref = `mailto:${BRAND.email}?subject=${encodeURIComponent(
    `[${selectedDepartmentLabel}] ${form.subject || 'Pradeshik Khabar Inquiry'}`
  )}&body=${encodeURIComponent(
    `Name: ${form.name}\nEmail: ${form.email}\nDepartment: ${selectedDepartmentLabel}\n\n${form.message}`
  )}`;

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#F5F6F7]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-9 sm:py-11">
          <nav aria-label="ब्रेडक्रम्ब" className="mb-3 flex items-center gap-2 text-xs text-[#777777]">
            <Link to="/" className="hover:text-[#F4750E]">
              गृहपृष्ठ
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#061B38]">सम्पर्क</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#061B38]">
            सम्पर्क
          </h1>
          <p className="mt-2 font-[family-name:var(--font-english)] text-sm font-semibold tracking-wider text-[#F4750E]">
            Contact Us
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Contact Information */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#061B38]">
                {BRAND.company}
              </h2>
              <p className="mt-1 text-sm text-[#555555]">
                {BRAND.nepaliName} — {BRAND.tagline}
              </p>
            </div>

            <div className="space-y-4 border-y border-[#E5E5E5] py-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[#F4750E] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#061B38]">ठेगाना</p>
                  <p className="text-[#555555]">{BRAND.location}</p>
                  <p className="text-[#777777] text-xs">{BRAND.locationNepali}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-[#F4750E] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#061B38]">आधिकारिक इमेल</p>
                  <a
                    href={`mailto:${BRAND.email}`}
                    className="font-[family-name:var(--font-english)] font-medium text-[#F4750E] hover:underline break-all"
                  >
                    {BRAND.email}
                  </a>
                </div>
              </div>
            </div>

            <div className="border border-[#E5E5E5] bg-[#F5F6F7] p-4 text-xs sm:text-sm text-[#444444] leading-relaxed">
              <div className="flex items-start gap-2.5">
                <Info className="h-4 w-4 text-[#F4750E] shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  समाचार सुझाव, सम्पादकीय पत्राचार वा संस्थागत सम्पर्कका लागि आधिकारिक इमेल{' '}
                  <a
                    href={`mailto:${BRAND.email}`}
                    className="font-[family-name:var(--font-english)] font-semibold text-[#061B38] underline"
                  >
                    {BRAND.email}
                  </a>{' '}
                  मार्फत सिधै सम्पर्क गर्न सक्नुहुन्छ।
                </p>
              </div>
            </div>
          </div>

          {/* Validated Contact Form */}
          <div className="lg:col-span-7 border border-[#E5E5E5] p-6 sm:p-8">
            <h2 className="text-xl font-bold text-[#061B38]">सन्देश पठाउनुहोस्</h2>
            <p className="mt-1 text-sm text-[#555555]">
              तलका आवश्यक विवरण भरेर सम्पादकीय डेस्क वा व्यवस्थापन टोलीलाई सम्पर्क गर्नुहोस्।
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-sm font-semibold text-[#061B38]"
                  >
                    पूरा नाम <span className="text-[#F4750E]">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, name: e.target.value }));
                      setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    aria-invalid={Boolean(errors.name)}
                    className="mt-1.5 h-11 w-full border border-[#CCCCCC] px-3.5 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
                    placeholder="तपाईँको नाम"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-[#F4750E]">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-semibold text-[#061B38]"
                  >
                    इमेल ठेगाना <span className="text-[#F4750E]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, email: e.target.value }));
                      setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    aria-invalid={Boolean(errors.email)}
                    className="mt-1.5 h-11 w-full border border-[#CCCCCC] px-3.5 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none font-[family-name:var(--font-english)]"
                    placeholder="name@example.com"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs font-medium text-[#F4750E]">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="contact-department"
                    className="block text-sm font-semibold text-[#061B38]"
                  >
                    सम्पर्क विभाग
                  </label>
                  <SearchSelect
                    id="contact-department"
                    ariaLabel="सम्पर्क विभाग छान्नुहोस्"
                    value={form.department}
                    onChange={(val) =>
                      setForm((prev) => ({ ...prev, department: val }))
                    }
                    options={CONTACT_DEPARTMENTS}
                    searchPlaceholder="विभाग खोज्नुहोस्..."
                    emptyText="कुनै विभाग फेला परेन"
                    size="md"
                    className="mt-1.5 w-full"
                    triggerClassName="h-11"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-sm font-semibold text-[#061B38]"
                  >
                    विषय <span className="text-[#F4750E]">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={form.subject}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, subject: e.target.value }));
                      setErrors((prev) => ({ ...prev, subject: undefined }));
                    }}
                    aria-invalid={Boolean(errors.subject)}
                    className="mt-1.5 h-11 w-full border border-[#CCCCCC] px-3.5 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
                    placeholder="सन्देशको विषय"
                  />
                  {errors.subject && (
                    <p className="mt-1 text-xs font-medium text-[#F4750E]">
                      {errors.subject}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-sm font-semibold text-[#061B38]"
                >
                  सन्देश <span className="text-[#F4750E]">*</span>
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={form.message}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, message: e.target.value }));
                    setErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                  aria-invalid={Boolean(errors.message)}
                  className="mt-1.5 w-full border border-[#CCCCCC] p-3.5 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
                  placeholder="तपाईँको सन्देश यहाँ लेख्नुहोस्..."
                />
                {errors.message && (
                  <p className="mt-1 text-xs font-medium text-[#F4750E]">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center gap-2 bg-[#F4750E] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#D45F00] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? 'पठाउँदैछ...' : 'सन्देश पठाउनुहोस्'}</span>
                </button>
              </div>
            </form>

            {submitError && (
              <div
                role="alert"
                className="mt-6 border border-[#F4750E] bg-[#FFF7ED] p-4 text-sm text-[#061B38]"
              >
                <p className="font-semibold text-[#D45F00]">{submitError}</p>
              </div>
            )}

            {submittedNotice && (
              <div
                role="status"
                className="mt-6 border border-[#16A34A] bg-[#F0FDF4] p-5 text-sm text-[#061B38]"
              >
                <p className="font-bold text-[#15803D]">
                  धन्यवाद! तपाईँको सन्देश सफलतापूर्वक दर्ता भएको छ।
                </p>
                <p className="mt-1.5 text-[#444444] leading-relaxed">
                  हाम्रो सम्पादकीय वा सम्बन्धित टोलीले छिट्टै तपाईँलाई जवाफ पठाउनेछ। आवश्यक परेमा सिधै{' '}
                  <a
                    href={mailtoHref}
                    className="font-[family-name:var(--font-english)] font-semibold text-[#F4750E] hover:underline"
                  >
                    {BRAND.email}
                  </a>{' '}
                  मा पनि सम्पर्क गर्न सक्नुहुन्छ।
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
