// One-off: create (or reset) an admin account directly in the DB.
// usage: DATA_DIR=... node deploy/create-admin.mjs <username> <password>
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import path from "node:path";
const [username, password] = process.argv.slice(2);
if (!username || !password || password.length < 12) throw new Error("usage: create-admin.mjs <username> <password(12+)>");
const db = new DatabaseSync(path.join(process.env.DATA_DIR ?? "data", "clipzay.db"));
const salt = randomBytes(16).toString("hex");
const hash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
if (existing) db.prepare("UPDATE users SET password_hash = ?, role = 'admin' WHERE id = ?").run(hash, existing.id);
else db.prepare("INSERT INTO users (username, display_name, password_hash, role) VALUES (?, ?, ?, 'admin')").run(username, "ShalClip Admin", hash);
console.log(existing ? "admin password reset" : "admin created");
