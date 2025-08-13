
import fs from "fs";
import express from "express";
import { nanoid } from "nanoid";

const router = express.Router();

function readDB(dbPath) {
  try {
    const raw = fs.readFileSync(dbPath, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    return { players: [] };
  }
}

function writeDB(dbPath, data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// GET all players
router.get("/", (req, res) => {
  const db = readDB(req.dbPath);
  res.json(db.players);
});

// Create player
router.post("/", (req, res) => {
  const { name, team, position } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: "Name is required" });
  }
  const db = readDB(req.dbPath);
  const player = {
    id: nanoid(8),
    name: name.trim(),
    team: (team || "").trim(),
    position: (position || "").trim(),
    stats: { games: 0, points: 0, assists: 0, rebounds: 0, wins: 0, losses: 0 },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  db.players.push(player);
  writeDB(req.dbPath, db);
  res.status(201).json(player);
});

// Update player meta
router.patch("/:id", (req, res) => {
  const { id } = req.params;
  const { name, team, position } = req.body || {};
  const db = readDB(req.dbPath);
  const idx = db.players.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: "Player not found" });
  const p = db.players[idx];
  if (typeof name === "string") p.name = name.trim();
  if (typeof team === "string") p.team = team.trim();
  if (typeof position === "string") p.position = position.trim();
  p.updatedAt = Date.now();
  db.players[idx] = p;
  writeDB(req.dbPath, db);
  res.json(p);
});

// Add or replace stats
router.post("/:id/stats", (req, res) => {
  const { id } = req.params;
  const { games, points, assists, rebounds, wins, losses } = req.body || {};
  const db = readDB(req.dbPath);
  const idx = db.players.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: "Player not found" });
  const p = db.players[idx];
  const parseNum = (v) => (typeof v === "number" ? v : Number(v || 0));
  p.stats = {
    games: parseNum(games),
    points: parseNum(points),
    assists: parseNum(assists),
    rebounds: parseNum(rebounds),
    wins: parseNum(wins),
    losses: parseNum(losses),
  };
  p.updatedAt = Date.now();
  db.players[idx] = p;
  writeDB(req.dbPath, db);
  res.json(p);
});

// Delete player
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  const db = readDB(req.dbPath);
  const exists = db.players.some(p => p.id === id);
  db.players = db.players.filter(p => p.id !== id);
  writeDB(req.dbPath, db);
  if (!exists) return res.status(404).json({ error: "Player not found" });
  res.json({ success: true });
});

export default router;
