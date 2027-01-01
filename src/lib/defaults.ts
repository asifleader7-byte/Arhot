import type {
  BackgroundSettings,
  CategoryItem,
  GeneralSettings,
  NoticeSettings,
  VideoItem,
  VipSettings,
} from '../types';

export const NEON_PALETTE = [
  { name: 'Electric Purple', hex: '#9D4EDD' },
  { name: 'Royal Blue', hex: '#3B82F6' },
  { name: 'Neon Cyan', hex: '#00F5FF' },
  { name: 'Hot Pink', hex: '#FF2A85' },
  { name: 'Ruby Red', hex: '#E11D48' },
  { name: 'Metallic Gold', hex: '#F5C451' },
] as const;

export const DEFAULT_HERO_BACKDROP =
  '/src/assets/images/arhot_hero_backdrop_1798712205777.jpg';

export const DEFAULT_GENERAL_SETTINGS: GeneralSettings = {
  siteName: 'A.R.HOT🫦',
  tagline: 'প্রিমিয়াম নিয়ন সিনেমা স্ট্রিমিং — প্রতিটি স্ক্রিনে ঝকঝকে ও স্মুথ ভিডিও প্লেব্যাক।',
  footerText: '© 2026 A.R.HOT🫦. সর্বস্বত্ব সংরক্ষিত।',
  contactEmail: 'asifleader7@gmail.com',
  logoUrl: '',
  logoText: 'A.R.HOT🫦',
  showViews: true,
  allowSearch: true,
};

export const DEFAULT_BACKGROUND_SETTINGS: BackgroundSettings = {
  imageUrl: DEFAULT_HERO_BACKDROP,
  enabled: true,
  opacity: 52,
  blur: 4,
  brightness: 78,
  overlayOpacity: 62,
  position: 'center',
  size: 'cover',
};

export const DEFAULT_NOTICE_SETTINGS: NoticeSettings = {
  enabled: true,
  title: 'A.R.HOT🫦 অফিসিয়াল নোটিশ বোর্ড',
  message:
    'আমাদের নতুন আপডেট, এক্সক্লুসিভ ভিডিও এবং VIP অফার সবার আগে পেতে নিচের বাটনে ক্লিক করে অফিসিয়াল টেলিগ্রাম চ্যানেলে যুক্ত হন। কোনো সমস্যা হলে টেলিগ্রামে আমাদের সাপোর্টে মেসেজ করুন।',
  buttonText: 'টেলিগ্রাম চ্যানেলে যুক্ত হন',
  telegramUrl: 'https://t.me/',
  showEveryVisit: true,
};

export const DEFAULT_VIP_SETTINGS: VipSettings = {
  enabled: true,
  packageName: 'A.R.HOT VIP প্যাক',
  priceBdt: 30,
  durationDays: 3,
  paymentNumber: '01XXXXXXXXX',
  paymentMethods: 'bKash · Nagad · Rocket (Send Money)',
  instructions:
    'নিচের নাম্বারে ৩০ টাকা Send Money করুন। এরপর আপনার যে নাম্বার থেকে টাকা পাঠিয়েছেন, ট্রানজেকশন কোড (TrxID) এবং টাকার পরিমাণ লিখে নিচে সাবমিট করুন। অ্যাডমিন কনফার্ম করলেই আপনার আইডি ৩ দিনের জন্য অ্যাড-ফ্রি VIP হয়ে যাবে।',
};

export const STARTER_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-trending',
    name: 'ট্রেন্ডিং',
    slug: 'trending',
    description: 'এই মুহূর্তে সবচেয়ে জনপ্রিয় ও ট্রেন্ডিং ভিডিও।',
    color: '#FF2A85',
    order: 1,
    ownerId: 'system',
  },
  {
    id: 'cat-viral',
    name: 'ভাইরাল',
    slug: 'viral',
    description: 'সবচেয়ে বেশি শেয়ার হওয়া ভাইরাল ক্লিপসমূহ।',
    color: '#00F5FF',
    order: 2,
    ownerId: 'system',
  },
  {
    id: 'cat-new',
    name: 'নিউ',
    slug: 'new',
    description: 'একদম নতুন আপলোড করা ভিডিও।',
    color: '#9D4EDD',
    order: 3,
    ownerId: 'system',
  },
  {
    id: 'cat-hot',
    name: 'হট',
    slug: 'hot',
    description: 'স্পেশাল সিলেক্টেড হট ও প্রিমিয়াম রিলস।',
    color: '#E11D48',
    order: 4,
    ownerId: 'system',
  },
  {
    id: 'cat-cinema',
    name: 'সিনেমা',
    slug: 'cinema',
    description: 'উচ্চ মানের শর্ট ফিল্ম ও ভিজ্যুয়াল এপিক।',
    color: '#3B82F6',
    order: 5,
    ownerId: 'system',
  },
  {
    id: 'cat-spotlight',
    name: 'স্পটলাইট',
    slug: 'spotlight',
    description: 'বাছাই করা সেরা হাইলাইটস।',
    color: '#F5C451',
    order: 6,
    ownerId: 'system',
  },
];

export const STARTER_VIDEOS: VideoItem[] = [];
