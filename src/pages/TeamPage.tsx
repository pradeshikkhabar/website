import { useCallback, useEffect, useMemo, useState } from 'react';
import { Globe, Mail, Phone, User, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useResolvedMediaUrl } from '../config/assets';
import { BRAND } from '../config/brand';
import { publicApi } from '../services/apiClient';
import { useAppSelector } from '../store/hooks';
import type { AuthorRecord } from '../types/cms';
import {
  buildAbsoluteRouteUrl,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  useDocumentSeo,
} from '../utils/seo';
import { EmptyNotice, ErrorNotice } from '../components/common/StateFeedback';
import { ContentReveal } from '../components/motion/ContentReveal';

const ROLE_PRIORITY: Array<{ match: RegExp; rank: number }> = [
  { match: /प्रधान\s*सम्पादक|editor[- ]in[- ]chief/i, rank: 1 },
  { match: /सह[- ]?सम्पादक|associate\s*editor|sub[- ]?editor/i, rank: 3 },
  { match: /सम्पादक|editor/i, rank: 2 },
  { match: /कानुनी\s*सल्लाहकार|legal\s*advisor/i, rank: 4 },
  { match: /बजार\s*व्यवस्थापक|marketing\s*manager|business/i, rank: 5 },
  { match: /विशेष\s*संवाददाता|correspondent/i, rank: 6 },
  { match: /संवाददाता|reporter/i, rank: 7 },
];

function getRoleRank(designation: string): number {
  const text = designation.trim();
  for (const rule of ROLE_PRIORITY) {
    if (rule.match.test(text)) return rule.rank;
  }
  return 99;
}

