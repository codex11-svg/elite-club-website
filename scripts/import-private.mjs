// Local, operator-supplied exports only. Import into a fresh database in a single transaction.
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { Client } from "pg";

const root = process.argv[2];
if (!root || !process.env.DATABASE_URL) {
  throw new Error("Set DATABASE_URL and supply a directory containing meta/ and optional backups/.");
}
const db = new Client({ connectionString: process.env.DATABASE_URL });
const paths = ["site-content", "workspace-state", "attendance-log", "events", "assignments", "passes-log"]
  .map(name => "meta/" + name + ".json");
const optional = async promise => promise.catch(error => {
  if (error.code !== "ENOENT") throw error;
});
const backups = await optional(readdir(resolve(root, "backups"))) ?? [];
paths.push(...backups.filter(name => /^site-content-\d{4}-\d{2}-\d{2}\.json$/.test(name))
  .map(name => "backups/" + name));
await db.connect();
try {
  await db.query("BEGIN");
  const existing = await db.query("SELECT 1 FROM elite_private.documents UNION ALL SELECT 1 FROM elite_private.members LIMIT 1");
  if (existing.rowCount) throw new Error("Destination must be empty. No records changed.");
  let documents = 0;
  let passes = 0;
  for (const key of paths) {
    const text = await optional(readFile(resolve(root, key), "utf8"));
    if (text === undefined) continue;
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data) !== /(?:passes|attendance)-log\.json$/.test(key)) {
      throw new Error("Invalid export structure in " + key);
    }
    if (key === "meta/passes-log.json") {
      for (const profile of data) {
        if (!/^(?:\d\dEC\d\d|FAC-\d+)$/.test(profile.passId) || typeof profile.name !== "string") {
          throw new Error("Invalid pass in export. Review the source before importing.");
        }
        await db.query("INSERT INTO elite_private.members(pass_id, profile) VALUES ($1,$2)",
          [profile.passId, JSON.stringify(profile)]);
        passes++;
      }
    } else {
      // Never reactivate credentials from a previously public file.
      if (data.adminUsers) {
        data.adminUsers = data.adminUsers.map(user => ({ ...user, active: false, passwordHash: "", salt: "" }));
      }
      await db.query("INSERT INTO elite_private.documents(key, data) VALUES ($1,$2)", [key, JSON.stringify(data)]);
      documents++;
    }
  }
  if (!documents && !passes) throw new Error("No matching exports found.");
  await db.query("COMMIT");
  console.log("Imported %d documents and %d pending passes. Staff passwords must be reset.", documents, passes);
} catch (error) {
  await db.query("ROLLBACK");
  console.error(error.code ? "Import failed. Database error " + error.code : error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
