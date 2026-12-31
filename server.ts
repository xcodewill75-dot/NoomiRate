import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/ogg': 'ogv',
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  ogv: 'video/ogg',
};

const SAFE_UPLOAD_NAME = /^[a-f0-9-]{8,64}\.(jpg|jpeg|png|webp|gif|mp4|webm|mov|ogv)$/;

const app = express();
app.set('trust proxy', 1);

// Raw binary upload route (must be registered BEFORE express.json)
app.post(
  '/api/upload',
  express.raw({
    type: ['image/*', 'video/*'],
    limit: '25mb',
  }),
  (req: Request, res: Response) => {
    try {
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const ext = MIME_TO_EXT[contentType];
      if (!ext) {
        res.status(400).json({ error: 'Неподдерживаемый формат файла. Разрешены JPG, PNG, WebP, GIF, MP4, WebM, MOV.' });
        return;
      }

      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        res.status(400).json({ error: 'Пустой файл.' });
        return;
      }
      if (buf.length > 25 * 1024 * 1024) {
        res.status(413).json({ error: 'Файл слишком большой (максимум 25 МБ).' });
        return;
      }

      const filename = `${crypto.randomUUID()}.${ext}`;
      const filePath = path.join(UPLOADS_DIR, filename);
      fs.writeFileSync(filePath, buf);

      res.status(201).json({
        url: `/uploads/${filename}`,
        mimeType: contentType,
        size: buf.length,
        kind: contentType.startsWith('video/') ? 'video' : 'image',
      });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Не удалось сохранить файл на сервере.' });
    }
  },
);

