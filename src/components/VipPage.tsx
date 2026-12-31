import { Check, CheckCircle2, Clock, Copy, Crown, Send, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import type { PaymentMethod, UserProfile, VipRequestItem, VipSettings } from '../types';
import type { AppLanguage } from '../lib/i18n';
import { UI_TEXT } from '../lib/i18n';

interface VipPageProps {
  user: User | null;
  profile: UserProfile | null;
  vipSettings: VipSettings;
  myRequests: VipRequestItem[];
  isVipActive: boolean;
  language: AppLanguage;
  onGoogleSignIn: () => void;
  onSubmitRequest: (input: {
    senderNumber: string;
    transactionId: string;
    amount: number;
    paymentMethod: PaymentMethod;
  }) => Promise<void>;
}

export function VipPage({
  user,
  profile,
  vipSettings,
  myRequests,
  isVipActive,
  language,
  onGoogleSignIn,
  onSubmitRequest,
}: VipPageProps) {
  const t = UI_TEXT[language];
  const [copied, setCopied] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bKash');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [amount, setAmount] = useState(vipSettings.priceBdt || 30);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const pendingRequest = myRequests.find((r) => r.status === 'pending');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(vipSettings.paymentNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderNumber.trim() || senderNumber.trim().length < 5) {
      setFeedback({
        type: 'err',
        text: language === 'bn' ? 'সঠিক ফোন নাম্বার দিন।' : 'Enter a valid sender number.',
      });
      return;
    }
    if (!transactionId.trim() || transactionId.trim().length < 3) {
      setFeedback({
        type: 'err',
        text:
          language === 'bn'
            ? 'সঠিক ট্রানজেকশন কোড (TrxID) লিখুন।'
            : 'Enter a valid transaction ID.',
      });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await onSubmitRequest({
        senderNumber: senderNumber.trim(),
        transactionId: transactionId.trim().toUpperCase(),
        amount: Math.max(1, Math.round(amount)),
        paymentMethod,
      });
      setSenderNumber('');
      setTransactionId('');
      setFeedback({
        type: 'ok',
        text:
          language === 'bn'
            ? 'আপনার পেমেন্ট অনুরোধ জমা হয়েছে! অ্যাডমিন যাচাই করে কনফার্ম করলে আপনার VIP চালু হয়ে যাবে।'
            : 'Payment request submitted! It stays pending until confirmed by the admin.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 md:pb-20 space-y-6">
      {/* Hero Banner */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 six-neon-border six-neon-glow-active flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5C451]">
            <Crown className="w-4 h-4" />
            {vipSettings.packageName}
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
            {t.vipTitle}
          </h1>
          <p className="text-sm sm:text-[15px] text-zinc-300 max-w-xl leading-relaxed">
            {t.vipSubtitle}
          </p>
        </div>

        <div className="rounded-2xl bg-black/50 border border-[#F5C451]/45 px-6 py-4 text-center shrink-0">
          <div className="font-display text-3xl sm:text-4xl font-extrabold text-[#F5C451] tabular-nums">
            ৳{vipSettings.priceBdt}
          </div>
          <div className="text-xs text-zinc-300 mt-1">
            {vipSettings.durationDays} {language === 'bn' ? 'দিন · অ্যাড-ফ্রি' : 'Days · Ad-Free'}
          </div>
        </div>
      </div>

      {/* Active VIP Banner */}
      {isVipActive && profile?.vipExpiresAt && (
        <div className="rounded-2xl bg-[#00F5FF]/12 border border-[#00F5FF]/45 p-5 flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#00F5FF] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display font-bold text-white">{t.vipApprovedTitle}</h2>
            <p className="text-sm text-cyan-100">{t.vipApprovedDesc}</p>
            <div className="text-xs text-cyan-200 font-mono">
              {t.expiresOn}: {new Date(profile.vipExpiresAt).toLocaleString(language === 'bn' ? 'bn-BD' : 'en-US')}
            </div>
          </div>
        </div>
      )}

      {/* Pending Verification Banner */}
      {!isVipActive && pendingRequest && (
        <div className="rounded-2xl bg-[#F5C451]/12 border border-[#F5C451]/45 p-5 flex items-start gap-3">
          <Clock className="w-6 h-6 text-[#F5C451] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display font-bold text-white">{t.vipPendingTitle}</h2>
            <p className="text-sm text-amber-100">{t.vipPendingDesc}</p>
            <div className="text-xs text-amber-200 font-mono pt-1">
              TrxID: {pendingRequest.transactionId} · ৳{pendingRequest.amount} · {pendingRequest.paymentMethod}
            </div>
          </div>
        </div>
      )}

      {/* Payment Number Box */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="text-sm font-medium text-zinc-300">{t.paymentNumberLabel}</div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-black/50 border border-white/12 p-4">
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-bold tracking-wider text-[#00F5FF]">
              {vipSettings.paymentNumber}
            </div>
            <div className="text-xs text-zinc-400 mt-1">{vipSettings.paymentMethods}</div>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-sm font-medium text-white inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-[#00F5FF]" /> : <Copy className="w-4 h-4" />}
            {copied ? t.copied : t.copyNumber}
          </button>
        </div>
        <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
          {vipSettings.instructions}
        </p>
      </div>

      {/* Submission Form */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        {!user ? (
          <div className="text-center py-6 space-y-4">
            <p className="text-sm text-zinc-300 max-w-md mx-auto">
              {language === 'bn'
                ? 'VIP অনুরোধ সাবমিট করতে এবং আপনার অ্যাকাউন্টে প্রিমিয়াম চালু করতে আগে Google দিয়ে লগইন করুন।'
                : 'Sign in with Google first to link your VIP membership to your account.'}
            </p>
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="neon-btn h-12 px-7 rounded-xl text-sm cursor-pointer"
            >
              {t.signInGoogle}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-display text-lg font-bold text-white">
              {language === 'bn' ? 'পেমেন্টের তথ্য জমা দিন' : 'Submit Payment Details'}
            </h2>

            {feedback && (
              <div
                className={`rounded-xl px-4 py-3 text-sm border ${
                  feedback.type === 'ok'
                    ? 'bg-[#00F5FF]/12 border-[#00F5FF]/40 text-cyan-100'
                    : 'bg-[#E11D48]/14 border-[#E11D48]/40 text-rose-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">{t.paymentMethodLabel}</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0e0e18] border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
                >
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Rocket">Rocket</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">{t.amountLabel}</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value) || 0)}
                  className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm font-mono text-white focus:outline-none focus:border-[#00F5FF]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">{t.senderNumberLabel}</label>
                <input
                  type="tel"
                  required
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00F5FF]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300">{t.trxIdLabel}</label>
                <input
                  type="text"
                  required
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. BL9X2K7Q"
                  className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm font-mono uppercase text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00F5FF]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto h-12 px-8 rounded-xl neon-btn text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submitting ? t.submitting : t.submitVip}
            </button>
          </form>
        )}
      </div>

      {/* Request History */}
      {user && myRequests.length > 0 && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">{t.vipRequestHistory}</h2>
          <div className="divide-y divide-white/10">
            {myRequests.map((req) => (
              <div key={req.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-mono text-sm text-white">
                    {req.paymentMethod} · ৳{req.amount} · {req.transactionId}
                  </div>
                  <div className="text-xs text-zinc-400">
                    {req.senderNumber}
                    {req.adminNote ? ` · ${req.adminNote}` : ''}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    req.status === 'approved'
                      ? 'text-[#00F5FF]'
                      : req.status === 'rejected'
                      ? 'text-[#E11D48]'
                      : 'text-[#F5C451]'
                  }`}
                >
                  {req.status === 'approved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {req.status === 'rejected' && <XCircle className="w-3.5 h-3.5" />}
                  {req.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                  {req.status === 'approved'
                    ? t.statusApproved
                    : req.status === 'rejected'
                    ? t.statusRejected
                    : t.statusPending}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
