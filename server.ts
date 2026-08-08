import express from "express";
import path from "path";
import fs from "fs";
import compression from "compression";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Enable Gzip/Deflate compression for lightning-fast transfer speeds
  app.use(compression());

  // Caching headers for ultra-fast static assets
  app.use((req, res, next) => {
    if (req.url.match(/\.(js|css|wasm|ico|png|svg|woff2)$/)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      res.setHeader('Cache-Control', 'no-cache');
    }
    next();
  });

  // API health check
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      app: "RadOnc Pro", 
      timestamp: new Date().toISOString(), 
      architecture: "Node.js Express + Compression + Vite Caching Engine" 
    });
  });

  // Vite middleware for development, static file serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath, { maxAge: '1y', etag: true }));
      app.get('*all', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      app.get('*all', (req, res) => {
        res.status(503).send("Application is building. Please refresh in a moment.");
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[RadOnc Pro] Ultra-fast server running on port ${PORT}`);
  });
}

startServer();
