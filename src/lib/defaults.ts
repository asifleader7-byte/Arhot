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

export const STARTER_VIDEOS: VideoItem[] = [
  {
    id: 'vid-midnight-aurora',
    title: 'মিডনাইট অরোরা স্কাইলাইন — ৪কে রিল',
    description:
      'ইলেকট্রিক পার্পল, নিয়ন সায়ান ও গোল্ডেন আলোয় ভেজা ভবিষ্যতের শহরের চমৎকার এরিয়াল ভিডিও।',
    thumbnailUrl: '/src/assets/images/video_thumb_neon_city_1798712204071.jpg',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    categoryId: 'cat-trending',
    categoryName: 'ট্রেন্ডিং',
    duration: '00:15',
    views: 18420,
    status: 'published',
    featured: true,
    ownerId: 'system',
    createdAt: '2026-12-28T18:30:00Z',
  },
  {
    id: 'vid-ruby-tunnel-run',
    title: 'রুবি টানেল রান — হাইপারকার শোকেস',
    description:
      'ম্যাট ব্ল্যাক হাইপারকারের দুর্দান্ত স্পিড এবং রুবি রেড লাইট ট্রেইলের অসাধারণ সিনেমাটিক দৃশ্য।',
    thumbnailUrl: '/src/assets/images/video_thumb_hypercar_1798712205661.jpg',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    categoryId: 'cat-viral',
    categoryName: 'ভাইরাল',
    duration: '00:15',
    views: 26810,
    status: 'published',
    featured: true,
    ownerId: 'system',
    createdAt: '2026-12-29T12:15:00Z',
  },
  {
    id: 'vid-liquid-gold-silk',
    title: 'লিকুইড গোল্ড ও হট পিঙ্ক ফ্যাশন ফিল্ম',
    description:
      'মেটালিক গোল্ড ও হট পিঙ্ক রিম লাইটিংয়ে তৈরি প্রিমিয়াম স্টুডিও ফ্যাশন এডিটোরিয়াল।',
    thumbnailUrl: '/src/assets/images/video_thumb_fashion_gold_1798712205604.jpg',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    categoryId: 'cat-hot',
    categoryName: 'হট',
    duration: '01:00',
    views: 14290,
    status: 'published',
    featured: true,
    ownerId: 'system',
    createdAt: '2026-12-27T09:00:00Z',
  },
  {
    id: 'vid-arena-spectrum',
    title: 'অ্যারিনা স্পেকট্রাম লাইভ কনসার্ট',
    description:
      'ছয়-রঙা নিয়ন লেজার ও মিউজিক্যাল এনার্জিতে ভরপুর দুর্দান্ত লাইভ অ্যারিনা ভিজ্যুয়াল।',
    thumbnailUrl: '/src/assets/images/video_thumb_stage_concert_1798712206761.jpg',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
    categoryId: 'cat-new',
    categoryName: 'নিউ',
    duration: '00:15',
    views: 31540,
    status: 'published',
    featured: false,
    ownerId: 'system',
    createdAt: '2026-12-26T21:45:00Z',
  },
  {
    id: 'vid-orbital-nebula',
    title: 'অরবিটাল অবজারভেটরি — স্পেস ড্রিফট',
    description:
      'গভীর মহাকাশের রঙিন নেবুলা ও স্পেস স্টেশনের অসাধারণ ওয়াইডস্ক্রিন ভিজ্যুয়াল।',
    thumbnailUrl: '/src/assets/images/video_thumb_space_odyssey_1798712206213.jpg',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    categoryId: 'cat-cinema',
    categoryName: 'সিনেমা',
    duration: '00:15',
    views: 22195,
    status: 'published',
    featured: true,
    ownerId: 'system',
    createdAt: '2026-12-25T16:10:00Z',
  },
  {
    id: 'vid-obsidian-prism',
    title: 'অবসিডিয়ান প্রিজম — স্পেশাল শোকেস',
    description:
      'A.R.HOT প্ল্যাটফর্মের সিগনেচার ছয়-রঙা অ্যাম্বিয়েন্ট হাইলাইট ও টেস্ট রিল।',
    thumbnailUrl: '/src/assets/images/arhot_hero_backdrop_1798712205777.jpg',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    categoryId: 'cat-spotlight',
    categoryName: 'স্পটলাইট',
    duration: '09:56',
    views: 42880,
    status: 'published',
    featured: false,
    ownerId: 'system',
    createdAt: '2026-12-24T10:00:00Z',
  },
];
