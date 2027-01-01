import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';

export type MediaFolder = 'backgrounds' | 'thumbnails' | 'logos' | 'videos';

export interface UploadResult {
  url: string;
  provider: 'firebase-storage' | 'server-storage';
}

export async function compressImageFile(
  file: File,
  maxWidth = 1920,
  quality = 0.84
): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const cleanBase = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${cleanBase}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

function getStorageErrorHint(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : '';
  if (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    /not found|404/i.test(msg)
  ) {
    return 'Firebase Storage এখনো চালু করা হয়নি। Firebase Console → Build → Storage চালু করে Rules পাবলিশ করুন, অথবা আপাতত ছবির সরাসরি HTTPS লিংক ব্যবহার করুন।';
  }
  if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
    return 'Firebase Storage-এ ছবি আপলোডের অনুমতি নেই। Storage → Rules আপডেট করুন অথবা সরাসরি HTTPS ছবির লিংক বসান।';
  }
  return 'ছবি আপলোড করা যায়নি। Firebase Storage চালু আছে কিনা দেখুন অথবা সরাসরি HTTPS ছবির লিংক দিন।';
}

async function uploadToFirebaseStorage(
  file: File,
  folder: MediaFolder,
  onProgress?: (pct: number) => void
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
  const path = `arhot-media/${folder}/${Date.now()}-${safeName}`;
  const storageRef = ref(storage, path);

  return new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    const timeout =
      folder === 'videos'
        ? null
        : window.setTimeout(() => {
            task.cancel();
            reject(new Error('Image upload timed out'));
          }, 12000);

    task.on(
      'state_changed',
      (snap) => {
        if (snap.totalBytes > 0) {
          onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => {
        if (timeout !== null) window.clearTimeout(timeout);
        reject(err);
      },
      async () => {
        if (timeout !== null) window.clearTimeout(timeout);
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

async function uploadToServerFallback(
  file: File,
  storageHint: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('ছবি আপলোড করার আগে ভেরিফায়েড অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।');
  }
  const token = await user.getIdToken();

  return new Promise<string>((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = 12000;

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress?.(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      const text = xhr.responseText || '';
      const isJson =
        (xhr.getResponseHeader('content-type') || '').includes('application/json') ||
        text.trim().startsWith('{');

      if (isJson) {
        try {
          const data = JSON.parse(text) as { url?: string; error?: string };
          if (xhr.status >= 200 && xhr.status < 300 && data.url) {
            resolve(data.url);
            return;
          }
          reject(new Error(data.error || storageHint));
          return;
        } catch {
          // Fall through
        }
      }

      if (xhr.status === 413) {
        reject(new Error('ছবির ফাইলটি অনেক বড়। ছোট ছবি দিন অথবা সরাসরি HTTPS লিংক ব্যবহার করুন।'));
        return;
      }

      reject(new Error(storageHint));
    };

    xhr.ontimeout = () => reject(new Error(storageHint));
    xhr.onerror = () => reject(new Error(storageHint));
    xhr.send(formData);
  });
}

export async function uploadMediaFile(
  rawFile: File,
  folder: MediaFolder,
  onProgress?: (pct: number) => void
): Promise<UploadResult> {
  const maxWidth = folder === 'logos' ? 512 : folder === 'thumbnails' ? 960 : 1920;
  const processed =
    folder === 'videos' ? rawFile : await compressImageFile(rawFile, maxWidth, 0.84);

  try {
    const url = await uploadToFirebaseStorage(processed, folder, onProgress);
    return { url, provider: 'firebase-storage' };
  } catch (storageErr) {
    const hint = getStorageErrorHint(storageErr);
    onProgress?.(10);
    const url = await uploadToServerFallback(processed, hint, onProgress);
    return { url, provider: 'server-storage' };
  }
}