// Serve uploaded media with Range support for video seeking
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const filename = req.params.filename || '';
  if (!SAFE_UPLOAD_NAME.test(filename)) {
    res.status(400).json({ error: 'Некорректное имя файла.' });
    return;
  }

  const filePath = path.join(UPLOADS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Файл не найден.' });
    return;
  }

  const stat = fs.statSync(filePath);
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const contentType = EXT_TO_MIME[ext] || 'application/octet-stream';
  const range = req.headers.range;

  res.setHeader('Content-Type', contentType);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=86400');

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (!match) {
      res.status(416).end();
      return;
    }
    const start = parseInt(match[1], 10);
    const end = match[2] ? parseInt(match[2], 10) : stat.size - 1;
    if (start >= stat.size || end >= stat.size || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${stat.size}`).end();
      return;
    }
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
    res.setHeader('Content-Length', String(end - start + 1));
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.setHeader('Content-Length', String(stat.size));
  fs.createReadStream(filePath).pipe(res);
});

app.use(express.json({ limit: '2mb' }));

const EvaluateTrickSchema = z.object({
  trickName: z.string().min(1).max(120),
  description: z.string().max(500).optional().default(''),
  videoUrl: z.string().max(600),
  videoSource: z.enum(['url', 'upload']),
  templates: z
    .array(
      z.object({
        id: z.string().max(128),
        trickName: z.string().max(120),
        points: z.number().int().min(0).max(50000),
        notes: z.string().max(400).optional().default(''),
      }),
    )
    .max(100),
});

app.post('/api/ai/evaluate-trick', async (req: Request, res: Response) => {
  const parsed = EvaluateTrickSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Некорректные данные трюка.' });
    return;
  }

  const { trickName, description, videoUrl, videoSource, templates } = parsed.data;

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'API-ключ ИИ не настроен на сервере. Проверьте Settings > Secrets.',
    });
    return;
  }

  if (templates.length === 0) {
    res.json({
      matched: false,
      matchedTemplateId: null,
      matchedName: null,
      points: null,
      videoVerified: false,
      confidence: 0,
      reason: 'База эталонных оценок админа пока пуста — трюк отправлен на ручную проверку главному админу.',
    });
    return;
  }

  try {
    const contentBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'video'; mime_type: string; data: string }
    > = [];

    let hasAttachedVideo = false;

    if (videoSource === 'upload' && videoUrl.startsWith('/uploads/')) {
      const filename = videoUrl.replace('/uploads/', '').trim();
      if (SAFE_UPLOAD_NAME.test(filename)) {
        const fullPath = path.join(UPLOADS_DIR, filename);
        if (fs.existsSync(fullPath)) {
          const stat = fs.statSync(fullPath);
          const ext = filename.split('.').pop()?.toLowerCase() || '';
          const mimeType = EXT_TO_MIME[ext];
          if (mimeType?.startsWith('video/') && stat.size > 0 && stat.size <= 12 * 1024 * 1024) {
            const base64 = fs.readFileSync(fullPath).toString('base64');
            contentBlocks.push({
              type: 'video',
              mime_type: mimeType,
              data: base64,
            });
            hasAttachedVideo = true;
          }
        }
      }
    }

    const templateLines = templates
      .map(
        (t) =>
          `- id="${t.id}" | трюк="${t.trickName}" | баллов=${t.points}${t.notes ? ` | заметка="${t.notes}"` : ''}`,
      )
      .join('\n');

    contentBlocks.push({
      type: 'text',
      text: [
        `Ты — строгий судья платформы NoomiRate (игра NoomiClone).`,
        `Игрок отправил трюк:`,
        `Название: "${trickName}"`,
        description ? `Комментарий игрока: "${description}"` : '',
        `Источник видео: ${videoSource === 'upload' ? (hasAttachedVideo ? 'загруженный видеофайл (прикреплён выше, внимательно посмотри его)' : 'загруженный файл слишком большой для предпросмотра') : `внешняя ссылка (${videoUrl})`}`,
        ``,
        `Эталонные оценки, которым тебя обучил главный админ:`,
        templateLines,
        ``,
        `Правила:`,
        `1. Определи, совпадает ли отправленный трюк (точно или по смыслу, например "1620" == "Трюк 1620" == "1620 rotation") с одним из эталонов админа.`,
        `2. Если прикреплено видео — обязательно проверь, что это реальное игровое/спортивное видео с трюком, не чёрный экран, не спам и не пустое видео. Если видео плохое, подозрительное или не соответствует трюку, ставь videoVerified=false.`,
        `3. Если это только внешняя ссылка (видео не прикреплено), можно поставить videoVerified=false чтобы админ лично посмотрел ссылку, но указать matched=true и предполагаемые баллы из эталона.`,
        `4. Если трюк новый и не совпадает ни с одним эталоном, ставь matched=false.`,
        `5. Пиши короткое и понятное объяснение (reason) на русском языке.`,
      ]
        .filter(Boolean)
        .join('\n'),
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: contentBlocks,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            matched: { type: 'boolean' },
            matchedTemplateId: { type: 'string' },
            matchedName: { type: 'string' },
            points: { type: 'integer' },
            videoVerified: { type: 'boolean' },
            confidence: { type: 'number' },
            reason: { type: 'string' },
          },
          required: ['matched', 'videoVerified', 'confidence', 'reason'],
        },
      },
    });

    const raw = (interaction.output_text || '').trim();
    if (!raw) {
      res.status(502).json({ error: 'ИИ вернул пустой ответ.' });
      return;
    }

    const result = JSON.parse(raw) as {
      matched: boolean;
      matchedTemplateId?: string;
      matchedName?: string;
      points?: number;
      videoVerified: boolean;
      confidence: number;
      reason: string;
    };

    // Enforce server-side exact match against provided templates so AI cannot invent points
    const matchedTemplate = result.matchedTemplateId
      ? templates.find((t) => t.id === result.matchedTemplateId)
      : undefined;

    if (result.matched && matchedTemplate) {
      res.json({
        matched: true,
        matchedTemplateId: matchedTemplate.id,
        matchedName: matchedTemplate.trickName,
        points: matchedTemplate.points,
        videoVerified: Boolean(hasAttachedVideo && result.videoVerified),
        hasAttachedVideo,
        confidence: Math.max(0, Math.min(1, Number(result.confidence) || 0)),
        reason: String(result.reason || '').slice(0, 400),
      });
      return;
    }

    res.json({
      matched: false,
      matchedTemplateId: null,
      matchedName: null,
      points: null,
      videoVerified: false,
      hasAttachedVideo,
      confidence: Math.max(0, Math.min(1, Number(result.confidence) || 0)),
      reason: String(result.reason || 'Новый трюк отправлен на проверку админу.').slice(0, 400),
    });
  } catch (err) {
    console.error('AI evaluate-trick error:', err);
    res.status(500).json({
      error: 'Ошибка ИИ при проверке трюка. Трюк отправлен на ручную проверку админу.',
    });
  }
});

const GenerateKeySchema = z.object({
  requesterName: z.string().max(80).optional().default('player'),
  theme: z.literal('rainbow').optional().default('rainbow'),
  existingKeys: z.array(z.string().max(64)).max(200).optional().default([]),
});

app.post('/api/ai/generate-key', async (req: Request, res: Response) => {
  const parsed = GenerateKeySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Некорректные параметры генерации ключа.' });
    return;
  }

  const { requesterName, existingKeys } = parsed.data;
  const existingSet = new Set(existingKeys.map((k) => k.toUpperCase()));

  let prefix = 'PRISM';
  let note = 'Уникальный одноразовый ключ для радужной темы';

  if (process.env.GEMINI_API_KEY) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Придумай одно короткое английское слово из 4-6 заглавных латинских букв (без цифр и пробелов), связанное с радугой, призмой, сиянием или спектром, для одноразового ключа активации игрока "${requesterName}".`,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              word: { type: 'string' },
              note: { type: 'string' },
            },
            required: ['word', 'note'],
          },
        },
      });
      const parsedAi = JSON.parse((interaction.output_text || '').trim()) as {
        word?: string;
        note?: string;
      };
      const cleanWord = (parsedAi.word || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);
      if (cleanWord.length >= 4) {
        prefix = cleanWord;
      }
      if (parsedAi.note) {
        note = String(parsedAi.note).slice(0, 140);
      }
    } catch (err) {
      console.error('AI key word generation fallback:', err);
    }
  }

  // Guarantee cryptographic uniqueness on every single key
  let key = '';
  for (let i = 0; i < 10; i++) {
    const seg1 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const seg2 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const candidate = `NR-${prefix}-${seg1}-${seg2}`;
    if (!existingSet.has(candidate)) {
      key = candidate;
      break;
    }
  }

  if (!key) {
    res.status(500).json({ error: 'Не удалось сгенерировать уникальный ключ.' });
    return;
  }

  res.json({ key, note });
});

async function start() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NoomiRate server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
