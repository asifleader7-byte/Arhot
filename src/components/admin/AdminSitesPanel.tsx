import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { EarningSite, RiskLevel, SiteCategory, VerificationStatus } from '../../types';
import { deleteEarningSite, saveEarningSite } from '../../lib/dataService';
import { uploadMediaFile } from '../../lib/mediaUpload';
import { siteInputSchema, splitCommaList } from '../../lib/validation';

interface AdminSitesPanelProps {
  sites: EarningSite[];
  categories: SiteCategory[];
  onRefresh: () => void;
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
    verificationStatus: 'unverified',
    lastVerifiedDate: new Date().toISOString().slice(0, 10),
    featured: false,
    published: true,
  };
}

export const AdminSitesPanel: React.FC<AdminSitesPanelProps> = ({
  sites,
  categories,
  onRefresh,
}) => {
  const [editing, setEditing] = useState<SiteFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'proof' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const openEdit = (site: EarningSite) => {
    setError('');
    setMessage('');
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setMessage('');

    const parsedNum = editing.minimumWithdrawalUsd.trim()
      ? Number(editing.minimumWithdrawalUsd)
      : undefined;

    const payload = {
      name: editing.name,
      logoUrl: editing.logoUrl,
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
      paymentProofUrl: editing.paymentProofUrl,
      paymentProofNote: editing.paymentProofNote,
      referralLink: editing.referralLink,
      verificationStatus: editing.verificationStatus,
      lastVerifiedDate: editing.lastVerifiedDate,
      featured: editing.featured,
      published: editing.published,
    };

    const validated = siteInputSchema.safeParse(payload);
    if (!validated.success) {
      setError(validated.error.issues[0]?.message || 'Check your input fields.');
      return;
    }

    setSaving(true);
    try {
      await saveEarningSite({ id: editing.id, ...validated.data });
      setMessage(editing.id ? 'Website updated.' : 'Website added to directory.');
      setEditing(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save website.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (site: EarningSite) => {
    try {
      await deleteEarningSite(site.id);
      setConfirmDeleteId(null);
      setMessage(`Deleted ${site.name}.`);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
            Earning Websites ({sites.length})
          </h2>
          <p className="text-xs text-[#65316B]">
            Manage listings, referral links, verification status, payment proofs, and risk notices.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setMessage('');
            setEditing(emptyForm(categories));
          }}
          className="btn-neon-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
        >
          <Plus className="h-4 w-4" />
          Add Earning Website
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          {message}
        </div>
      )}
      {error && !editing && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="glass-surface overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#7C3AED]/15 bg-white/50 text-xs uppercase text-[#65316B]">
                <th className="px-4 py-3">Website</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7C3AED]/10">
              {sites.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#65316B]">
                    No earning websites added yet. Click &ldquo;Add Earning Website&rdquo; to publish your first entry.
                  </td>
                </tr>
              ) : (
                sites.map((site) => (
                  <tr key={site.id} className="hover:bg-white/45">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#2D0A31]">{site.name}</div>
                      <a
                        href={site.referralLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[#7C3AED] hover:underline"
                      >
                        Referral <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C2563]">
                      {categories.find((c) => c.id === site.categoryId)?.name || site.categoryId}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {site.investmentRequired ? (
                        <span className="text-[#C2410C]">Investment</span>
                      ) : (
                        <span className="text-[#6D28D9]">Free</span>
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
                        <span className="ml-2 text-[11px] text-[#65316B]">(Draft)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(site)}
                        className="mr-1.5 rounded-lg bg-white/80 p-2 text-[#7C3AED] hover:bg-white"
                        aria-label="Edit site"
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
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg bg-white/80 px-2 py-1 text-xs font-bold text-[#5C2563]"
                          >
                            No
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(site.id)}
                          className="rounded-lg bg-white/80 p-2 text-rose-600 hover:bg-rose-50"
                          aria-label="Delete site"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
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
              {editing.id ? 'Edit Earning Website' : 'Add Earning Website'}
            </h3>

            <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Website Name *</label>
                <input
                  className="input-glass"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Category *</label>
                <select
                  className="input-glass"
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  Referral Link (https://...) *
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

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Logo URL or Upload</label>
                <div className="flex gap-2">
                  <input
                    className="input-glass text-xs"
                    value={editing.logoUrl}
                    onChange={(e) => setEditing({ ...editing, logoUrl: e.target.value })}
                    placeholder="https://..."
                  />
                  <label className="btn-glass-outline inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading === 'logo' ? '...' : 'Up'}</span>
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
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  Payment Proof URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    className="input-glass text-xs"
                    value={editing.paymentProofUrl}
                    onChange={(e) => setEditing({ ...editing, paymentProofUrl: e.target.value })}
                    placeholder="https://..."
                  />
                  <label className="btn-glass-outline inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading === 'proof' ? '...' : 'Up'}</span>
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
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Description *</label>
                <textarea
                  rows={3}
                  className="input-glass"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">How It Works</label>
                <textarea
                  rows={3}
                  className="input-glass"
                  value={editing.howItWorks}
                  onChange={(e) => setEditing({ ...editing, howItWorks: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  Earning Methods (comma separated)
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
                  Payment Methods (comma separated)
                </label>
                <input
                  className="input-glass"
                  value={editing.paymentMethods}
                  onChange={(e) => setEditing({ ...editing, paymentMethods: e.target.value })}
                  placeholder="PayPal, Wise, USDT, bKash"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Minimum Withdrawal Label</label>
                <input
                  className="input-glass"
                  value={editing.minimumWithdrawal}
                  onChange={(e) => setEditing({ ...editing, minimumWithdrawal: e.target.value })}
                  placeholder="$5"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">
                  Approx Min Withdrawal (USD number)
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
                  Supported Countries (comma separated)
                </label>
                <input
                  className="input-glass"
                  value={editing.supportedCountries}
                  onChange={(e) => setEditing({ ...editing, supportedCountries: e.target.value })}
                  placeholder="Worldwide or BD, US, IN"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Age Requirement</label>
                <input
                  className="input-glass"
                  value={editing.ageRequirement}
                  onChange={(e) => setEditing({ ...editing, ageRequirement: e.target.value })}
                  placeholder="18+"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Verification Status</label>
                <select
                  className="input-glass"
                  value={editing.verificationStatus}
                  onChange={(e) =>
                    setEditing({ ...editing, verificationStatus: e.target.value as VerificationStatus })
                  }
                >
                  <option value="unverified">Unverified</option>
                  <option value="pending">Under Review</option>
                  <option value="verified">Verified</option>
                  <option value="warning">High Risk Warning</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Risk Level</label>
                <select
                  className="input-glass"
                  value={editing.riskLevel}
                  onChange={(e) => setEditing({ ...editing, riskLevel: e.target.value as RiskLevel })}
                >
                  <option value="unknown">Not Rated</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Last Verified Date</label>
                <input
                  type="date"
                  className="input-glass font-mono"
                  value={editing.lastVerifiedDate}
                  onChange={(e) => setEditing({ ...editing, lastVerifiedDate: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Fees Info</label>
                <input
                  className="input-glass"
                  value={editing.feesInfo}
                  onChange={(e) => setEditing({ ...editing, feesInfo: e.target.value })}
                  placeholder="e.g. 2% withdrawal fee"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Investment Details</label>
                <input
                  className="input-glass"
                  value={editing.investmentDetails}
                  onChange={(e) => setEditing({ ...editing, investmentDetails: e.target.value })}
                  placeholder="Leave blank if free, or describe deposit/plan requirement"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Risk Warning / Notice</label>
                <textarea
                  rows={2}
                  className="input-glass"
                  value={editing.riskInformation}
                  onChange={(e) => setEditing({ ...editing, riskInformation: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#5C2563]">Payment Proof Note</label>
                <input
                  className="input-glass"
                  value={editing.paymentProofNote}
                  onChange={(e) => setEditing({ ...editing, paymentProofNote: e.target.value })}
                  placeholder="Visible only when status is Verified"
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
                  Investment / Paid Required
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.featured}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="h-4 w-4 accent-[#7C3AED]"
                  />
                  Featured on Homepage
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Published (Public)
                </label>
              </div>

              {error && (
                <div className="sm:col-span-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  {error}
                </div>
              )}

              <div className="sm:col-span-2 flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="btn-glass-outline rounded-xl px-5 py-2.5 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-neon-primary rounded-xl px-6 py-2.5 text-xs font-bold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Website'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
