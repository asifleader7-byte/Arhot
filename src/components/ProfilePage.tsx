import {
  Bookmark,
  Check,
  Crown,
  Globe,
  History,
  LogOut,
  Pencil,
  User as UserIcon,
} from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import type { UserProfile } from '../types';
import type { AppLanguage } from '../lib/i18n';
import { UI_TEXT } from '../lib/i18n';

interface ProfilePageProps {
  user: User | null;
  profile: UserProfile | null;
  isVipActive: boolean;
  savedCount: number;
  historyCount: number;
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onOpenSection: (view: 'saved' | 'history' | 'vip') => void;
}

export function ProfilePage({
  user,
  profile,
  isVipActive,
  savedCount,
  historyCount,
  language,
  onLanguageChange,
  onGoogleSignIn,
  onSignOut,
  onUpdateDisplayName,
  onOpenSection,
}: ProfilePageProps) {
  const t = UI_TEXT[language];
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profile?.displayName || user?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState('');

  const shownName = profile?.displayName || user?.displayName || 'Viewer';

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    setSavingName(true);
    setNameMsg('');
    try {
      await onUpdateDisplayName(draftName.trim());
      setEditingName(false);
      setNameMsg(language === 'bn' ? 'নাম আপডেট হয়েছে।' : 'Name updated.');
    } catch (err) {
      setNameMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <main className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 md:pb-20 space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">{t.profileTitle}</h1>

      <div className="glass-panel rounded-3xl p-6 sm:p-8 six-neon-border space-y-6">
        {!user ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 rounded-full mx-auto bg-white/8 border border-white/14 flex items-center justify-center">
              <UserIcon className="w-7 h-7 text-[#00F5FF]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-white">
                {language === 'bn'
                  ? 'নতুন অ্যাকাউন্ট রেজিস্ট্রেশন বা লগইন'
                  : 'Register or Sign In'}
              </h2>
              <p className="text-sm text-zinc-300 max-w-md mx-auto leading-relaxed">
                {t.signInPrompt}
              </p>
            </div>
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="neon-btn h-12 px-7 rounded-xl text-sm cursor-pointer"
            >
              {t.signInGoogle}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {user.photoURL?.trim() ? (
                  <img
                    src={user.photoURL.trim()}
                    alt={shownName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border-2 border-[#00F5FF]"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                    <UserIcon className="w-7 h-7 text-[#00F5FF]" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="font-display text-lg font-bold text-white truncate">
                      {shownName}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(shownName);
                        setEditingName((prev) => !prev);
                        setNameMsg('');
                      }}
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-zinc-400 hover:text-[#00F5FF] hover:bg-white/10 cursor-pointer"
                      aria-label="Edit display name"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-xs text-zinc-400 truncate">{user.email}</div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold mt-1.5 ${
                      isVipActive ? 'text-[#F5C451]' : 'text-zinc-400'
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5" />
                    {isVipActive ? t.vipActiveBadge : t.freePlan}
                  </div>
                  {isVipActive && profile?.vipExpiresAt && (
                    <div className="text-[11px] text-cyan-200 font-mono mt-0.5">
                      {t.expiresOn}:{' '}
                      {new Date(profile.vipExpiresAt).toLocaleDateString(
                        language === 'bn' ? 'bn-BD' : 'en-US'
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="h-10 px-4 rounded-xl bg-white/8 hover:bg-[#E11D48]/20 border border-white/14 text-sm text-zinc-200 hover:text-rose-200 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {t.signOut}
              </button>
            </div>

            {editingName && (
              <form
                onSubmit={handleSaveName}
                className="flex items-center gap-2 pt-3 border-t border-white/10"
              >
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder={language === 'bn' ? 'আপনার নাম লিখুন' : 'Enter your name'}
                  className="flex-1 h-10 px-3.5 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  className="h-10 px-4 rounded-xl neon-btn text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  {language === 'bn' ? 'সেভ' : 'Save'}
                </button>
              </form>
            )}

            {nameMsg && <div className="text-xs text-[#00F5FF]">{nameMsg}</div>}
          </div>
        )}
      </div>

      {/* Quick Navigation Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onOpenSection('saved')}
          className="glass-card rounded-2xl p-4 sm:p-5 text-left space-y-1 cursor-pointer"
        >
          <Bookmark className="w-5 h-5 text-[#FF2A85]" />
          <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-white">
            {savedCount}
          </div>
          <div className="text-xs text-zinc-400">{t.saved}</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenSection('history')}
          className="glass-card rounded-2xl p-4 sm:p-5 text-left space-y-1 cursor-pointer"
        >
          <History className="w-5 h-5 text-[#00F5FF]" />
          <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-white">
            {historyCount}
          </div>
          <div className="text-xs text-zinc-400">{t.history}</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenSection('vip')}
          className="glass-card rounded-2xl p-4 sm:p-5 text-left space-y-1 cursor-pointer"
        >
          <Crown className="w-5 h-5 text-[#F5C451]" />
          <div className="font-display text-base sm:text-xl font-bold text-[#F5C451] truncate">
            {isVipActive ? 'VIP' : 'Free'}
          </div>
          <div className="text-xs text-zinc-400">{t.vip}</div>
        </button>
      </div>

      {/* Language Switcher */}
      <div className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-[#00F5FF]" />
          <div>
            <div className="text-sm font-medium text-white">{t.language}</div>
            <div className="text-xs text-zinc-400">বাংলা / English</div>
          </div>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8 border border-white/10">
          <button
            type="button"
            onClick={() => onLanguageChange('bn')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              language === 'bn' ? 'neon-btn' : 'text-zinc-300 hover:text-white'
            }`}
          >
            বাংলা
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              language === 'en' ? 'neon-btn' : 'text-zinc-300 hover:text-white'
            }`}
          >
            EN
          </button>
        </div>
      </div>
    </main>
  );
}
