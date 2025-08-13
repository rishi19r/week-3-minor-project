
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import playersRouter from "./routes/players.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure data directory & db file exist
const dataDir = path.join(__dirname, "data");
const dbPath = path.join(dataDir, "db.json");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(dbPath)) fs.writeFileSync(dbPath, JSON.stringify({ players: [] }, null, 2));

// attach db path for routers
app.use((req, res, next) => {
  req.dbPath = dbPath;
  next();
});

// Routes
app.use("/api/players", playersRouter);

// Health
app.get("/api/health", (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});
