// One-off: change an account's role directly in the DB (e.g. demote an admin).
// usage: DATA_DIR=... node deploy/set-role.mjs <username> <clipper|brand|admin>
// Also remove the name from ADMIN_USERS when demoting — that alone already revokes admin powers.
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
const [username, role] = process.argv.slice(2);
if (!username || !["clipper", "brand", "admin"].includes(role)) throw new Error("usage: set-role.mjs <username> <clipper|brand|admin>");
const db = new DatabaseSync(path.join(process.env.DATA_DIR ?? "data", "clipzay.db"));
const u = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
if (!u) throw new Error("no such user");
db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, u.id);
if (role !== "admin") db.prepare("DELETE FROM sessions WHERE user_id = ?").run(u.id); // sign them out everywhere
console.log(`${username} is now ${role}`);
