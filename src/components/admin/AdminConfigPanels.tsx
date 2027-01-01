import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import type {
  AdsConfig,
  EarningSite,
  GeneralConfig,
  HomepageConfig,
  NotificationItem,
  ReportStatus,
  RewardClaim,
  SiteCategory,
  UserProfile,
  UserReport,
} from '../../types';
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
import { formatDate } from '../../lib/currency';

export const AdminOverviewPanel: React.FC<{
  sites: EarningSite[];
  categories: SiteCategory[];
  users: UserProfile[];
  claims: RewardClaim[];
  reports: UserReport[];
}> = ({ sites, categories, users, claims, reports }) => {
  const chartData = useMemo(
    () =>
      categories.map((cat) => ({
        name: cat.name.split(' ')[0],
        count: sites.filter((s) => s.categoryId === cat.id).length,
      })),
    [categories, sites]
  );

  const verifiedCount = sites.filter((s) => s.verificationStatus === 'verified').length;
  const pendingClaims = claims.filter((c) => c.status === 'pending').length;
  const openReports = reports.filter((r) => r.status === 'open').length;

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
        Platform Overview
      </h2>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-xs font-bold text-[#65316B]">Total Sites</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[#2D0A31] tabular-nums">{sites.length}</dd>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-xs font-bold text-[#65316B]">Verified Sites</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">{verifiedCount}</dd>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-xs font-bold text-[#65316B]">Registered Users</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[#7C3AED] tabular-nums">{users.length}</dd>
        </div>
        <div className="glass-surface rounded-2xl p-4">
          <dt className="text-xs font-bold text-[#65316B]">Pending Claims / Reports</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-[#E85D04] tabular-nums">
            {pendingClaims} / {openReports}
          </dd>
        </div>
      </dl>

      <div className="glass-surface rounded-2xl p-5">
        <h3 className="font-display text-base font-bold text-[#2D0A31]">
          Sites by Category (Real Firestore Count)
        </h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fill: '#5C2563', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#5C2563', fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#7C3AED" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export const AdminCategoriesPanel: React.FC<{
  categories: SiteCategory[];
  onRefresh: () => void;
}> = ({ categories, onRefresh }) => {
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [isInv, setIsInv] = useState(false);
  const [msg, setMsg] = useState('');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">Categories</h2>
        <button
          type="button"
          onClick={async () => {
            await seedDefaultCategories();
            setMsg('Default 9 categories synced to Firestore.');
            onRefresh();
          }}
          className="btn-glass-outline rounded-xl px-4 py-2 text-xs font-bold"
        >
          Sync 9 Default Categories
        </button>
      </div>
      {msg && <p className="text-xs font-bold text-emerald-700">{msg}</p>}

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          await saveCategory({
            id: slug || `cat-${Date.now().toString(36)}`,
            slug: slug || `cat-${Date.now().toString(36)}`,
            name,
            nameBn,
            isInvestmentType: isInv,
            sortOrder: categories.length + 1,
            iconName: 'Compass',
          });
          setName('');
          setNameBn('');
          setIsInv(false);
          onRefresh();
        }}
        className="glass-surface grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-4"
      >
        <input className="input-glass" placeholder="Category Name (EN)" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="input-glass" placeholder="Name (Bangla)" value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
        <label className="flex items-center gap-2 text-xs font-bold text-[#4A1252]">
          <input type="checkbox" checked={isInv} onChange={(e) => setIsInv(e.target.checked)} />
          Investment Category
        </label>
        <button type="submit" className="btn-neon-primary inline-flex items-center justify-center gap-1 rounded-xl px-4 py-2 text-xs font-bold">
          <Plus className="h-4 w-4" /> Add
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div key={cat.id} className="glass-surface flex items-start justify-between gap-2 rounded-2xl p-4">
            <div>
              <p className="font-bold text-[#2D0A31]">{cat.name}</p>
              {cat.nameBn && <p className="text-xs text-[#65316B]">{cat.nameBn}</p>}
              <p className="mt-1 text-[11px] font-semibold text-[#7C3AED]">
                {cat.isInvestmentType ? 'Investment-based' : 'Free / Standard'}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await deleteCategory(cat.id);
                onRefresh();
              }}
              className="rounded-lg bg-white/80 p-1.5 text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminAdsPanel: React.FC<{
  ads: AdsConfig;
  onRefresh: () => void;
}> = ({ ads, onRefresh }) => {
  const [form, setForm] = useState<AdsConfig>(ads);
  const [msg, setMsg] = useState('');

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await saveAdsConfig(form);
        setMsg('Advertisement settings saved.');
        onRefresh();
      }}
      className="glass-surface max-w-2xl space-y-4 rounded-2xl p-6"
    >
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
        Advertisement Settings
      </h2>
      <p className="text-xs text-[#5C2563]">
        Ads never force clicks and never fake completions. If disabled or no ad provider is entered, users continue directly to the referral website.
      </p>

      <div className="flex flex-wrap gap-5 text-xs font-bold text-[#4A1252]">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
          Enable Ad System
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={form.preRedirectEnabled} onChange={(e) => setForm({ ...form, preRedirectEnabled: e.target.checked })} />
          Pre-Redirect Break
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={form.rewardedAdsEnabled} onChange={(e) => setForm({ ...form, rewardedAdsEnabled: e.target.checked })} />
          Allow Rewarded Ads (Watch & Earn)
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Provider Name</label>
          <input className="input-glass" value={form.providerName} onChange={(e) => setForm({ ...form, providerName: e.target.value })} placeholder="e.g. Google AdSense / Monetag" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Display Seconds (2–15)</label>
          <input type="number" min={2} max={15} className="input-glass font-mono" value={form.displaySeconds} onChange={(e) => setForm({ ...form, displaySeconds: Number(e.target.value) })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Ad Unit Label</label>
          <input className="input-glass" value={form.adUnitLabel} onChange={(e) => setForm({ ...form, adUnitLabel: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Ad Slot / Zone Identifier</label>
          <input className="input-glass font-mono text-xs" value={form.adSlotCode} onChange={(e) => setForm({ ...form, adSlotCode: e.target.value })} placeholder="Optional publisher slot ID" />
        </div>
      </div>

      {msg && <p className="text-xs font-bold text-emerald-700">{msg}</p>}
      <button type="submit" className="btn-neon-primary rounded-xl px-5 py-2.5 text-xs font-bold">
        Save Ad Settings
      </button>
    </form>
  );
};

export const AdminUsersPanel: React.FC<{
  users: UserProfile[];
  onRefresh: () => void;
}> = ({ users, onRefresh }) => (
  <div className="glass-surface overflow-hidden rounded-2xl p-5">
    <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
      Registered Users ({users.length})
    </h2>
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead>
          <tr className="border-b border-[#7C3AED]/15 text-xs uppercase text-[#65316B]">
            <th className="py-2 pr-3">Name</th>
            <th className="py-2 pr-3">Country</th>
            <th className="py-2 pr-3">Currency</th>
            <th className="py-2 pr-3 text-right">Points</th>
            <th className="py-2">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#7C3AED]/10">
          {users.map((u) => (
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
                    await adminUpdateUserStatus(u.uid, u.status === 'active' ? 'suspended' : 'active');
                    onRefresh();
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize ${
                    u.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {u.status}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export const AdminReportsPanel: React.FC<{
  reports: UserReport[];
  onRefresh: () => void;
}> = ({ reports, onRefresh }) => (
  <div className="space-y-4">
    <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
      User Reports ({reports.length})
    </h2>
    {reports.length === 0 ? (
      <div className="glass-surface rounded-2xl p-6 text-sm text-[#65316B]">No reports yet.</div>
    ) : (
      reports.map((rep) => (
        <div key={rep.id} className="glass-surface rounded-2xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-[#2D0A31]">
              {rep.siteName} — <span className="text-[#E11D74]">{rep.reason.replace('_', ' ')}</span>
            </h3>
            <span className="font-mono text-xs text-[#65316B]">{formatDate(rep.createdAtMs)}</span>
          </div>
          <p className="text-sm text-[#4A1C50]">{rep.details}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {(['open', 'reviewed', 'resolved'] as ReportStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={async () => {
                  await updateReportStatus(rep.id, st, '');
                  onRefresh();
                }}
                className={`rounded-lg px-3 py-1 text-xs font-bold capitalize ${
                  rep.status === st ? 'btn-neon-primary' : 'btn-glass-outline'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      ))
    )}
  </div>
);

export const AdminNotificationsPanel: React.FC<{
  notifications: NotificationItem[];
  onRefresh: () => void;
}> = ({ notifications, onRefresh }) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [level, setLevel] = useState<'info' | 'warning' | 'success'>('info');

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">Notifications</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await saveNotification({ title, message, level, active: true });
          setTitle('');
          setMessage('');
          onRefresh();
        }}
        className="glass-surface space-y-3 rounded-2xl p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input className="input-glass sm:col-span-2" placeholder="Notice title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <select className="input-glass" value={level} onChange={(e) => setLevel(e.target.value as typeof level)}>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
          </select>
        </div>
        <textarea rows={2} className="input-glass" placeholder="Message" value={message} onChange={(e) => setMessage(e.target.value)} required />
        <button type="submit" className="btn-neon-primary rounded-xl px-4 py-2 text-xs font-bold">
          Publish Notification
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
                await deleteNotification(n.id);
                onRefresh();
              }}
              className="rounded-lg bg-white/80 p-1.5 text-rose-600"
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
  general: GeneralConfig;
  homepage: HomepageConfig;
  onRefresh: () => void;
}> = ({ general, homepage, onRefresh }) => {
  const [gen, setGen] = useState(general);
  const [home, setHome] = useState(homepage);
  const [msg, setMsg] = useState('');

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await Promise.all([saveGeneralConfig(gen), saveHomepageConfig(home)]);
        setMsg('Homepage & branding saved.');
        onRefresh();
      }}
      className="glass-surface max-w-3xl space-y-4 rounded-2xl p-6"
    >
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
        Homepage & Branding
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Brand Name</label>
          <input className="input-glass" value={gen.brandName} onChange={(e) => setGen({ ...gen, brandName: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Contact Email</label>
          <input type="email" className="input-glass" value={gen.contactEmail} onChange={(e) => setGen({ ...gen, contactEmail: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Hero Title (EN)</label>
          <input className="input-glass" value={home.heroTitle} onChange={(e) => setHome({ ...home, heroTitle: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Hero Title (BN)</label>
          <input className="input-glass" value={home.heroTitleBn} onChange={(e) => setHome({ ...home, heroTitleBn: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Hero Subtitle (EN)</label>
          <textarea rows={2} className="input-glass" value={home.heroSubtitle} onChange={(e) => setHome({ ...home, heroSubtitle: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#5C2563]">Top Notice Banner Text</label>
          <input className="input-glass" value={home.noticeText} onChange={(e) => setHome({ ...home, noticeText: e.target.value })} />
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-bold text-[#4A1252]">
        <input type="checkbox" checked={home.showNoticeBanner} onChange={(e) => setHome({ ...home, showNoticeBanner: e.target.checked })} />
        Show Top Notice Banner on Homepage
      </label>

      {msg && <p className="text-xs font-bold text-emerald-700">{msg}</p>}
      <div>
        <button type="submit" className="btn-neon-primary rounded-xl px-5 py-2.5 text-xs font-bold">
          Save Homepage Content
        </button>
      </div>
    </form>
  );
};
