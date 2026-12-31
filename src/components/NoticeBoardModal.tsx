import { Megaphone, Send, X } from 'lucide-react';
import type { NoticeSettings } from '../types';
import { sanitizeHref } from '../lib/validation';
import type { AppLanguage } from '../lib/i18n';
import { UI_TEXT } from '../lib/i18n';

interface NoticeBoardModalProps {
  notice: NoticeSettings;
  language: AppLanguage;
  onClose: () => void;
}

export function NoticeBoardModal({ notice, language, onClose }: NoticeBoardModalProps) {
  const t = UI_TEXT[language];
  const safeTelegramUrl = sanitizeHref(notice.telegramUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-board-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg glass-panel rounded-3xl p-6 sm:p-8 six-neon-border six-neon-glow-active space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-Right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute top-4 right-4 w-11 h-11 rounded-2xl bg-white/10 hover:bg-[#E11D48]/30 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-4 pr-12">
          <div className="w-12 h-12 rounded-2xl shrink-0 six-neon-gradient flex items-center justify-center shadow-[0_0_24px_rgba(0,245,255,0.4)]">
            <Megaphone className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="text-xs font-medium text-[#00F5FF] mb-1">
              {t.noticeBoard}
            </div>
            <h2
              id="notice-board-title"
              className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug"
            >
              {notice.title}
            </h2>
          </div>
        </div>

        {/* Message Body */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 sm:p-5 text-sm sm:text-[15px] text-zinc-200 leading-relaxed whitespace-pre-line">
          {notice.message}
        </div>

        {/* Telegram Channel CTA + Large Close Button */}
        <div className="space-y-3">
          {safeTelegramUrl && (
            <a
              href={safeTelegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-13 px-6 rounded-2xl bg-gradient-to-r from-[#0088cc] via-[#00b4ff] to-[#00F5FF] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 shadow-[0_10px_28px_-8px_rgba(0,180,255,0.65)] hover:brightness-110 transition-all"
            >
              <Send className="w-4 h-4 sm:w-5 sm:h-5" />
              {notice.buttonText || t.joinTelegram}
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full h-13 px-6 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5 text-[#FF2A85]" />
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
