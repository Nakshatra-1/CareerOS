import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getGroqConfigStatus } from './services/groqConfig.js';
import aiRoutes, { handleAgentRequest } from './routes/aiRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(express.json({ limit: '1mb' }));

/**
 * Health check endpoint for local dev and Cloud Run readiness probes.
 */
app.get('/api/health', (_req, res) => {
  const groqStatus = getGroqConfigStatus();
  res.json({
    ok: true,
    service: 'careeros-backend',
    environment: process.env.NODE_ENV || 'development',
    aiProvider: groqStatus.provider,
    aiModel: groqStatus.model,
    aiConfigured: groqStatus.configured,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Groq AI endpoints + /api/agent alias for the AI Career Agent.
 */
app.post('/api/agent', handleAgentRequest);
app.use('/api/ai', aiRoutes);

// Serve built Vite frontend whenever dist/ exists (single-port production & local preview)
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  const { configured, model } = getGroqConfigStatus();
  console.log(`CareerOS backend running on http://localhost:${PORT}`);
  console.log(
    `Groq AI status: ${
      configured
        ? `Configured (model: ${model})`
        : 'Not configured yet (add GROQ_API_KEY to .env to enable AI responses)'
    }`
  );
});
