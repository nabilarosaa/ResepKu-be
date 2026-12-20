import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { buatDrafResep, normalizeResep } from './services/aiService.js';

const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));

const loginSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(1).max(200)
});

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Sesi tidak ditemukan. Silakan login kembali.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'development-only-change-me');
    next();
  } catch {
    return res.status(401).json({ message: 'Sesi tidak valid atau sudah kedaluwarsa. Silakan login kembali.' });
  }
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'ResepKu API' }));

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Email atau password tidak valid.' });
  const { email, password } = parsed.data;
  if (email !== (process.env.DEMO_EMAIL || 'demo@resepku.local') ||
      password !== (process.env.DEMO_PASSWORD || 'resepku123')) {
    return res.status(401).json({ message: 'Email atau password salah.' });
  }
  const token = jwt.sign({ sub: email }, process.env.JWT_SECRET || 'development-only-change-me', { expiresIn: '8h' });
  return res.json({ token, user: { email } });
});

const aiInputSchema = z.object({
  ingredients: z.string().trim().min(3, 'Masukkan minimal 3 karakter bahan.').max(1200, 'Maksimal 1200 karakter.'),
  preference: z.string().trim().max(300).optional().default('')
});

app.post('/api/ai/generate-recipe', authMiddleware, async (req, res) => {
  const parsed = aiInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Input tidak valid.' });
  }
  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ message: 'Layanan AI belum dikonfigurasi. Periksa GROQ_API_KEY pada backend.' });
  }
  try {
    const raw = await buatDrafResep(parsed.data);
    const recipe = normalizeResep(raw);
    return res.json({ draft: recipe, requiresConfirmation: true });
  } catch (error) {
    console.error('AI generation failed:', error.message);
    return res.status(502).json({ message: 'AI sedang tidak dapat memproses permintaan. Silakan coba lagi atau isi resep secara manual.' });
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`ResepKu API berjalan di http://localhost:${port}`));


