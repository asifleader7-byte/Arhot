import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import type {
  EarningSite,
  GeneralConfig,
  Language,
  RiskLevel,
  SiteCategory,
  VerificationStatus,
} from '../../types';
import { toAdminError } from '../../lib/adminErrors';
import {
  deleteEarningSite,
  deleteStarterDemoSites,
  saveEarningSite,
  saveSiteVideoLink,
} from '../../lib/dataService';
import { tr } from '../../lib/i18n';
import { uploadMediaFile } from '../../lib/mediaUpload';
import {
  isSafeHttpUrl,
  isTelegramUrl,
  isYouTubeUrl,
  resolveDirectImageUrl,
  siteInputSchema,
  splitCommaList,
} from '../../lib/validation';
import { ImageUrlPreview } from '../ImageUrlPreview';

interface AdminSitesPanelProps {
  lang: Language;
  sites: EarningSite[];
  categories: SiteCategory[];
  general: GeneralConfig;
  onRefresh: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

interface SiteFormState {
  id?: string;
  name: string;
  logoUrl: string;
  description: string;
  categoryId: string;
  howItWorks: string;
  earningMethods: string;
  minimumWithdrawal: string;
  minimumWithdrawalUsd: string;
  paymentMethods: string;
  supportedCountries: string;
  ageRequirement: string;
  investmentRequired: boolean;
  investmentDetails: string;
  feesInfo: string;
  riskLevel: RiskLevel;
  riskInformation: string;
  paymentProofUrl: string;
  paymentProofNote: string;
  referralLink: string;
  videoUrl: string;
  verificationStatus: VerificationStatus;
  lastVerifiedDate: string;
  featured: boolean;
  published: boolean;
}

function emptyForm(categories: SiteCategory[]): SiteFormState {
  return {
    name: '',
    logoUrl: '',
    description: '',
    categoryId: categories[0]?.id || 'free-earning',
    howItWorks: '',
    earningMethods: '',
    minimumWithdrawal: '',
    minimumWithdrawalUsd: '',
    paymentMethods: '',
    supportedCountries: 'Worldwide',
    ageRequirement: '18+',
    investmentRequired: false,
    investmentDetails: '',
    feesInfo: '',
    riskLevel: 'unknown',
    riskInformation: '',
    paymentProofUrl: '',
    paymentProofNote: '',
    referralLink: '',
    videoUrl: '',
    verificationStatus: 'unverified',
    lastVerifiedDate: new Date().toISOString().slice(0, 10),
    featured: false,
    published: true,
  };
}

export const AdminSitesPanel: React.FC<AdminSitesPanelProps> = ({
  lang,
  sites,
  categories,
  general,
  onRefresh,
  onNotify,
}) => {
  const [editing, setEditing] = useState<SiteFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [removingDemos, setRemovingDemos] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'proof' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const starterDemoIds = sites.filter((s) => s.id.startsWith('starter-')).map((s) => s.id);

  const openEdit = (site: EarningSite) => {
    setError('');
    setEditing({
      id: site.id,
      name: site.name,
      logoUrl: site.logoUrl || '',
      description: site.description,
      categoryId: site.categoryId,
      howItWorks: site.howItWorks || '',
      earningMethods: site.earningMethods.join(', '),
      minimumWithdrawal: site.minimumWithdrawal || '',
      minimumWithdrawalUsd:
        typeof site.minimumWithdrawalUsd === 'number' ? String(site.minimumWithdrawalUsd) : '',
      paymentMethods: site.paymentMethods.join(', '),
      supportedCountries: site.supportedCountries.join(', '),
      ageRequirement: site.ageRequirement || '',
      investmentRequired: site.investmentRequired,
      investmentDetails: site.investmentDetails || '',
      feesInfo: site.feesInfo || '',
      riskLevel: site.riskLevel,
      riskInformation: site.riskInformation || '',
      paymentProofUrl: site.paymentProofUrl || '',
      paymentProofNote: site.paymentProofNote || '',
      referralLink: site.referralLink,
      videoUrl: general.siteVideoLinks?.[site.id] || '',
      verificationStatus: site.verificationStatus,
      lastVerifiedDate: site.lastVerifiedDate || '',
      featured: site.featured,
      published: site.published,
    });
  };

  const handleFileUpload = async (field: 'logo' | 'proof', file: File) => {
    if (!editing) return;
    setUploading(field);
    setError('');
    try {
      const res = await uploadMediaFile(file, field === 'logo' ? 'logos' : 'thumbnails');
      setEditing((prev) =>
        prev
          ? field === 'logo'
            ? { ...prev, logoUrl: res.url }
            : { ...prev, paymentProofUrl: res.url }
          : null
      );
      onNotify(
        tr(lang, 'Success! Image uploaded.', 'সাকসেসফুল! ছবি আপলোড হয়েছে।'),
        'success'
      );
    } catch (err) {
      const msg = toAdminError(err, lang);
      setError(msg);
      onNotify(msg, 'error');
    } finally {
      setUploading(null);
    }
  };

  const handleRemoveDemos = async () => {
    setRemovingDemos(true);
    setError('');
    try {
      const count = await deleteStarterDemoSites(starterDemoIds);
      onNotify(
        tr(
          lang,
          `Success! ${count} demo sites removed.`,
          `সাকসেসফুল! ${count}টি ডেমো সাইট মুছে ফেলা হয়েছে।`
        ),
        'success'
      );
      onRefresh();
    } catch (err) {
      const msg = toAdminError(err, lang);
      setError(msg);
      onNotify(msg, 'error');
    } finally {
      setRemovingDemos(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');

    const parsedNum = editing.minimumWithdrawalUsd.trim()
      ? Number(editing.minimumWithdrawalUsd)
      : undefined;

    const payload = {
      name: editing.name,
      logoUrl: resolveDirectImageUrl(editing.logoUrl) || editing.logoUrl.trim(),
      description: editing.description,
      categoryId: editing.categoryId,
      howItWorks: editing.howItWorks,
      earningMethods: splitCommaList(editing.earningMethods, 15),
      minimumWithdrawal: editing.minimumWithdrawal,
      minimumWithdrawalUsd:
        typeof parsedNum === 'number' && Number.isFinite(parsedNum) ? parsedNum : undefined,
      paymentMethods: splitCommaList(editing.paymentMethods, 20),
      supportedCountries: splitCommaList(editing.supportedCountries, 60),
      ageRequirement: editing.ageRequirement,
      investmentRequired: editing.investmentRequired,
      investmentDetails: editing.investmentDetails,
      feesInfo: editing.feesInfo,
      riskLevel: editing.riskLevel,
      riskInformation: editing.riskInformation,
      paymentProofUrl: isTelegramUrl(editing.paymentProofUrl)
        ? editing.paymentProofUrl.trim()
        : resolveDirectImageUrl(editing.paymentProofUrl) || editing.paymentProofUrl.trim(),
      paymentProofNote: editing.paymentProofNote,
      referralLink: editing.referralLink,
      verificationStatus: editing.verificationStatus,
      lastVerifiedDate: editing.lastVerifiedDate,
      featured: editing.featured,
      published: editing.published,
    };

    const validated = siteInputSchema.safeParse(payload);
    if (!validated.success) {
      const msg = toAdminError(
        validated.error.issues[0]?.message || tr(lang, 'Invalid input.', 'তথ্য সঠিক নয়।'),
        lang
      );
      setError(msg);
      return;
    }

    const trimmedVideo = editing.videoUrl.trim();
    if (trimmedVideo && !isSafeHttpUrl(trimmedVideo)) {
      setError(
        tr(
          lang,
          'YouTube video link must start with https:// or http://',
          'ইউটিউব ভিডিও লিংকটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।'
        )
      );
      return;
    }

    setSaving(true);
    try {
      const savedId = await saveEarningSite({ id: editing.id, ...validated.data });
      const prevVideo = general.siteVideoLinks?.[savedId] || '';
      if (trimmedVideo !== prevVideo) {
        await saveSiteVideoLink(savedId, trimmedVideo, general);
      }
      onNotify(
        editing.id
          ? tr(lang, 'Success! Website updated.', 'সাকসেসফুল! ওয়েবসাইট আপডেট হয়েছে।')
          : tr(lang, 'Success! Website added.', 'সাকসেসফুল! নতুন ওয়েবসাইট যুক্ত হয়েছে।'),
        'success'
      );
      setEditing(null);
      onRefresh();
    } catch (err) {
      const msg = toAdminError(err, lang);
      setError(msg);
      onNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (site: EarningSite) => {
    try {
      await deleteEarningSite(site.id);
      setConfirmDeleteId(null);
      onNotify(
        tr(lang, `Success! "${site.name}" deleted.`, `সাকসেসফুল! "${site.name}" মুছে ফেলা হয়েছে।`),
        'success'
      );
      onRefresh();
    } catch (err) {
      const msg = toAdminError(err, lang);
      setError(msg);
      onNotify(msg, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
            {tr(lang, `Earning Websites (${sites.length})`, `আর্নিং ওয়েবসাইট (${sites.length})`)}
          </h2>
          <p className="text-xs text-[#65316B]">
            {tr(
              lang,
              'Add platforms, update referral links, verification status, and payment proofs.',
              'ওয়েবসাইট যোগ করুন, রেফারেল লিংক ও ভেরিফিকেশন আপডেট করুন এবং পেমেন্ট প্রুফ সেভ করুন।'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {starterDemoIds.length > 0 && (
            <button
              type="button"
              disabled={removingDemos}
              onClick={() => void handleRemoveDemos()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              {removingDemos
                ? tr(lang, 'Removing...', 'মুছে ফেলা হচ্ছে...')
                : tr(
                    lang,
                    `Remove ${starterDemoIds.length} Demo Sites`,
                    `সব ডেমো সাইট মুছুন (${starterDemoIds.length})`
                  )}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setError('');
              setEditing(emptyForm(categories));
            }}
            className="btn-neon-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            <Plus className="h-4 w-4" />
            {tr(lang, 'Add Website', 'নতুন ওয়েবসাইট যুক্ত করুন')}
          </button>
        </div>
      </div>

      {error && !editing && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800 leading-relaxed">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="glass-surface overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#7C3AED]/15 bg-white/50 text-xs uppercase text-[#65316B]">
                <th className="px-4 py-3">{tr(lang, 'Website', 'ওয়েবসাইট')}</th>
                <th className="px-4 py-3">{tr(lang, 'Category', 'ক্যাটাগরি')}</th>
                <th className="px-4 py-3">{tr(lang, 'Type', 'ধরন')}</th>
                <th className="px-4 py-3">{tr(lang, 'Status', 'স্ট্যাটাস')}</th>
                <th className="px-4 py-3 text-right">{tr(lang, 'Actions', 'অ্যাকশন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7C3AED]/10">
              {sites.map((site) => {
                const cat = categories.find((c) => c.id === site.categoryId);
                return (
                  <tr key={site.id} className="hover:bg-white/45">
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#2D0A31]">
                        <span>{site.name}</span>
                        {general.siteVideoLinks?.[site.id] && (
                          <span
                            title={tr(lang, 'Has YouTube tutorial link', 'ইউটিউব ভিডিও লিংক যুক্ত আছে')}
                            className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-700"
                          >
                            <Youtube className="h-2.5 w-2.5" /> YT
                          </span>
                        )}
                        {isTelegramUrl(site.paymentProofUrl) && (
                          <span
                            title={tr(lang, 'Has Telegram proof link', 'টেলিগ্রাম প্রুফ লিংক যুক্ত আছে')}
                            className="inline-flex items-center gap-0.5 rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-700"
                          >
                            <Send className="h-2.5 w-2.5" /> TG
                          </span>
                        )}
                      </div>
                      <a
                        href={site.referralLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[#7C3AED] hover:underline"
                      >
                        {tr(lang, 'Open link', 'লিংক দেখুন')} <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C2563]">
                      {lang === 'bn' ? cat?.nameBn || cat?.name || site.categoryId : cat?.name || site.categoryId}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {site.investmentRequired ? (
                        <span className="text-[#C2410C]">{tr(lang, 'Investment', 'ইনভেস্টমেন্ট')}</span>
                      ) : (
                        <span className="text-[#6D28D9]">{tr(lang, 'Free', 'ফ্রি')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold">
                      <span
                        className={`inline-flex items-center gap-1 capitalize ${
                          site.verificationStatus === 'verified'
                            ? 'text-emerald-700'
                            : site.verificationStatus === 'warning'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {site.verificationStatus === 'verified' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldAlert className="h-3.5 w-3.5" />
                        )}
                        {site.verificationStatus}
                      </span>
                      {!site.published && (
                        <span className="ml-2 text-[11px] text-[#65316B]">
                          {tr(lang, '(Draft)', '(ড্রাফট)')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(site)}
                        className="mr-1.5 rounded-lg bg-white/80 p-2 text-[#7C3AED] hover:bg-white"
                        aria-label={tr(lang, 'Edit site', 'সাইট এডিট')}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {confirmDeleteId === site.id ? (
                        <span className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleDelete(site)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700"
                          >
                            {tr(lang, 'Delete', 'মুছুন')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg bg-white/80 px-2 py-1 text-xs font-bold text-[#5C2563]"
                          >
                            {tr(lang, 'No', 'না')}
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(site.id)}
                          className="rounded-lg bg-white/80 p-2 text-rose-600 hover:bg-rose-50"
                          aria-label={tr(lang, 'Delete site', 'সাইট মুছুন')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D0A31]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-surface-strong relative max-h-[92svh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 sm:p-8">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="absolute right-4 top-4 rounded-xl p-1.5 text-[#65316B] hover:bg-white"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="font-display text-2xl font-extrabold text-[#2D0A31]">
              {editing.id
                ? tr(lang, 'Edit Website', 'ওয়েবসাইট এডিট করুন')
                : tr(lang, 'Add Earning Website', 'নতুন আর্নিং ওয়েবসাইট যুক্ত করুন')}
            </h3>

            <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Website Name *', 'ওয়েবসাইটের নাম *')}
                </label>
                <input
                  className="input-glass"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Category *', 'ক্যাটাগরি *')}
                </label>
                <select
                  className="input-glass"
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'bn' && c.nameBn ? `${c.nameBn} (${c.name})` : c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Referral Link (https://...) *', 'রেফারেল লিংক (https://...) *')}
                </label>
                <input
                  type="url"
                  className="input-glass font-mono text-xs"
                  value={editing.referralLink}
                  onChange={(e) => setEditing({ ...editing, referralLink: e.target.value })}
                  placeholder="https://example.com/?ref=yourcode"
                  required
                />
              </div>

              <div className="sm:col-span-2 rounded-2xl border border-rose-200/80 bg-rose-50/55 p-3.5">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-rose-800">
                  <Youtube className="h-4 w-4 text-rose-600" />
                  <span>
                    {tr(
                      lang,
                      'YouTube Tutorial Video Link (optional — opens in YouTube)',
                      'বুঝতে সমস্যা হলে ইউটিউব ভিডিও লিংক (ঐচ্ছিক — সরাসরি ইউটিউবে খুলবে)'
                    )}
                  </span>
                </label>
                <input
                  type="url"
                  className="input-glass font-mono text-xs"
                  value={editing.videoUrl}
                  onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                  placeholder="https://youtu.be/... বা https://www.youtube.com/watch?v=..."
                />
                <p className="mt-1.5 text-[11px] text-[#5C2563]">
                  {editing.videoUrl.trim() && isYouTubeUrl(editing.videoUrl)
                    ? tr(
                        lang,
                        'Valid YouTube link! On the site details page, users will see "Watch Video" → subscribe prompt → opens directly on YouTube.',
                        'ইউটিউব লিংক সঠিক! এই সাইটের বিস্তারিত পেজে "ভিডিও দেখুন" বাটন আসবে → আগে চ্যানেল সাবস্ক্রাইব → তারপর সরাসরি ইউটিউবে ভিডিও খুলবে।'
                      )
                    : tr(
                        lang,
                        'Paste your YouTube channel video URL. No video will play inside your website; users are asked to subscribe first and then taken straight to YouTube.',
                        'আপনার ইউটিউব চ্যানেলের ভিডিও লিংক বসান। সাইটের ভেতরে কোনো ভিডিও চলবে না; ইউজারকে আগে সাবস্ক্রাইব করতে বলে সরাসরি ইউটিউবে নিয়ে যাবে।'
                      )}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Logo URL or Upload', 'লোগো URL বা আপলোড')}
                </label>
                <div className="flex gap-2">
                  <input
                    className="input-glass text-xs"
                    value={editing.logoUrl}
                    onChange={(e) => setEditing({ ...editing, logoUrl: e.target.value })}
                    placeholder="https://..."
                  />
                  <label className="btn-glass-outline inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading === 'logo' ? '...' : tr(lang, 'Upload', 'আপলোড')}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleFileUpload('logo', file);
                      }}
                    />
                  </label>
                </div>
                <ImageUrlPreview url={editing.logoUrl} lang={lang} label="Logo" />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#5C2563]">
                  <Send className="h-3.5 w-3.5 text-sky-500" />
                  <span>
                    {tr(
                      lang,
                      'Payment Proof (Telegram Link or Image URL)',
                      'পেমেন্ট প্রুফ (টেলিগ্রাম লিংক বা ছবির লিংক)'
                    )}
                  </span>
                </label>
                <div className="flex gap-2">
                  <input
                    className="input-glass text-xs font-mono"
                    value={editing.paymentProofUrl}
                    onChange={(e) => setEditing({ ...editing, paymentProofUrl: e.target.value })}
                    placeholder="https://t.me/yourchannel/123"
                  />
                  <label className="btn-glass-outline inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading === 'proof' ? '...' : tr(lang, 'Upload', 'আপলোড')}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleFileUpload('proof', file);
                      }}
                    />
                  </label>
                </div>
                {isTelegramUrl(editing.paymentProofUrl) ? (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-800">
                    <span className="inline-flex items-center gap-1.5">
                      <Send className="h-3.5 w-3.5 text-sky-500" />
                      {tr(
                        lang,
                        'Telegram link detected! Opens directly in Telegram.',
                        'টেলিগ্রাম লিংক শনাক্ত হয়েছে! চাপ দিলে সরাসরি টেলিগ্রামে খুলবে।'
                      )}
                    </span>
                    <a
                      href={editing.paymentProofUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 underline hover:text-sky-950"
                    >
                      {tr(lang, 'Open', 'খুলুন')}
                    </a>
                  </div>
                ) : (
                  <ImageUrlPreview url={editing.paymentProofUrl} lang={lang} label="Payment Proof" />
                )}
              </div>

              <div className="sm:col-span-2 text-[11px] font-medium text-[#65316B]">
                {tr(
                  lang,
                  'Tip: Paste your Telegram group/channel/post link (https://t.me/...) in Payment Proof — users will see a "View Proof on Telegram" button that opens Telegram directly.',
                  'টিপস: পেমেন্ট প্রুফের ঘরে আপনার টেলিগ্রাম গ্রুপ/চ্যানেল/পোস্টের লিংক (https://t.me/...) বসান — ইউজাররা চাপ দিলেই সরাসরি টেলিগ্রামে প্রুফ দেখতে পারবে।'
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Description *', 'বিবরণ *')}
                </label>
                <textarea
                  rows={3}
                  className="input-glass"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'How It Works', 'কীভাবে কাজ করে')}
                </label>
                <textarea
                  rows={3}
                  className="input-glass"
                  value={editing.howItWorks}
                  onChange={(e) => setEditing({ ...editing, howItWorks: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Earning Methods (comma-separated)', 'আয়ের মাধ্যম (কমা দিয়ে লিখুন)')}
                </label>
                <input
                  className="input-glass"
                  value={editing.earningMethods}
                  onChange={(e) => setEditing({ ...editing, earningMethods: e.target.value })}
                  placeholder="Surveys, Tasks, Referrals"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Payment Methods (comma-separated)', 'পেমেন্ট মেথড (কমা দিয়ে লিখুন)')}
                </label>
                <input
                  className="input-glass"
                  value={editing.paymentMethods}
                  onChange={(e) => setEditing({ ...editing, paymentMethods: e.target.value })}
                  placeholder="PayPal, Payoneer, USDT, bKash"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Minimum Withdrawal', 'সর্বনিম্ন উত্তোলন')}
                </label>
                <input
                  className="input-glass"
                  value={editing.minimumWithdrawal}
                  onChange={(e) => setEditing({ ...editing, minimumWithdrawal: e.target.value })}
                  placeholder="$5"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Approx. USD Amount', 'আনুমানিক USD পরিমাণ')}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input-glass font-mono"
                  value={editing.minimumWithdrawalUsd}
                  onChange={(e) => setEditing({ ...editing, minimumWithdrawalUsd: e.target.value })}
                  placeholder="5"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Supported Countries (comma-separated)', 'সমর্থিত দেশসমূহ (কমা দিয়ে)')}
                </label>
                <input
                  className="input-glass"
                  value={editing.supportedCountries}
                  onChange={(e) => setEditing({ ...editing, supportedCountries: e.target.value })}
                  placeholder="Worldwide / BD, US, IN"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Age Requirement', 'বয়সের শর্ত')}
                </label>
                <input
                  className="input-glass"
                  value={editing.ageRequirement}
                  onChange={(e) => setEditing({ ...editing, ageRequirement: e.target.value })}
                  placeholder="18+"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Verification Status', 'ভেরিফিকেশন স্ট্যাটাস')}
                </label>
                <select
                  className="input-glass"
                  value={editing.verificationStatus}
                  onChange={(e) =>
                    setEditing({ ...editing, verificationStatus: e.target.value as VerificationStatus })
                  }
                >
                  <option value="unverified">{tr(lang, 'Unverified', 'আনভেরিফায়েড')}</option>
                  <option value="pending">{tr(lang, 'Pending Review', 'যাচাই চলছে')}</option>
                  <option value="verified">{tr(lang, 'Verified', 'ভেরিফায়েড')}</option>
                  <option value="warning">{tr(lang, 'Warning / High Risk', 'উচ্চ ঝুঁকি সতর্কবার্তা')}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Risk Level', 'ঝুঁকির মাত্রা')}
                </label>
                <select
                  className="input-glass"
                  value={editing.riskLevel}
                  onChange={(e) => setEditing({ ...editing, riskLevel: e.target.value as RiskLevel })}
                >
                  <option value="unknown">{tr(lang, 'Unknown', 'অনির্ধারিত')}</option>
                  <option value="low">{tr(lang, 'Low', 'কম')}</option>
                  <option value="medium">{tr(lang, 'Medium', 'মাঝারি')}</option>
                  <option value="high">{tr(lang, 'High', 'উচ্চ')}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Last Verified Date', 'সর্বশেষ যাচাই তারিখ')}
                </label>
                <input
                  type="date"
                  className="input-glass font-mono"
                  value={editing.lastVerifiedDate}
                  onChange={(e) => setEditing({ ...editing, lastVerifiedDate: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Fees Info', 'ফি সংক্রান্ত তথ্য')}
                </label>
                <input
                  className="input-glass"
                  value={editing.feesInfo}
                  onChange={(e) => setEditing({ ...editing, feesInfo: e.target.value })}
                  placeholder={tr(lang, 'e.g. 2% payout fee', 'যেমন: ২% উত্তোলন ফি')}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Investment Details', 'ইনভেস্টমেন্ট বিবরণ')}
                </label>
                <input
                  className="input-glass"
                  value={editing.investmentDetails}
                  onChange={(e) => setEditing({ ...editing, investmentDetails: e.target.value })}
                  placeholder={tr(lang, 'Leave blank if free', 'ফ্রি হলে ফাঁকা রাখুন')}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Risk Warning / Notice', 'ঝুঁকি সতর্কবার্তা')}
                </label>
                <textarea
                  rows={2}
                  className="input-glass"
                  value={editing.riskInformation}
                  onChange={(e) => setEditing({ ...editing, riskInformation: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  {tr(lang, 'Payment Proof Note', 'পেমেন্ট প্রুফ নোট')}
                </label>
                <input
                  className="input-glass"
                  value={editing.paymentProofNote}
                  onChange={(e) => setEditing({ ...editing, paymentProofNote: e.target.value })}
                  placeholder={tr(lang, 'Shown only when Verified', 'শুধু Verified অবস্থায় দেখাবে')}
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-2 text-xs font-bold text-[#4A1252]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.investmentRequired}
                    onChange={(e) => setEditing({ ...editing, investmentRequired: e.target.checked })}
                    className="h-4 w-4 accent-[#FF7A18]"
                  />
                  {tr(lang, 'Investment Required', 'ইনভেস্টমেন্ট প্রয়োজন')}
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.featured}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="h-4 w-4 accent-[#7C3AED]"
                  />
                  {tr(lang, 'Featured on Homepage', 'হোমপেজে ফিচার্ড')}
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  {tr(lang, 'Published (Public)', 'পাবলিশ করুন (পাবলিক)')}
                </label>
              </div>

              {error && (
                <div className="sm:col-span-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-xs font-bold text-rose-800 leading-relaxed">
                  {error}
                </div>
              )}

              <div className="sm:col-span-2 flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="btn-glass-outline rounded-xl px-5 py-2.5 text-xs font-bold"
                >
                  {tr(lang, 'Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-neon-primary rounded-xl px-6 py-2.5 text-xs font-bold disabled:opacity-60"
                >
                  {saving
                    ? tr(lang, 'Saving...', 'সেভ হচ্ছে...')
                    : tr(lang, 'Save Website', 'ওয়েবসাইট সেভ করুন')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
