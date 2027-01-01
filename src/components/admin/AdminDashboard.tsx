import {
  BarChart3,
  Crown,
  Database,
  ExternalLink,
  Film,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Palette,
  Settings,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import type {
  AdminSection,
  BackgroundSettings,
  CategoryItem,
  GeneralSettings,
  NoticeSettings,
  VideoItem,
  VipRequestItem,
  VipSettings,
} from '../../types';
import { formatViews } from '../../lib/validation';
import { BrandMark } from '../BrandMark';
import { BackgroundSettingsPanel } from './BackgroundSettingsPanel';
import { VideoManagerPanel } from './VideoManagerPanel';
import { CategoryManagerPanel } from './CategoryManagerPanel';
import { LogoManagementPanel, WebsiteSettingsPanel } from './SiteAndLogoPanels';
import { StatsPanel } from './StatsPanel';
import { VipManagerPanel } from './VipManagerPanel';
import { NoticeManagerPanel } from './NoticeManagerPanel';

interface AdminDashboardProps {
  user: User;
  activeSection: AdminSection;
  onSectionChange: (s: AdminSection) => void;
  videos: VideoItem[];
  categories: CategoryItem[];
  generalSettings: GeneralSettings;
  backgroundSettings: BackgroundSettings;
  noticeSettings: NoticeSettings;
  vipSettings: VipSettings;
  vipRequests: VipRequestItem[];
  isUsingDatabaseCatalog: boolean;
  onPreviewBackground: (draft: BackgroundSettings | null) => void;
  onSaveBackground: (next: BackgroundSettings) => Promise<void>;
  onSaveGeneral: (next: GeneralSettings) => Promise<void>;
  onSaveNotice: (next: NoticeSettings) => Promise<void>;
  onSaveVipSettings: (next: VipSettings) => Promise<void>;
  onApproveVipRequest: (req: VipRequestItem, note?: string) => Promise<void>;
  onRejectVipRequest: (req: VipRequestItem, note?: string) => Promise<void>;
  onCreateVideo: (input: Omit<VideoItem, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateVideo: (
    videoId: string,
    updates: Partial<
      Pick<
        VideoItem,
        | 'title'
        | 'description'
        | 'thumbnailUrl'
        | 'videoUrl'
        | 'categoryId'
        | 'categoryName'
        | 'duration'
        | 'views'
        | 'status'
        | 'featured'
      >
    >
  ) => Promise<void>;
  onDeleteVideo: (videoId: string) => Promise<void>;
  onSaveCategory: (
    input: Omit<CategoryItem, 'ownerId' | 'createdAt' | 'updatedAt'>,
    isExisting: boolean
  ) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onSeedLibrary: () => Promise<void>;
  onSignOut: () => void;
  onViewPublicSite: () => void;
}

const NAV_ITEMS: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard },
  { id: 'vip_requests', label: 'VIP অনুরোধ', icon: Crown },
  { id: 'notice', label: 'নোটিশ বোর্ড', icon: Megaphone },
  { id: 'videos', label: 'ভিডিও ম্যানেজমেন্ট', icon: Film },
  { id: 'categories', label: 'ক্যাটাগরি', icon: FolderKanban },
  { id: 'background', label: 'ব্যাকগ্রাউন্ড সেটিংস', icon: ImageIcon },
  { id: 'settings', label: 'ওয়েবসাইট সেটিংস', icon: Settings },
  { id: 'logo', label: 'লোগো ও ব্র্যান্ডিং', icon: Palette },
  { id: 'featured', label: 'ফিচার্ড ভিডিও', icon: Star },
  { id: 'stats', label: 'পরিসংখ্যান', icon: BarChart3 },
];

