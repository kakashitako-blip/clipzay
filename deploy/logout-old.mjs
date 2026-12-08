// One-off: sign out every account that is not a Google account (old username/password accounts).
// They can sign in again from the "username" link on /login. Prints counts only.
// usage: DATA_DIR=/srv/clipzay/data node deploy/logout-old.mjs
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
const db = new DatabaseSync(path.join(process.env.DATA_DIR ?? "data", "clipzay.db"));
const cols = db.prepare("PRAGMA table_info(users)").all().map((c) => c.name);
if (!cols.includes("google_sub")) throw new Error("google_sub column missing — deploy first");
const r = db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE google_sub IS NULL)").run();
const left = db.prepare("SELECT COUNT(*) AS n FROM sessions").get().n;
console.log(`signed out ${r.changes} session(s) of old accounts; ${left} Google session(s) still active`);
