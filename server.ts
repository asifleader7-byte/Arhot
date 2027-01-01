import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const PORT = Number(process.env.PORT) || 3000;
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const adminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({ projectId: firebaseConfig.projectId });

const adminAuth = getAuth(adminApp);

const BOOTSTRAP_ADMIN_EMAIL = 'asifleader7@gmail.com';
const EXTRA_ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((item) => item.trim().toLowerCase())
  .filter(Boolean);

function isAllowedAdminEmail(email?: string): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return normalized === BOOTSTRAP_ADMIN_EMAIL || EXTRA_ADMIN_EMAILS.includes(normalized);
}

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_EXT[file.mimetype];
    if (!ext) {
      cb(new Error('Unsupported file type'), '');
      return;
    }
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_EXT[file.mimetype]) {
      cb(new Error('Only JPG, PNG, WebP, GIF images and MP4, WebM, MOV videos are allowed.'));
      return;
    }
    cb(null, true);
  },
});

async function requireVerifiedAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const idToken = authHeader.slice(7).trim();
    if (!idToken) {
      res.status(401).json({ error: 'Missing authentication token.' });
      return;
    }

    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email_verified || !isAllowedAdminEmail(decoded.email)) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }

    res.locals.adminUid = decoded.uid;
    res.locals.adminEmail = decoded.email;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ARHOT' });
  });

  app.post('/api/upload', requireVerifiedAdmin, (req, res) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Upload failed.';
        res.status(400).json({ error: message });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No file provided.' });
        return;
      }

      const resolvedPath = path.resolve(UPLOAD_DIR, req.file.filename);
      if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      const kind = req.file.mimetype.startsWith('video/') ? 'video' : 'image';
      if (kind === 'image' && req.file.size > 15 * 1024 * 1024) {
        fs.unlink(resolvedPath, () => {});
        res.status(400).json({ error: 'Images must be 15 MB or smaller.' });
        return;
      }

      res.status(201).json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
        kind,
      });
    });
  });

  app.delete('/api/upload/:filename', requireVerifiedAdmin, (req, res) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(jpg|png|webp|gif|mp4|webm|mov)$/i.test(rawName)) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const target = path.resolve(UPLOAD_DIR, rawName);
    if (!target.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid path.' });
      return;
    }
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
    res.json({ deleted: true });
  });

  app.use(
    '/uploads',
    express.static(UPLOAD_DIR, {
      fallthrough: false,
      maxAge: '365d',
      immutable: true,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const msg = err instanceof Error ? err.message : 'Server error while processing upload.';
      res.status(500).json({ error: msg });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`A.R.HOT server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start A.R.HOT server:', err);
  process.exit(1);
});
