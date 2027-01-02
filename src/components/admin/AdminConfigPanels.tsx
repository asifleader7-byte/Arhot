import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Eye,
  Flag,
  PlayCircle,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  AdsConfig,
  EarningSite,
  GeneralConfig,
  HomepageConfig,
  Language,
  NotificationItem,
  ReportStatus,
  RewardClaim,
  SiteCategory,
  SocialGateConfig,
  UserProfile,
  UserReport,
} from '../../types';
import { toAdminError } from '../../lib/adminErrors';
import {
  adminUpdateUserStatus,
  deleteCategory,
  deleteNotification,
  saveAdsConfig,
  saveCategory,
  saveGeneralConfig,
  saveHomepageConfig,
  saveNotification,
  seedDefaultCategories,
  updateReportStatus,
} from '../../lib/dataService';
import { DEFAULT_SOCIAL_GATE } from '../../lib/defaults';
import { formatDate } from '../../lib/currency';
import { tr } from '../../lib/i18n';
import { resolveDirectImageUrl, sanitizeDocId } from '../../lib/validation';
import { ImageUrlPreview } from '../ImageUrlPreview';
import { SocialEntryGate } from '../SocialEntryGate';

type NotifyFn = (message: string, type?: 'success' | 'error') => void;

export const AdminOverviewPanel: React.FC<{
  lang: Language;
  sites: EarningSite[];
  categories: SiteCategory[];
  users: UserProfile[];
  claims: RewardClaim[];
  reports: UserReport[];
}> = ({ lang, sites, categories, users, claims, reports }) => {
  const categoryChart = useMemo(
    () =>
      categories.map((cat) => ({
        name: ((lang === 'bn' && cat.nameBn ? cat.nameBn : cat.name) || '').split(' ')[0],
        count: sites.filter((s) => s.categoryId === cat.id).length,
      })),
    [categories, sites, lang]
  );

  const nowMs = Date.now();
  const startOfToday = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);
  const sevenDaysAgo = startOfToday - 6 * 24 * 3600 * 1000;

  const newToday = users.filter((u) => (u.createdAtMs || 0) >= startOfToday).length;
  const newLast7Days = users.filter((u) => (u.createdAtMs || 0) >= sevenDaysAgo).length;
  const activeUsers = users.filter((u) => u.status === 'active').length;
  const suspendedUsers = users.filter((u) => u.status === 'suspended').length;
  const verifiedCount = sites.filter((s) => s.verificationStatus === 'verified').length;
  const pendingClaims = claims.filter((c) => c.status === 'pending').length;
  const openReports = reports.filter((r) => r.status === 'open').length;

  const signups7Days = useMemo(() => {
    const days: Array<{ key: string; label: string; signups: number }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(startOfToday - i * 24 * 3600 * 1000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
        month: 'short',
        day: 'numeric',
      });
      days.push({ key, label, signups: 0 });
    }
    users.forEach((u) => {
      if (!u.createdAtMs) return;
      const d = new Date(u.createdAtMs);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const bucket = days.find((item) => item.key === key);
      if (bucket) bucket.signups += 1;
    });
    return days;
  }, [users, startOfToday, lang]);

  // Unified real-time activity feed: who signed up, claimed rewards, or reported sites
  const activityFeed = useMemo(() => {
    type FeedItem = {
      id: string;
      type: 'signup' | 'claim' | 'report';
      actor: string;
      detail: string;
      badge: string;
      ts: number;
    };
    const items: FeedItem[] = [];

    users.forEach((u) => {
      items.push({
        id: `u-${u.uid}`,
        type: 'signup',
        actor: u.displayName || u.username,
        detail: tr(
          lang,
          `Created account (@${u.username}) · ${u.country} / ${u.currency}`,
          `নতুন অ্যাকাউন্ট খুলেছেন (@${u.username}) · ${u.country} / ${u.currency}`
        ),
        badge: u.status === 'active' ? tr(lang, 'Active', 'সক্রিয়') : tr(lang, 'Suspended', 'স্থগিত'),
        ts: u.createdAtMs || nowMs,
      });
    });

    claims.forEach((c) => {
      items.push({
        id: `c-${c.id}`,
        type: 'claim',
        actor: c.username || c.userId.slice(0, 8),
        detail: tr(
          lang,
          `Claimed +${c.rewardPoints} pts on "${c.itemTitle}"`,
          `"${c.itemTitle}"-এ +${c.rewardPoints} পয়েন্ট ক্লেইম করেছেন`
        ),
        badge:
          c.status === 'approved'
            ? tr(lang, 'Approved', 'অনুমোদিত')
            : c.status === 'rejected'
              ? tr(lang, 'Rejected', 'বাতিল')
              : tr(lang, 'Pending', 'পেন্ডিং'),
        ts: c.createdAtMs || 0,
      });
    });

    reports.forEach((r) => {
      items.push({
        id: `r-${r.id}`,
        type: 'report',
        actor: r.reporterName || r.reporterId.slice(0, 8),
        detail: tr(
          lang,
          `Reported "${r.siteName}" (${r.reason.replace('_', ' ')})`,
          `"${r.siteName}" সম্পর্কে রিপোর্ট করেছেন (${r.reason.replace('_', ' ')})`
        ),
        badge:
          r.status === 'resolved'
            ? tr(lang, 'Resolved', 'সমাধান')
            : r.status === 'reviewed'
              ? tr(lang, 'Reviewed', 'পর্যালোচিত')
              : tr(lang, 'Open', 'নতুন'),
        ts: r.createdAtMs || 0,
      });
    });

    return items.sort((a, b) => b.ts - a.ts).slice(0, 20);
  }, [users, claims, reports, lang, nowMs]);

  const recentUsers = useMemo(
    () => [...users].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)).slice(0, 8),
    [users]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
            {tr(lang, 'Users & Activity Dashboard', 'ইউজার ও অ্যাক্টিভিটি ড্যাশবোর্ড')}
          </h2>
          <p className="text-xs text-[#65316B]">
            {tr(
              lang,
              'Live summary of accounts created, recent user actions, claims, and reports.',
              'কতজন অ্যাকাউন্ট খুলেছেন এবং ইউজাররা কে কী করছেন তার লাইভ হিসাব।'
            )}
          </p>
        </div>
      </div>

      {/* KPI Grid */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-[11px] font-bold text-[#65316B]">{tr(lang, 'Total Accounts', 'মোট অ্যাকাউন্ট')}</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[#7C3AED] tabular-nums">{users.length}</dd>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-[11px] font-bold text-[#65316B]">{tr(lang, 'Today / 7 Days', 'আজ / ৭ দিনে নতুন')}</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[#E11D74] tabular-nums">
            {newToday} / {newLast7Days}
          </dd>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-[11px] font-bold text-[#65316B]">{tr(lang, 'Active / Suspended', 'সক্রিয় / স্থগিত')}</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {activeUsers} / {suspendedUsers}
          </dd>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-[11px] font-bold text-[#65316B]">{tr(lang, 'Reward Claims', 'রিওয়ার্ড ক্লেইম')}</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[#2D0A31] tabular-nums">
            {claims.length} <span className="text-xs text-amber-700">({pendingClaims})</span>
          </dd>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-[11px] font-bold text-[#65316B]">{tr(lang, 'User Reports', 'ইউজার রিপোর্ট')}</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[#E85D04] tabular-nums">
            {reports.length} <span className="text-xs text-rose-700">({openReports})</span>
          </dd>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-[11px] font-bold text-[#65316B]">{tr(lang, 'Sites / Verified', 'সাইট / ভেরিফায়েড')}</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[#2D0A31] tabular-nums">
            {sites.length} / {verifiedCount}
          </dd>
        </div>
      </dl>

      {/* Two Charts Side-by-Side */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="glass-surface rounded-2xl p-5">
          <h3 className="font-display text-base font-bold text-[#2D0A31]">
            {tr(lang, 'New Accounts (Last 7 Days)', 'নতুন অ্যাকাউন্ট (গত ৭ দিন)')}
          </h3>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={signups7Days}>
                <XAxis dataKey="label" tick={{ fill: '#5C2563', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#5C2563', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="signups" fill="#FF3D8D" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-surface rounded-2xl p-5">
          <h3 className="font-display text-base font-bold text-[#2D0A31]">
            {tr(lang, 'Websites per Category', 'ক্যাটাগরি অনুযায়ী সাইটের সংখ্যা')}
          </h3>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChart}>
                <XAxis dataKey="name" tick={{ fill: '#5C2563', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#5C2563', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#7C3AED" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Live User Activity Feed */}
      <div className="glass-surface rounded-2xl p-5">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#2D0A31]">
          <Activity className="h-4 w-4 text-[#E11D74]" />
          <span>{tr(lang, 'Recent User Activity (Who Did What)', 'সাম্প্রতিক ইউজার অ্যাক্টিভিটি (কে কী করলো)')}</span>
        </h3>

        {activityFeed.length === 0 ? (
          <p className="mt-4 text-xs text-[#65316B]">
            {tr(
              lang,
              'No user activity recorded yet. Signups, reward claims, and issue reports will appear here automatically.',
              'এখনো কোনো ইউজার অ্যাক্টিভিটি নেই। নতুন অ্যাকাউন্ট, রিওয়ার্ড ক্লেইম ও রিপোর্ট এখানে অটোমেটিক দেখাবে।'
            )}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#7C3AED]/10">
            {activityFeed.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      item.type === 'signup'
                        ? 'bg-emerald-100 text-emerald-700'
                        : item.type === 'claim'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {item.type === 'signup' ? (
                      <UserPlus className="h-3.5 w-3.5" />
                    ) : item.type === 'claim' ? (
                      <PlayCircle className="h-3.5 w-3.5" />
                    ) : (
                      <Flag className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <span className="font-bold text-[#2D0A31]">{item.actor}</span>{' '}
                    <span className="text-[#5C2563]">{item.detail}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-[11px]">
                  <span className="font-bold text-[#7C3AED]">{item.badge}</span>
                  <span className="font-mono text-[#65316B]">
                    {item.ts > 0 ? formatDate(item.ts, lang) : '—'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Recent Registered Accounts Table */}
      <div className="glass-surface overflow-hidden rounded-2xl p-5">
        <h3 className="font-display text-base font-bold text-[#2D0A31]">
          {tr(lang, 'Recently Joined Users', 'সম্প্রতি যুক্ত হওয়া ইউজার')}
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#7C3AED]/15 uppercase text-[#65316B]">
                <th className="py-2 pr-3">{tr(lang, 'User', 'ইউজার')}</th>
                <th className="py-2 pr-3">{tr(lang, 'Country / Currency', 'দেশ / কারেন্সি')}</th>
                <th className="py-2 pr-3">{tr(lang, 'Language', 'ভাষা')}</th>
                <th className="py-2 pr-3">{tr(lang, 'Joined', 'যোগদানের তারিখ')}</th>
                <th className="py-2 text-right">{tr(lang, 'Points', 'পয়েন্ট')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7C3AED]/10">
              {recentUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-[#65316B]">
                    {tr(lang, 'No registered users yet.', 'এখনো কোনো রেজিস্টার্ড ইউজার নেই।')}
                  </td>
                </tr>
              ) : (
                recentUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-2.5 pr-3 font-bold text-[#2D0A31]">
                      {u.displayName}{' '}
                      <span className="font-normal text-[#65316B]">@{u.username}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-[#5C2563]">
                      {u.country} · <span className="font-mono">{u.currency}</span>
                    </td>
                    <td className="py-2.5 pr-3 uppercase font-semibold text-[#7C3AED]">{u.language}</td>
                    <td className="py-2.5 pr-3 font-mono text-[#65316B]">
                      {u.createdAtMs ? formatDate(u.createdAtMs, lang) : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold tabular-nums text-[#2D0A31]">
                      {u.rewardPoints}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminCategoriesPanel: React.FC<{
  lang: Language;
  categories: SiteCategory[];
  onRefresh: () => void;
  onNotify: NotifyFn;
}> = ({ lang, categories, onRefresh, onNotify }) => {
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [isInv, setIsInv] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
          {tr(lang, 'Categories', 'ক্যাটাগরি')}
        </h2>
        <button
          type="button"
          onClick={async () => {
            try {
              await seedDefaultCategories();
              onNotify(
                tr(lang, 'Success! 9 default categories synced.', 'সাকসেসফুল! ৯টি ডিফল্ট ক্যাটাগরি সেভ হয়েছে।'),
                'success'
              );
              onRefresh();
            } catch (err) {
              onNotify(toAdminError(err, lang), 'error');
            }
          }}
          className="btn-glass-outline rounded-xl px-4 py-2 text-xs font-bold"
        >
          {tr(lang, 'Sync 9 Default Categories', '৯টি ডিফল্ট ক্যাটাগরি সিঙ্ক করুন')}
        </button>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const slug = sanitizeDocId(name, 'cat');
          try {
            await saveCategory({
              id: slug,
              slug,
              name,
              nameBn,
              isInvestmentType: isInv,
              sortOrder: categories.length + 1,
              iconName: 'Compass',
            });
            setName('');
            setNameBn('');
            setIsInv(false);
            onNotify(
              tr(lang, 'Success! Category added.', 'সাকসেসফুল! নতুন ক্যাটাগরি যুক্ত হয়েছে।'),
              'success'
            );
            onRefresh();
          } catch (err) {
            onNotify(toAdminError(err, lang), 'error');
          }
        }}
        className="glass-surface grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-4"
      >
        <input
          className="input-glass"
          placeholder={tr(lang, 'Name (English)', 'নাম (ইংরেজি)')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className="input-glass"
          placeholder={tr(lang, 'Name (Bangla)', 'নাম (বাংলা)')}
          value={nameBn}
          onChange={(e) => setNameBn(e.target.value)}
        />
        <label className="flex items-center gap-2 text-xs font-bold text-[#4A1252]">
          <input type="checkbox" checked={isInv} onChange={(e) => setIsInv(e.target.checked)} />
          {tr(lang, 'Investment category', 'ইনভেস্টমেন্ট ক্যাটাগরি')}
        </label>
        <button type="submit" className="btn-neon-primary inline-flex items-center justify-center gap-1 rounded-xl px-4 py-2 text-xs font-bold">
          <Plus className="h-4 w-4" /> {tr(lang, 'Add', 'যুক্ত করুন')}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div key={cat.id} className="glass-surface flex items-start justify-between gap-2 rounded-2xl p-4">
            <div>
              <p className="font-bold text-[#2D0A31]">
                {lang === 'bn' ? cat.nameBn || cat.name : cat.name}
              </p>
              <p className="text-xs text-[#65316B]">
                {lang === 'bn' ? cat.name : cat.nameBn || cat.slug}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#7C3AED]">
                {cat.isInvestmentType
                  ? tr(lang, 'Investment-Based', 'ইনভেস্টমেন্ট-ভিত্তিক')
                  : tr(lang, 'Free / General', 'ফ্রি / সাধারণ')}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await deleteCategory(cat.id);
                  onNotify(
                    tr(lang, 'Success! Category deleted.', 'সাকসেসফুল! ক্যাটাগরি মুছে ফেলা হয়েছে।'),
                    'success'
                  );
                  onRefresh();
                } catch (err) {
                  onNotify(toAdminError(err, lang), 'error');
                }
              }}
              className="rounded-lg bg-white/80 p-1.5 text-rose-600"
              aria-label={tr(lang, 'Delete category', 'ক্যাটাগরি মুছুন')}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminSocialGatePanel: React.FC<{
  lang: Language;
  onToggleLang: () => void;
  general: GeneralConfig;
  onRefresh: () => void;
  onNotify: NotifyFn;
}> = ({ lang, onToggleLang, general, onRefresh, onNotify }) => {
  const [gate, setGate] = useState<SocialGateConfig>({
    ...DEFAULT_SOCIAL_GATE,
    ...(general.socialGate || {}),
  });
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    setGate({ ...DEFAULT_SOCIAL_GATE, ...(general.socialGate || {}) });
  }, [general.socialGate]);

  return (
    <div className="space-y-5">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await saveGeneralConfig({ ...general, socialGate: gate });
            onNotify(
              tr(
                lang,
                'Success! YouTube & Facebook entry gate saved.',
                'সাকসেসফুল! YouTube ও Facebook এন্ট্রি গেট সেভ হয়েছে।'
              ),
              'success'
            );
            onRefresh();
          } catch (err) {
            onNotify(toAdminError(err, lang), 'error');
          } finally {
            setSaving(false);
          }
        }}
        className="glass-surface max-w-3xl space-y-4 rounded-2xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
              {tr(lang, 'Social Entry Gate (YouTube & Facebook)', 'সোশ্যাল এন্ট্রি গেট (YouTube ও Facebook)')}
            </h2>
            <p className="mt-1 text-xs text-[#5C2563]">
              {tr(
                lang,
                'Visitors must open your YouTube channel and Facebook page, wait for the check countdown, and confirm before entering the site. /admin is never blocked.',
                'ওয়েবসাইটে ঢোকার আগে ভিজিটররা আপনার YouTube চ্যানেল ও Facebook পেজে গিয়ে অপেক্ষার সময় শেষে নিশ্চিত করে প্রবেশ করবে। অ্যাডমিন প্যানেল (/admin) কখনোই ব্লক হবে না।'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="btn-glass-outline inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            <Eye className="h-3.5 w-3.5" />
            {tr(lang, 'Preview Gate', 'প্রিভিউ দেখুন')}
          </button>
        </div>

        <label className="inline-flex items-center gap-2 rounded-xl bg-white/75 px-3.5 py-2.5 text-xs font-bold text-[#2D0A31]">
          <input
            type="checkbox"
            checked={gate.enabled}
            onChange={(e) => setGate({ ...gate, enabled: e.target.checked })}
            className="h-4 w-4 accent-[#7C3AED]"
          />
          {tr(
            lang,
            'Enable Social Entry Gate before entering the website',
            'ওয়েবসাইটে প্রবেশের আগে YouTube ও Facebook গেট চালু করুন'
          )}
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'YouTube Channel URL (https://...)', 'YouTube চ্যানেল লিংক (https://...)')}
            </label>
            <input
              type="url"
              className="input-glass font-mono text-xs"
              placeholder="https://www.youtube.com/@YourChannel"
              value={gate.youtubeUrl}
              onChange={(e) => setGate({ ...gate, youtubeUrl: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'YouTube Button Label', 'YouTube বাটন লেখা')}
            </label>
            <input
              className="input-glass"
              value={gate.youtubeLabel}
              onChange={(e) => setGate({ ...gate, youtubeLabel: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'Facebook Page URL (https://...)', 'Facebook পেজ লিংক (https://...)')}
            </label>
            <input
              type="url"
              className="input-glass font-mono text-xs"
              placeholder="https://www.facebook.com/YourPage"
              value={gate.facebookUrl}
              onChange={(e) => setGate({ ...gate, facebookUrl: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'Facebook Button Label', 'Facebook বাটন লেখা')}
            </label>
            <input
              className="input-glass"
              value={gate.facebookLabel}
              onChange={(e) => setGate({ ...gate, facebookLabel: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'Verification Wait (3–30s)', 'যাচাই অপেক্ষার সময় (৩–৩০ সেকেন্ড)')}
            </label>
            <input
              type="number"
              min={3}
              max={30}
              className="input-glass font-mono"
              value={gate.waitSeconds}
              onChange={(e) => setGate({ ...gate, waitSeconds: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'Remember Access (hours)', 'প্রবেশ মনে রাখবে (ঘণ্টা)')}
            </label>
            <input
              type="number"
              min={1}
              max={720}
              className="input-glass font-mono"
              value={gate.rememberHours}
              onChange={(e) => setGate({ ...gate, rememberHours: Number(e.target.value) })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'Gate Title (English)', 'গেট শিরোনাম (ইংরেজি)')}
            </label>
            <input
              className="input-glass"
              value={gate.titleEn}
              onChange={(e) => setGate({ ...gate, titleEn: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'Gate Title (Bangla)', 'গেট শিরোনাম (বাংলা)')}
            </label>
            <input
              className="input-glass"
              value={gate.titleBn}
              onChange={(e) => setGate({ ...gate, titleBn: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'Gate Message (English)', 'গেট বার্তা (ইংরেজি)')}
            </label>
            <textarea
              rows={2}
              className="input-glass"
              value={gate.subtitleEn}
              onChange={(e) => setGate({ ...gate, subtitleEn: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#5C2563]">
              {tr(lang, 'Gate Message (Bangla)', 'গেট বার্তা (বাংলা)')}
            </label>
            <textarea
              rows={2}
              className="input-glass"
              value={gate.subtitleBn}
              onChange={(e) => setGate({ ...gate, subtitleBn: e.target.value })}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-neon-primary rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-60"
        >
          {saving
            ? tr(lang, 'Saving...', 'সেভ হচ্ছে...')
            : tr(lang, 'Save Social Gate Settings', 'সোশ্যাল গেট সেটিংস সেভ করুন')}
        </button>
      </form>

      {previewOpen && (
        <SocialEntryGate
          brandName={general.brandName || 'ARHOT'}
          config={gate}
          lang={lang}
          onToggleLang={onToggleLang}
          onUnlocked={() => setPreviewOpen(false)}
          isPreview
        />
      )}
    </div>
  );
};

export const AdminAdsPanel: React.FC<{
  lang: Language;
  ads: AdsConfig;
  onRefresh: () => void;
  onNotify: NotifyFn;
}> = ({ lang, ads, onRefresh, onNotify }) => {
  const [form, setForm] = useState<AdsConfig>(ads);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(ads);
  }, [ads]);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
          await saveAdsConfig({
            ...form,
            sponsorImageUrl: resolveDirectImageUrl(form.sponsorImageUrl) || (form.sponsorImageUrl || '').trim(),
          });
          onNotify(
            tr(lang, 'Success! Ad settings updated.', 'সাকসেসফুল! বিজ্ঞাপন সেটিংস আপডেট হয়েছে।'),
            'success'
          );
          onRefresh();
        } catch (err) {
          onNotify(toAdminError(err, lang), 'error');
        } finally {
          setSaving(false);
        }
      }}
      className="glass-surface max-w-3xl space-y-4 rounded-2xl p-6"
    >
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
        {tr(lang, 'Browsing Ads Settings', 'বিজ্ঞাপন সেটিংস')}
      </h2>
      <p className="rounded-xl border border-[#7C3AED]/15 bg-white/70 px-3.5 py-2.5 text-xs text-[#5C2563]">
        {tr(
          lang,
          'No reward points are granted for viewing ads. These are occasional browsing/sponsor breaks while users explore the site, with no forced clicks.',
          'বিজ্ঞাপন দেখার জন্য কোনো রিওয়ার্ড পয়েন্ট দেওয়া হয় না। ইউজার ওয়েবসাইট ব্যবহার করার সময় মাঝে মাঝে এই বিজ্ঞাপন দেখাবে এবং ক্লিক করা বাধ্যতামূলক নয়।'
        )}
      </p>

      <div className="flex flex-wrap gap-5 text-xs font-bold text-[#4A1252]">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
          />
          {tr(lang, 'Enable Ad System', 'বিজ্ঞাপন সিস্টেম চালু')}
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.periodicEnabled}
            onChange={(e) => setForm({ ...form, periodicEnabled: e.target.checked })}
          />
          {tr(lang, 'Occasional Ads While Browsing', 'সাইট ব্যবহারে মাঝে মাঝে বিজ্ঞাপন')}
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.preRedirectEnabled}
            onChange={(e) => setForm({ ...form, preRedirectEnabled: e.target.checked })}
          />
          {tr(lang, 'Pre-Redirect Ad Break', 'রিডাইরেক্টের আগে বিজ্ঞাপন বিরতি')}
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.rewardedAdsEnabled}
            onChange={(e) => setForm({ ...form, rewardedAdsEnabled: e.target.checked })}
          />
          {tr(lang, 'Rewarded Watch Claims (Off by default)', 'রিওয়ার্ডেড ক্লেইম (ডিফল্ট বন্ধ)')}
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Ad Provider Name', 'প্রোভাইডারের নাম')}
          </label>
          <input
            className="input-glass"
            value={form.providerName}
            onChange={(e) => setForm({ ...form, providerName: e.target.value })}
            placeholder={tr(lang, 'e.g. AdSense / Monetag / Direct Sponsor', 'যেমন: AdSense / Monetag / নিজস্ব স্পনসর')}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Display Countdown (2–15s)', 'দেখানোর সময় (২–১৫ সেকেন্ড)')}
          </label>
          <input
            type="number"
            min={2}
            max={15}
            className="input-glass font-mono"
            value={form.displaySeconds}
            onChange={(e) => setForm({ ...form, displaySeconds: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Interval Between Ads (30–1800s)', 'পরবর্তী বিজ্ঞাপনের বিরতি (৩০–১৮০০ সেকেন্ড)')}
          </label>
          <input
            type="number"
            min={30}
            max={1800}
            className="input-glass font-mono"
            value={form.periodicIntervalSeconds}
            onChange={(e) => setForm({ ...form, periodicIntervalSeconds: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Max Ads per Session (1–30)', 'প্রতি সেশনে সর্বোচ্চ বিজ্ঞাপন (১–৩০)')}
          </label>
          <input
            type="number"
            min={1}
            max={30}
            className="input-glass font-mono"
            value={form.periodicMaxPerSession}
            onChange={(e) => setForm({ ...form, periodicMaxPerSession: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Ad Label (English)', 'বিজ্ঞাপনের লেবেল (ইংরেজি)')}
          </label>
          <input
            className="input-glass"
            value={form.adUnitLabel}
            onChange={(e) => setForm({ ...form, adUnitLabel: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Ad Label (Bangla)', 'বিজ্ঞাপনের লেবেল (বাংলা)')}
          </label>
          <input
            className="input-glass"
            value={form.adUnitLabelBn || ''}
            onChange={(e) => setForm({ ...form, adUnitLabelBn: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Sponsor Title (English)', 'স্পনসর শিরোনাম (ইংরেজি)')}
          </label>
          <input
            className="input-glass"
            value={form.sponsorTitle || ''}
            onChange={(e) => setForm({ ...form, sponsorTitle: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Sponsor Title (Bangla)', 'স্পনসর শিরোনাম (বাংলা)')}
          </label>
          <input
            className="input-glass"
            value={form.sponsorTitleBn || ''}
            onChange={(e) => setForm({ ...form, sponsorTitleBn: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Sponsor Message (English)', 'স্পনসর বিবরণ (ইংরেজি)')}
          </label>
          <textarea
            rows={2}
            className="input-glass"
            value={form.sponsorDescription || ''}
            onChange={(e) => setForm({ ...form, sponsorDescription: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Sponsor Message (Bangla)', 'স্পনসর বিবরণ (বাংলা)')}
          </label>
          <textarea
            rows={2}
            className="input-glass"
            value={form.sponsorDescriptionBn || ''}
            onChange={(e) => setForm({ ...form, sponsorDescriptionBn: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Sponsor Banner URL (https://...)', 'স্পনসর ব্যানার লিংক (https://...)')}
          </label>
          <input
            type="url"
            className="input-glass font-mono text-xs"
            placeholder="https://..."
            value={form.sponsorImageUrl || ''}
            onChange={(e) => setForm({ ...form, sponsorImageUrl: e.target.value })}
          />
          <ImageUrlPreview url={form.sponsorImageUrl || ''} lang={lang} label="Sponsor Banner" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Sponsor Target Link (https://...)', 'স্পনসর ওয়েবসাইট লিংক (https://...)')}
          </label>
          <input
            type="url"
            className="input-glass font-mono text-xs"
            placeholder="https://..."
            value={form.sponsorTargetUrl || ''}
            onChange={(e) => setForm({ ...form, sponsorTargetUrl: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Ad Slot / Zone ID (Optional)', 'অ্যাড স্লট / জোন আইডি (ঐচ্ছিক)')}
          </label>
          <input
            className="input-glass font-mono text-xs"
            value={form.adSlotCode}
            onChange={(e) => setForm({ ...form, adSlotCode: e.target.value })}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="btn-neon-primary rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-60"
      >
        {saving
          ? tr(lang, 'Saving...', 'সেভ হচ্ছে...')
          : tr(lang, 'Save Ad Settings', 'বিজ্ঞাপন সেটিংস সেভ করুন')}
      </button>
    </form>
  );
};

export const AdminUsersPanel: React.FC<{
  lang: Language;
  users: UserProfile[];
  onRefresh: () => void;
  onNotify: NotifyFn;
}> = ({ lang, users, onRefresh, onNotify }) => (
  <div className="glass-surface overflow-hidden rounded-2xl p-5">
    <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
      {tr(lang, `Registered Users (${users.length})`, `নিবন্ধিত ইউজার (${users.length})`)}
    </h2>
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead>
          <tr className="border-b border-[#7C3AED]/15 text-xs uppercase text-[#65316B]">
            <th className="py-2 pr-3">{tr(lang, 'Name', 'নাম')}</th>
            <th className="py-2 pr-3">{tr(lang, 'Country', 'দেশ')}</th>
            <th className="py-2 pr-3">{tr(lang, 'Currency', 'কারেন্সি')}</th>
            <th className="py-2 pr-3 text-right">{tr(lang, 'Points', 'পয়েন্ট')}</th>
            <th className="py-2">{tr(lang, 'Status', 'অবস্থা')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#7C3AED]/10">
          {users.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-6 text-center text-xs text-[#65316B]">
                {tr(lang, 'No user records yet.', 'এখনো কোনো ইউজার তথ্য পাওয়া যায়নি।')}
              </td>
            </tr>
          ) : (
            users.map((u) => (
              <tr key={u.uid}>
                <td className="py-2.5 pr-3 font-semibold text-[#2D0A31]">
                  {u.displayName} <span className="text-xs text-[#65316B]">@{u.username}</span>
                </td>
                <td className="py-2.5 pr-3 text-xs">{u.country}</td>
                <td className="py-2.5 pr-3 font-mono text-xs">{u.currency}</td>
                <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums">{u.rewardPoints}</td>
                <td className="py-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminUpdateUserStatus(u.uid, u.status === 'active' ? 'suspended' : 'active');
                        onNotify(
                          tr(lang, 'Success! User status updated.', 'সাকসেসফুল! ইউজারের স্ট্যাটাস আপডেট হয়েছে।'),
                          'success'
                        );
                        onRefresh();
                      } catch (err) {
                        onNotify(toAdminError(err, lang), 'error');
                      }
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      u.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {u.status === 'active'
                      ? tr(lang, 'Active', 'সক্রিয়')
                      : tr(lang, 'Suspended', 'স্থগিত')}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

export const AdminReportsPanel: React.FC<{
  lang: Language;
  reports: UserReport[];
  onRefresh: () => void;
  onNotify: NotifyFn;
}> = ({ lang, reports, onRefresh, onNotify }) => (
  <div className="space-y-4">
    <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
      {tr(lang, `User Reports (${reports.length})`, `ইউজার রিপোর্ট (${reports.length})`)}
    </h2>
    {reports.length === 0 ? (
      <div className="glass-surface rounded-2xl p-6 text-sm text-[#65316B]">
        {tr(lang, 'No reports submitted yet.', 'এখনো কোনো রিপোর্ট জমা হয়নি।')}
      </div>
    ) : (
      reports.map((rep) => (
        <div key={rep.id} className="glass-surface rounded-2xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-[#2D0A31]">
              {rep.siteName} — <span className="text-[#E11D74]">{rep.reason.replace('_', ' ')}</span>
            </h3>
            <span className="font-mono text-xs text-[#65316B]">{formatDate(rep.createdAtMs, lang)}</span>
          </div>
          <p className="text-sm text-[#4A1C50]">{rep.details}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {(['open', 'reviewed', 'resolved'] as ReportStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={async () => {
                  try {
                    await updateReportStatus(rep.id, st, '');
                    onNotify(
                      tr(lang, 'Success! Report status updated.', 'সাকসেসফুল! রিপোর্ট স্ট্যাটাস আপডেট হয়েছে।'),
                      'success'
                    );
                    onRefresh();
                  } catch (err) {
                    onNotify(toAdminError(err, lang), 'error');
                  }
                }}
                className={`rounded-lg px-3 py-1 text-xs font-bold capitalize ${
                  rep.status === st ? 'btn-neon-primary' : 'btn-glass-outline'
                }`}
              >
                {st === 'open'
                  ? tr(lang, 'Open', 'নতুন')
                  : st === 'reviewed'
                    ? tr(lang, 'Reviewed', 'পর্যালোচিত')
                    : tr(lang, 'Resolved', 'সমাধান')}
              </button>
            ))}
          </div>
        </div>
      ))
    )}
  </div>
);

export const AdminNotificationsPanel: React.FC<{
  lang: Language;
  notifications: NotificationItem[];
  onRefresh: () => void;
  onNotify: NotifyFn;
}> = ({ lang, notifications, onRefresh, onNotify }) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [level, setLevel] = useState<'info' | 'warning' | 'success'>('info');

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
        {tr(lang, 'Announcements Board', 'নোটিশ বোর্ড')}
      </h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await saveNotification({ title, message, level, active: true });
            setTitle('');
            setMessage('');
            onNotify(
              tr(lang, 'Success! Announcement published.', 'সাকসেসফুল! নতুন নোটিশ পাবলিশ হয়েছে।'),
              'success'
            );
            onRefresh();
          } catch (err) {
            onNotify(toAdminError(err, lang), 'error');
          }
        }}
        className="glass-surface space-y-3 rounded-2xl p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            className="input-glass sm:col-span-2"
            placeholder={tr(lang, 'Announcement title', 'নোটিশের শিরোনাম')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <select className="input-glass" value={level} onChange={(e) => setLevel(e.target.value as typeof level)}>
            <option value="info">{tr(lang, 'Info', 'তথ্য')}</option>
            <option value="success">{tr(lang, 'Success', 'সাফল্য')}</option>
            <option value="warning">{tr(lang, 'Warning', 'সতর্কবার্তা')}</option>
          </select>
        </div>
        <textarea
          rows={2}
          className="input-glass"
          placeholder={tr(lang, 'Announcement message', 'বিস্তারিত বার্তা')}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
        />
        <button type="submit" className="btn-neon-primary rounded-xl px-4 py-2 text-xs font-bold">
          {tr(lang, 'Publish Announcement', 'নোটিশ পাবলিশ করুন')}
        </button>
      </form>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div key={n.id} className="glass-surface flex items-start justify-between gap-3 rounded-2xl p-4">
            <div>
              <h4 className="font-bold text-[#2D0A31]">{n.title}</h4>
              <p className="text-xs text-[#5C2563]">{n.message}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await deleteNotification(n.id);
                  onNotify(
                    tr(lang, 'Success! Announcement deleted.', 'সাকসেসফুল! নোটিশ মুছে ফেলা হয়েছে।'),
                    'success'
                  );
                  onRefresh();
                } catch (err) {
                  onNotify(toAdminError(err, lang), 'error');
                }
              }}
              className="rounded-lg bg-white/80 p-1.5 text-rose-600"
              aria-label={tr(lang, 'Delete announcement', 'নোটিশ মুছুন')}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminHomepagePanel: React.FC<{
  lang: Language;
  general: GeneralConfig;
  homepage: HomepageConfig;
  onRefresh: () => void;
  onNotify: NotifyFn;
}> = ({ lang, general, homepage, onRefresh, onNotify }) => {
  const [gen, setGen] = useState(general);
  const [home, setHome] = useState(homepage);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setGen(general);
  }, [general]);

  useEffect(() => {
    setHome(homepage);
  }, [homepage]);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
          await Promise.all([saveGeneralConfig(gen), saveHomepageConfig(home)]);
          onNotify(
            tr(lang, 'Success! Homepage & branding updated.', 'সাকসেসফুল! হোমপেজ ও ব্র্যান্ডিং আপডেট হয়েছে।'),
            'success'
          );
          onRefresh();
        } catch (err) {
          onNotify(toAdminError(err, lang), 'error');
        } finally {
          setSaving(false);
        }
      }}
      className="glass-surface max-w-3xl space-y-4 rounded-2xl p-6"
    >
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
        {tr(lang, 'Homepage & Branding', 'হোমপেজ ও ব্র্যান্ডিং')}
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Brand Name', 'ব্র্যান্ড নাম')}
          </label>
          <input className="input-glass" value={gen.brandName} onChange={(e) => setGen({ ...gen, brandName: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Contact Email', 'যোগাযোগের ইমেইল')}
          </label>
          <input type="email" className="input-glass" value={gen.contactEmail} onChange={(e) => setGen({ ...gen, contactEmail: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Tagline (English)', 'ট্যাগলাইন (ইংরেজি)')}
          </label>
          <input className="input-glass" value={gen.tagline} onChange={(e) => setGen({ ...gen, tagline: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Tagline (Bangla)', 'ট্যাগলাইন (বাংলা)')}
          </label>
          <input className="input-glass" value={gen.taglineBn} onChange={(e) => setGen({ ...gen, taglineBn: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Hero Title (English)', 'হিরো শিরোনাম (ইংরেজি)')}
          </label>
          <input className="input-glass" value={home.heroTitle} onChange={(e) => setHome({ ...home, heroTitle: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Hero Title (Bangla)', 'হিরো শিরোনাম (বাংলা)')}
          </label>
          <input className="input-glass" value={home.heroTitleBn} onChange={(e) => setHome({ ...home, heroTitleBn: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Hero Subtitle (English)', 'হিরো সাবটাইটেল (ইংরেজি)')}
          </label>
          <textarea rows={2} className="input-glass" value={home.heroSubtitle} onChange={(e) => setHome({ ...home, heroSubtitle: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Hero Subtitle (Bangla)', 'হিরো সাবটাইটেল (বাংলা)')}
          </label>
          <textarea rows={2} className="input-glass" value={home.heroSubtitleBn} onChange={(e) => setHome({ ...home, heroSubtitleBn: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Notice Banner (English)', 'উপরের নোটিশ ব্যানার (ইংরেজি)')}
          </label>
          <input className="input-glass" value={home.noticeText} onChange={(e) => setHome({ ...home, noticeText: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">
            {tr(lang, 'Notice Banner (Bangla)', 'উপরের নোটিশ ব্যানার (বাংলা)')}
          </label>
          <input className="input-glass" value={home.noticeTextBn} onChange={(e) => setHome({ ...home, noticeTextBn: e.target.value })} />
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-bold text-[#4A1252]">
        <input type="checkbox" checked={home.showNoticeBanner} onChange={(e) => setHome({ ...home, showNoticeBanner: e.target.checked })} />
        {tr(lang, 'Show notice banner on homepage', 'হোমপেজের উপরে নোটিশ ব্যানার দেখান')}
      </label>

      <div>
        <button type="submit" disabled={saving} className="btn-neon-primary rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-60">
          {saving ? tr(lang, 'Saving...', 'সেভ হচ্ছে...') : tr(lang, 'Save Homepage', 'হোমপেজ সেভ করুন')}
        </button>
      </div>
    </form>
  );
};