function SmoothVideoGuideCard() {
  return (
    <div className="glass-panel rounded-2xl p-5 sm:p-6 border border-[#00F5FF]/25 space-y-3">
      <div className="flex items-center gap-2.5 text-sm font-bold text-[#00F5FF]">
        <Zap className="w-4 h-4 shrink-0" />
        স্মুথ ও লোডিং-মুক্ত ভিডিও আপলোড গাইড
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
        <div className="rounded-xl bg-white/[0.04] border border-white/8 p-3.5">
          <div className="font-semibold text-white mb-1">১. ১ ঘন্টার লম্বা ভিডিওর জন্য সেরা ব্যবস্থা</div>
          ১ ঘন্টার বড় ভিডিও বাফারিং ছাড়া চালাতে{' '}
          <span className="text-[#00F5FF]">Bunny Stream</span>,{' '}
          <span className="text-[#00F5FF]">Cloudflare Stream</span>, অথবা{' '}
          <span className="text-[#00F5FF]">Cloudflare R2 / Firebase Storage</span>-এ আপলোড করে
          সরাসরি <span className="text-[#00F5FF]">.m3u8 (HLS)</span> বা{' '}
          <span className="text-[#00F5FF]">.mp4</span> লিঙ্ক দিন।
        </div>
        <div className="rounded-xl bg-white/[0.04] border border-white/8 p-3.5">
          <div className="font-semibold text-white mb-1">২. MP4 আপলোড করলে যা মেনে চলবেন</div>
          ভিডিওটি <span className="text-[#F5C451]">MP4 (H.264 + AAC, 720p/1080p)</span> এবং{' '}
          <span className="text-[#F5C451]">faststart</span> মোডে রাখলে শুরু থেকে শেষ পর্যন্ত
          টেনে দেখলেও লোডিং আটকাবে না। থাম্বনেইল <span className="text-[#F5C451]">WebP/JPG (&lt;200 KB)</span>{' '}
          রাখুন।
        </div>
      </div>
    </div>
  );
}

