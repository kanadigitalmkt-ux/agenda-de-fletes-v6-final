import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { apiApp } from './api/index';

const app = express();
const PORT = 3000;

// Mount the API sub-app
app.use(apiApp);

// ── VITE / STATIC FILE SERVING ──────────────────────
if (process.env.NODE_ENV !== 'production') {
  createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  }).then((vite) => {
    app.use(vite.middlewares);
    
    // Fallback all other routes to index.html for React Router / SPA
    app.get('*', (req, res) => {
      res.sendFile(path.join(process.cwd(), 'index.html'));
    });

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[Dev] Server running on http://localhost:${PORT}`);
    });
  });
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Prod] Server running on port ${PORT}`);
  });
}
