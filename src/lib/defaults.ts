import type {
  AdsConfig,
  GeneralConfig,
  HomepageConfig,
  SiteCategory,
} from '../types';

export const DEFAULT_CATEGORIES: SiteCategory[] = [
  {
    id: 'free-earning',
    slug: 'free-earning',
    name: 'Free Earning Websites',
    nameBn: 'ফ্রি আর্নিং ওয়েবসাইট',
    description: 'Zero-deposit websites offering free tasks, bonuses, or micro-earnings.',
    isInvestmentType: false,
    sortOrder: 1,
    iconName: 'Gift',
  },
  {
    id: 'paid-investment',
    slug: 'paid-investment',
    name: 'Paid / Investment-Based Opportunities',
    nameBn: 'পেইড / ইনভেস্টমেন্ট সুযোগ',
    description: 'Platforms requiring upfront deposits or paid plans. Review risk warnings carefully.',
    isInvestmentType: true,
    sortOrder: 2,
    iconName: 'AlertTriangle',
  },
  {
    id: 'watch-earn',
    slug: 'watch-earn',
    name: 'Watch & Earn',
    nameBn: 'ওয়াচ অ্যান্ড আর্ন',
    description: 'Platforms rewarding users for watching approved videos or sponsored media.',
    isInvestmentType: false,
    sortOrder: 3,
    iconName: 'PlayCircle',
  },
  {
    id: 'task-earn',
    slug: 'task-earn',
    name: 'Task & Earn',
    nameBn: 'টাস্ক অ্যান্ড আর্ন',
    description: 'Micro-tasks, app testing, data labeling, and simple online jobs.',
    isInvestmentType: false,
    sortOrder: 4,
    iconName: 'CheckSquare',
  },
  {
    id: 'survey-earn',
    slug: 'survey-earn',
    name: 'Survey & Earn',
    nameBn: 'সার্ভে অ্যান্ড আর্ন',
    description: 'Market research panels and paid opinion surveys by country.',
    isInvestmentType: false,
    sortOrder: 5,
    iconName: 'ClipboardList',
  },
  {
    id: 'freelancing',
    slug: 'freelancing',
    name: 'Freelancing',
    nameBn: 'ফ্রিল্যান্সিং',
    description: 'Skill-based marketplaces for writing, design, coding, video editing, and VA work.',
    isInvestmentType: false,
    sortOrder: 6,
    iconName: 'Briefcase',
  },
  {
    id: 'affiliate-referral',
    slug: 'affiliate-referral',
    name: 'Affiliate & Referral Programs',
    nameBn: 'অ্যাফিলিয়েট ও রেফারেল প্রোগ্রাম',
    description: 'Partner programs earning commissions from qualified referrals.',
    isInvestmentType: false,
    sortOrder: 7,
    iconName: 'Users',
  },
  {
    id: 'gaming-rewards',
    slug: 'gaming-rewards',
    name: 'Gaming Rewards',
    nameBn: 'গেমিং রিওয়ার্ডস',
    description: 'Play-to-earn apps, tournaments, and mobile game milestone rewards.',
    isInvestmentType: false,
    sortOrder: 8,
    iconName: 'Gamepad2',
  },
  {
    id: 'other-opportunities',
    slug: 'other-opportunities',
    name: 'Other Online Opportunities',
    nameBn: 'অন্যান্য অনলাইন সুযোগ',
    description: 'Additional reviewed digital side-hustles and reward platforms.',
    isInvestmentType: false,
    sortOrder: 9,
    iconName: 'Compass',
  },
];

export const DEFAULT_GENERAL_CONFIG: GeneralConfig = {
  brandName: 'ARHOT',
  tagline: 'Global Online Earning Opportunity Directory',
  taglineBn: 'বিশ্বব্যাপী অনলাইন আয়ের সুযোগের ডিরেক্টরি',
  contactEmail: '',
  disclaimer:
    'ARHOT is an informational directory. Earnings vary by country, effort, and eligibility. Never invest money you cannot afford to lose, and always review verification status and risk notices before joining any platform.',
  disclaimerBn:
    'ARHOT একটি তথ্যভিত্তিক ডিরেক্টরি। আয় দেশ, যোগ্যতা ও কাজের ওপর নির্ভর করে। যে টাকা হারানোর ঝুঁকি নিতে পারবেন না তা কখনো বিনিয়োগ করবেন না এবং যেকোনো সাইটে যুক্ত হওয়ার আগে ভেরিফিকেশন ও ঝুঁকি সতর্কবার্তা দেখে নিন।',
};

export const DEFAULT_ADS_CONFIG: AdsConfig = {
  enabled: false,
  preRedirectEnabled: false,
  displaySeconds: 5,
  providerName: '',
  adUnitLabel: 'Sponsored message',
  adSlotCode: '',
  rewardedAdsEnabled: false,
};

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfig = {
  heroEyebrow: 'WORLDWIDE DIRECTORY',
  heroEyebrowBn: 'বিশ্বব্যাপী ডিরেক্টরি',
  heroTitle: 'Discover verified online earning opportunities worldwide.',
  heroTitleBn: 'বিশ্বজুড়ে যাচাইকৃত অনলাইন আয়ের সুযোগ খুঁজে নিন।',
  heroSubtitle:
    'Compare free and investment-based platforms, check country support, withdrawal minimums, payment methods, and honest risk notices before you register.',
  heroSubtitleBn:
    'ফ্রি এবং ইনভেস্টমেন্ট প্ল্যাটফর্ম তুলনা করুন, দেশভিত্তিক সুবিধা, সর্বনিম্ন উত্তোলন, পেমেন্ট মেথড ও ঝুঁকি সতর্কবার্তা দেখে নিরাপদে রেজিস্ট্রেশন করুন।',
  featuredTitle: 'Featured Opportunities',
  featuredTitleBn: 'বিশেষ বাছাইকৃত সুযোগসমূহ',
  noticeText: '',
  noticeTextBn: '',
  showNoticeBanner: false,
};