function TeamMemberCard({
  member,
  fallbackEmail,
}: {
  member: AuthorRecord;
  fallbackEmail: string;
}) {
  const avatarUrl = useResolvedMediaUrl(member.profileImage);
  const contactEmail = member.socialLinks.email?.trim() || '';
  const contactPhone = member.socialLinks.phone?.trim() || '';

  return (
    <article className="flex flex-col border border-[#E5E5E5] bg-white transition-colors hover:border-[#061B38]">
      <div className="flex items-start gap-4 p-6">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={member.name}
            className="h-20 w-20 shrink-0 border border-[#E5E5E5] bg-[#F5F6F7] object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-[#E5E5E5] bg-[#F5F6F7] text-[#F4750E]">
            <User className="h-8 w-8" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold text-[#061B38] leading-snug">
            {member.name}
          </h2>
          <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#F4750E]">
            {member.designation || 'सम्पादकीय सदस्य'}
          </p>
          {member.biography && (
            <p className="mt-2.5 text-sm text-[#444444] leading-relaxed line-clamp-3">
              {member.biography}
            </p>
          )}
        </div>
      </div>

      {/* Contact Information Bar */}
      <div className="mt-auto border-t border-[#E5E5E5] bg-[#FAFAFA] px-6 py-3.5 space-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <a
            href={`mailto:${contactEmail || fallbackEmail}`}
            className="inline-flex items-center gap-1.5 font-[family-name:var(--font-english)] font-medium text-[#061B38] hover:text-[#F4750E] break-all"
          >
            <Mail className="h-3.5 w-3.5 text-[#F4750E] shrink-0" aria-hidden="true" />
            <span>{contactEmail || fallbackEmail}</span>
          </a>

          {contactPhone && (
            <a
              href={`tel:${contactPhone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 font-[family-name:var(--font-english)] font-medium text-[#061B38] hover:text-[#F4750E]"
            >
              <Phone className="h-3.5 w-3.5 text-[#F4750E] shrink-0" aria-hidden="true" />
              <span>{contactPhone}</span>
            </a>
          )}
        </div>

        {(member.socialLinks.facebook ||
          member.socialLinks.twitter ||
          member.socialLinks.instagram ||
          member.socialLinks.website) && (
          <div className="flex flex-wrap items-center gap-3 pt-1 font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#555555]">
            {member.socialLinks.facebook && (
              <a
                href={member.socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F4750E] hover:underline"
              >
                Facebook
              </a>
            )}
            {member.socialLinks.twitter && (
              <a
                href={member.socialLinks.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F4750E] hover:underline"
              >
                X / Twitter
              </a>
            )}
            {member.socialLinks.instagram && (
              <a
                href={member.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F4750E] hover:underline"
              >
                Instagram
              </a>
            )}
            {member.socialLinks.website && (
              <a
                href={member.socialLinks.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#F4750E] hover:underline"
              >
                <Globe className="h-3 w-3" aria-hidden="true" />
                <span>Website</span>
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function TeamPage() {
  const settings = useAppSelector((state) => state.cms.settings);
  const [members, setMembers] = useState<AuthorRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const loadTeam = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    try {
      const res = await publicApi.getTeam();
      setMembers(res.items);
    } catch {
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  const sortedMembers = useMemo(
    () =>
      [...members].sort(
        (a, b) => getRoleRank(a.designation) - getRoleRank(b.designation),
      ),
    [members],
  );

  const fallbackEmail = settings.general.contactEmail || BRAND.email;

  const teamStructuredData = useMemo(
    () => [
      {
        '@type': 'AboutPage',
        url: buildAbsoluteRouteUrl('/team'),
        name: `हाम्रो टिम | ${BRAND.nepaliName}`,
        description: `${BRAND.nepaliName} (${BRAND.englishName}) को सम्पादकीय तथा समाचार टिम।`,
        inLanguage: 'ne',
        mainEntity: buildOrganizationSchema(),
      },
      buildBreadcrumbSchema([
        { name: 'गृहपृष्ठ', path: '/' },
        { name: 'हाम्रो टिम', path: '/team' },
      ]),
    ],
    [],
  );

  useDocumentSeo({
    title: `हाम्रो टिम (Our Team) | ${BRAND.nepaliName} – ${BRAND.englishName}`,
    description: `${BRAND.nepaliName} (${BRAND.englishName}) का सम्पादक, संवाददाता र टिम सदस्यहरूको नाम, पद र सम्पर्क विवरण।`,
    keywords: ['हाम्रो टिम', 'Editorial Team', BRAND.nepaliName, BRAND.englishName],
    structuredData: teamStructuredData,
  });

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#F5F6F7]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-9 sm:py-11">
          <nav
            aria-label="ब्रेडक्रम्ब"
            className="mb-3 flex items-center gap-2 text-xs text-[#777777]"
          >
            <Link to="/" className="hover:text-[#F4750E]">
              गृहपृष्ठ
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#061B38]">हाम्रो टिम</span>
          </nav>

          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#061B38]">
              हाम्रो टिम
            </h1>
            <span className="font-[family-name:var(--font-english)] text-sm font-semibold tracking-wider text-[#F4750E]">
              Our Team
            </span>
          </div>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#555555] leading-relaxed">
            सत्य, तथ्य र निष्पक्ष पत्रकारितामा समर्पित {BRAND.nepaliName} को सम्पादकीय, संवाददाता तथा व्यवस्थापन टोली।
          </p>
        </div>
      </section>

      <ContentReveal className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10 sm:py-12">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="border border-[#E5E5E5] bg-white p-6 space-y-4 animate-pulse"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-20 shrink-0 bg-[#E5E5E5]" />
                  <div className="flex-1 space-y-2.5">
                    <div className="h-5 w-2/3 bg-[#E5E5E5]" />
                    <div className="h-3.5 w-1/2 bg-[#F5F6F7]" />
                    <div className="h-3.5 w-full bg-[#F5F6F7]" />
                  </div>
                </div>
                <div className="h-8 w-full bg-[#F5F6F7]" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorNotice
            message="टिम सदस्यहरूको विवरण लोड गर्न सकिएन।"
            onRetry={() => void loadTeam()}
          />
        ) : members.length === 0 ? (
          <EmptyNotice
            title="टिम विवरण उपलब्ध छैन।"
            description="सम्पादकीय टिमका सदस्यहरू छिट्टै अद्यावधिक गरिनेछन्।"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedMembers.map((member) => (
              <TeamMemberCard
                key={member.id}
                member={member}
                fallbackEmail={fallbackEmail}
              />
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border border-[#E5E5E5] bg-[#F5F6F7] p-6">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-[#F4750E] shrink-0" aria-hidden="true" />
            <p className="text-sm text-[#061B38]">
              समाचार सुझाव, प्रेस विज्ञप्ति वा संस्थागत सम्पर्कका लागि हाम्रो सम्पर्क पृष्ठ प्रयोग गर्नुहोस्।
            </p>
          </div>
          <Link
            to="/contact"
            className="inline-flex min-h-[40px] items-center bg-[#F4750E] px-5 text-xs sm:text-sm font-semibold text-white hover:bg-[#D45F00] transition-colors"
          >
            सम्पर्क गर्नुहोस्
          </Link>
        </div>
      </ContentReveal>
    </div>
  );
}