export function AdminDashboard({
  user,
  activeSection,
  onSectionChange,
  videos,
  categories,
  generalSettings,
  backgroundSettings,
  noticeSettings,
  vipSettings,
  vipRequests,
  isUsingDatabaseCatalog,
  onPreviewBackground,
  onSaveBackground,
  onSaveGeneral,
  onSaveNotice,
  onSaveVipSettings,
  onApproveVipRequest,
  onRejectVipRequest,
  onCreateVideo,
  onUpdateVideo,
  onDeleteVideo,
  onSaveCategory,
  onDeleteCategory,
  onSeedLibrary,
  onSignOut,
  onViewPublicSite,
}: AdminDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');

  const totalViews = videos.reduce((acc, v) => acc + v.views, 0);
  const publishedCount = videos.filter((v) => v.status === 'published').length;
  const featuredCount = videos.filter((v) => v.featured).length;
  const pendingVipCount = vipRequests.filter((r) => r.status === 'pending').length;

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage('');
    try {
      await onSeedLibrary();
      setSeedMessage('প্রাথমিক ক্যাটালগ, নোটিশ ও VIP সেটিংস সফলভাবে ডাটাবেসে সেভ হয়েছে।');
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'ডাটাবেসে সেভ করা যায়নি।');
    } finally {
      setSeeding(false);
    }
  };

  const selectSection = (sec: AdminSection) => {
    onSectionChange(sec);
    setSidebarOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
        <BrandMark logoUrl={generalSettings.logoUrl} logoText={generalSettings.logoText} size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const showBadge = item.id === 'vip_requests' && pendingVipCount > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectSection(item.id)}
              className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between gap-2 text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'neon-btn'
                  : 'text-zinc-300 hover:text-white hover:bg-white/8'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {showBadge && (
                <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-[#F5C451] text-black shrink-0">
                  {pendingVipCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        <div className="px-3 py-2 text-xs text-zinc-400 truncate">
          {user.email}
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium text-rose-300 hover:text-white hover:bg-[#E11D48]/20 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          লগআউট
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen relative z-10 flex bg-[#050507]/55">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 border-r border-white/10 bg-[#07070d]/88 backdrop-blur-xl sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-[270px] max-w-[85vw] h-full bg-[#07070d] border-r border-white/12 z-10">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-white/10 bg-[#07070d]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-xl bg-white/8 hover:bg-white/14 flex items-center justify-center text-white cursor-pointer"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-zinc-400 truncate">
              অ্যাডমিন প্যানেল <span className="mx-1.5">/</span>
              <span className="text-white font-medium">
                {NAV_ITEMS.find((n) => n.id === activeSection)?.label || 'ওভারভিউ'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onViewPublicSite}
            className="h-10 px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#00F5FF]" />
            সাইট দেখুন
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  স্বাগতম, অ্যাডমিন
                </h1>
                <p className="text-sm text-zinc-400 mt-1">
                  ভিডিও, VIP পেমেন্ট অনুরোধ, নোটিশ বোর্ড, ব্যাকগ্রাউন্ড ও ব্র্যান্ডিং এখান থেকেই নিয়ন্ত্রণ করুন।
                </p>
              </div>

              {!isUsingDatabaseCatalog && (
                <div className="glass-panel rounded-2xl p-6 six-neon-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Database className="w-4 h-4 text-[#00F5FF]" />
                      ডাটাবেস ক্যাটালগ চালু করুন
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-300">
                      প্রাথমিক ৬টি ক্যাটাগরি, স্যাম্পল ভিডিও, নোটিশ বোর্ড ও VIP সেটিংস এক ক্লিকেই Firestore-এ সেভ করুন।
                    </p>
                    {seedMessage && <p className="text-xs text-[#00F5FF] pt-1">{seedMessage}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeed()}
                    className="h-11 px-5 rounded-xl neon-btn text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {seeding ? 'সেভ হচ্ছে...' : 'স্টার্টার লাইব্রেরি লোড করুন'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'মোট ভিডিও', val: String(videos.length), color: '#9D4EDD' },
                  { label: 'প্রকাশিত', val: String(publishedCount), color: '#00F5FF' },
                  { label: 'পেনডিং VIP', val: String(pendingVipCount), color: '#F5C451' },
                  { label: 'মোট ভিউ', val: formatViews(totalViews), color: '#FF2A85' },
                ].map((stat) => (
                  <div key={stat.label} className="glass-panel rounded-2xl p-5">
                    <div className="text-xs text-zinc-400">{stat.label}</div>
                    <div
                      className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold mt-2"
                      style={{ color: stat.color }}
                    >
                      {stat.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => onSectionChange('vip_requests')}
                  className="glass-card rounded-2xl p-5 text-left space-y-1.5 cursor-pointer"
                >
                  <Crown className="w-5 h-5 text-[#F5C451] mb-2" />
                  <div className="font-display font-semibold text-white">VIP অনুরোধ ও পেমেন্ট</div>
                  <p className="text-xs text-zinc-400">
                    বিকাশ/নগদ নাম্বার সেট করুন ও পেনডিং পেমেন্ট কনফার্ম করুন ({pendingVipCount} পেনডিং)।
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onSectionChange('notice')}
                  className="glass-card rounded-2xl p-5 text-left space-y-1.5 cursor-pointer"
                >
                  <Megaphone className="w-5 h-5 text-[#00F5FF] mb-2" />
                  <div className="font-display font-semibold text-white">নোটিশ বোর্ড ও টেলিগ্রাম</div>
                  <p className="text-xs text-zinc-400">
                    অ্যাপে ঢুকলেই যে নোটিশ পপআপ ও টেলিগ্রাম লিঙ্ক দেখাবে তা এডিট করুন।
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onSectionChange('background')}
                  className="glass-card rounded-2xl p-5 text-left space-y-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-5 h-5 text-[#FF2A85] mb-2" />
                  <div className="font-display font-semibold text-white">ব্যাকগ্রাউন্ড ও লোগো</div>
                  <p className="text-xs text-zinc-400">
                    সাইটের ব্যাকগ্রাউন্ড ছবি, ব্লার, উজ্জ্বলতা এবং ফিচার্ড ({featuredCount}) নিয়ন্ত্রণ করুন।
                  </p>
                </button>
              </div>

              <SmoothVideoGuideCard />
            </div>
          )}

          {activeSection === 'vip_requests' && (
            <VipManagerPanel
              vipSettings={vipSettings}
              requests={vipRequests}
              onSaveSettings={onSaveVipSettings}
              onApprove={onApproveVipRequest}
              onReject={onRejectVipRequest}
            />
          )}

          {activeSection === 'notice' && (
            <NoticeManagerPanel settings={noticeSettings} onSave={onSaveNotice} />
          )}

          {activeSection === 'videos' && (
            <div className="space-y-6">
              <SmoothVideoGuideCard />
              <VideoManagerPanel
                videos={videos}
                categories={categories}
                adminUid={user.uid}
                onCreate={onCreateVideo}
                onUpdate={onUpdateVideo}
                onDelete={onDeleteVideo}
              />
            </div>
          )}

          {activeSection === 'featured' && (
            <VideoManagerPanel
              videos={videos}
              categories={categories}
              adminUid={user.uid}
              featuredOnly
              onCreate={onCreateVideo}
              onUpdate={onUpdateVideo}
              onDelete={onDeleteVideo}
            />
          )}

          {activeSection === 'categories' && (
            <CategoryManagerPanel
              categories={categories}
              onSave={onSaveCategory}
              onDelete={onDeleteCategory}
            />
          )}

          {activeSection === 'background' && (
            <BackgroundSettingsPanel
              settings={backgroundSettings}
              onPreviewChange={onPreviewBackground}
              onSave={onSaveBackground}
            />
          )}

          {activeSection === 'settings' && (
            <WebsiteSettingsPanel settings={generalSettings} onSave={onSaveGeneral} />
          )}

          {activeSection === 'logo' && (
            <LogoManagementPanel settings={generalSettings} onSave={onSaveGeneral} />
          )}

          {activeSection === 'stats' && (
            <StatsPanel videos={videos} categories={categories} />
          )}
        </main>
      </div>
    </div>
  );
}
