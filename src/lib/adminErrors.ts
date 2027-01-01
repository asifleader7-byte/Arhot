import type { Language } from '../types';

/**
 * Converts Firebase / Firestore / Storage / Auth / Zod / network errors into clear, plain
 * Bengali or English messages (never leaks raw JSON blobs into the UI).
 */
export function toAdminError(err: unknown, lang: Language = 'bn'): string {
  const isEn = lang === 'en';
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : isEn
          ? 'An unknown error occurred.'
          : 'অজানা সমস্যা হয়েছে।';

  let extracted = rawMessage;
  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: string;
        authInfo?: { email?: string | null; emailVerified?: boolean | null };
      };
      extracted = parsed.error || rawMessage;
      if (parsed.authInfo?.email && parsed.authInfo.emailVerified === false) {
        return isEn
          ? `Your email (${parsed.authInfo.email}) is not verified yet. Sign in with Google or verify your email and try again.`
          : `আপনার ইমেইল (${parsed.authInfo.email}) এখনো ভেরিফাই করা হয়নি। Google Sign-In দিয়ে লগইন করুন অথবা ইমেইল ভেরিফাই করে আবার চেষ্টা করুন।`;
      }
    } catch {
      // keep rawMessage
    }
  }

  const code = (err as { code?: string })?.code || '';
  const combined = `${code} ${extracted}`.toLowerCase();

  if (
    combined.includes('permission-denied') ||
    combined.includes('missing or insufficient permissions')
  ) {
    return isEn
      ? 'Permission denied by Firestore Rules. Publish the updated firestore.rules in Firebase Console and sign in as the verified admin (asifleader7@gmail.com).'
      : 'ফায়ারবেস Firestore Rules-এ সেভ করার অনুমতি নেই। অনুগ্রহ করে Firebase Console → Firestore Database → Rules-এ নতুন রুলস পেস্ট করে Publish করুন এবং ভেরিফায়েড অ্যাডমিন (asifleader7@gmail.com) দিয়ে লগইন নিশ্চিত করুন।';
  }

  if (
    combined.includes('storage/bucket-not-found') ||
    combined.includes('storage/project-not-found') ||
    (combined.includes('not found') && combined.includes('storage'))
  ) {
    return isEn
      ? 'Firebase Storage is not enabled. Enable Storage in Firebase Console or paste a direct https:// image URL instead.'
      : 'Firebase Storage এখনো চালু করা হয়নি। আপাতত ImgBB/Cloudinary বা সরাসরি HTTPS ছবির লিংক ব্যবহার করুন।';
  }

  if (
    combined.includes('storage/unauthorized') ||
    combined.includes('storage/unauthenticated')
  ) {
    return isEn
      ? 'No upload permission (Storage Rules). Update Storage Rules or paste a direct https:// image URL.'
      : 'ছবি আপলোডের অনুমতি (Storage Rules) নেই। সরাসরি HTTPS ছবির লিংক বসান।';
  }

  if (combined.includes('timed out') || combined.includes('timeout')) {
    return isEn
      ? 'Request timed out. Check your internet connection and try again.'
      : 'সার্ভারে সাড়া পেতে বেশি সময় লেগেছে। ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন।';
  }

  if (
    combined.includes('unavailable') ||
    combined.includes('offline') ||
    combined.includes('network')
  ) {
    return isEn
      ? 'Network or Firebase server unreachable. Check your connection and retry.'
      : 'ইন্টারনেট বা ফায়ারবেস সার্ভারে সংযোগ পাওয়া যাচ্ছে না। নেটওয়ার্ক চেক করে আবার চেষ্টা করুন।';
  }

  if (combined.includes('not-found') || combined.includes('no document to update')) {
    return isEn
      ? 'Record not found in Firestore yet. Save it as a new item.'
      : 'এই তথ্যটি এখনো ফায়ারবেসে সেভ নেই। দয়া করে নতুন করে সংরক্ষণ করুন।';
  }

  if (combined.includes('invalid-credential') || combined.includes('wrong-password')) {
    return isEn
      ? 'Incorrect email or password.'
      : 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।';
  }

  if (combined.includes('user-not-found')) {
    return isEn
      ? 'No admin account found for this email.'
      : 'এই ইমেইলে কোনো অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি।';
  }

  if (combined.includes('popup-closed-by-user')) {
    return isEn
      ? 'Google sign-in popup was closed. Please try again.'
      : 'গুগল লগইন পপআপটি বন্ধ করে দেওয়া হয়েছে। আবার চেষ্টা করুন।';
  }

  if (combined.includes('too-many-requests')) {
    return isEn
      ? 'Too many attempts. Please wait a bit and try again.'
      : 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।';
  }

  if (combined.includes('operation-not-allowed')) {
    return isEn
      ? 'Enable this sign-in method in Firebase Console → Authentication → Sign-in method.'
      : 'Firebase Console → Authentication → Sign-in method থেকে এই লগইন পদ্ধতি চালু করুন।';
  }

  if (combined.includes('already been processed')) {
    return isEn
      ? 'This claim has already been reviewed.'
      : 'এই ক্লেইমটি আগেই রিভিউ করা হয়ে গেছে।';
  }

  if (combined.includes('url must start with https')) {
    return isEn
      ? 'URL must start with https:// or http://'
      : 'লিংকটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।';
  }

  if (combined.includes('name is required')) {
    return isEn ? 'Name is required.' : 'নাম অবশ্যই দিতে হবে।';
  }

  if (combined.includes('description')) {
    return isEn
      ? 'Please enter at least 10 characters for the description.'
      : 'কমপক্ষে ১০ অক্ষরের বিবরণ লিখুন।';
  }

  if (combined.includes('referral')) {
    return isEn
      ? 'Please provide a valid referral URL (https://...).'
      : 'সঠিক রেফারেল লিংক (https://...) দিতে হবে।';
  }

  if (!isEn && /[\u0980-\u09FF]/.test(extracted)) {
    return extracted;
  }

  if (isEn && !rawMessage.trim().startsWith('{') && !/[\u0980-\u09FF]/.test(extracted)) {
    return extracted;
  }

  return isEn
    ? 'Action could not be completed. Verify your inputs and Firestore Rules.'
    : 'কাজটি সম্পন্ন করা যায়নি। দয়া করে তথ্য ও ফায়ারবেস Rules চেক করে আবার চেষ্টা করুন।';
}

export function toBanglaAdminError(err: unknown): string {
  return toAdminError(err, 'bn');
}
