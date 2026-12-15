import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const configuredPath = process.env.AFFILIATE_DB_PATH;
const databasePath = configuredPath === ":memory:"
  ? configuredPath
  : configuredPath
    ? path.resolve(root, configuredPath)
    : path.resolve(root, "..", "per4mance-data", "affiliates.sqlite");

if (databasePath !== ":memory:") {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

const db = new Database(databasePath);
db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS influencers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL COLLATE NOCASE UNIQUE,
    promotion_code_id TEXT NOT NULL UNIQUE,
    coupon_id TEXT NOT NULL UNIQUE,
    discount_percent INTEGER NOT NULL CHECK (discount_percent BETWEEN 1 AND 50),
    commission_percent INTEGER NOT NULL CHECK (commission_percent BETWEEN 1 AND 50),
    max_redemptions INTEGER,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    redemption_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS commissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stripe_session_id TEXT NOT NULL UNIQUE,
    influencer_id TEXT NOT NULL REFERENCES influencers(id),
    currency TEXT NOT NULL,
    subtotal_amount INTEGER NOT NULL,
    discount_amount INTEGER NOT NULL,
    commission_base INTEGER NOT NULL,
    commission_amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'reversed')),
    created_at TEXT NOT NULL,
    paid_at TEXT
  );
`);

const insertInfluencerStatement = db.prepare(`
  INSERT INTO influencers
    (id, name, code, promotion_code_id, coupon_id, discount_percent, commission_percent, max_redemptions, created_at)
  VALUES
    (@id, @name, @code, @promotion_code_id, @coupon_id, @discount_percent, @commission_percent, @max_redemptions, @created_at)
`);

export function getInfluencerByCode(code) {
  return db.prepare("SELECT * FROM influencers WHERE code = ? COLLATE NOCASE").get(code);
}

export function getInfluencerByPromotionCode(promotionCodeId) {
  return db.prepare("SELECT * FROM influencers WHERE promotion_code_id = ? AND active = 1").get(promotionCodeId);
}

export function getInfluencerById(id) {
  return db.prepare("SELECT * FROM influencers WHERE id = ?").get(id);
}

export function listInfluencers() {
  return db.prepare(`
    SELECT i.*,
      COALESCE(SUM(CASE WHEN c.status = 'pending' THEN c.commission_amount ELSE 0 END), 0) AS pending_commission,
      COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.commission_amount ELSE 0 END), 0) AS paid_commission,
      COUNT(c.id) AS attributed_orders
    FROM influencers i
    LEFT JOIN commissions c ON c.influencer_id = i.id
    GROUP BY i.id
    ORDER BY i.created_at DESC
  `).all();
}

export function createInfluencer(influencer) {
  insertInfluencerStatement.run(influencer);
  return getInfluencerById(influencer.id);
}

export function setInfluencerInactive(id) {
  return db.prepare("UPDATE influencers SET active = 0 WHERE id = ? AND active = 1").run(id).changes > 0;
}

const saveCommissionTransaction = db.transaction((commission) => {
  const result = db.prepare(`
    INSERT OR IGNORE INTO commissions
      (stripe_session_id, influencer_id, currency, subtotal_amount, discount_amount, commission_base, commission_amount, created_at)
    VALUES
      (@stripe_session_id, @influencer_id, @currency, @subtotal_amount, @discount_amount, @commission_base, @commission_amount, @created_at)
  `).run(commission);

  if (result.changes) {
    db.prepare("UPDATE influencers SET redemption_count = redemption_count + 1 WHERE id = ?")
      .run(commission.influencer_id);
  }
  return result.changes > 0;
});

export function saveCommission(commission) {
  return saveCommissionTransaction(commission);
}

export function listCommissions(limit = 250) {
  return db.prepare(`
    SELECT c.*, i.name AS influencer_name, i.code AS influencer_code
    FROM commissions c
    JOIN influencers i ON i.id = c.influencer_id
    ORDER BY c.created_at DESC
    LIMIT ?
  `).all(limit);
}

export function markCommissionPaid(id) {
  return db.prepare(`
    UPDATE commissions
    SET status = 'paid', paid_at = ?
    WHERE id = ? AND status = 'pending'
  `).run(new Date().toISOString(), id).changes > 0;
}

export function getAdminDashboardData() {
  return {
    influencers: listInfluencers(),
    commissions: listCommissions(),
  };
}
