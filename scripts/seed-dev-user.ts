import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { ensureCoreSchema } from "@/lib/dbSchema";
import { pool } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import crypto from "crypto";

async function main() {
  await ensureCoreSchema();

  const userId = crypto.randomUUID();

  const result = await pool.query(`
    INSERT INTO "AppUser" ("id", "name", "email", "instituteCode", "password", "role")
    VALUES ($1, $2, $3, $4, $5, 'user')
    RETURNING *
  `, [userId, "Dev Teacher", "dev@teacher.edu", "DEV003", await hashPassword("password123")]);

  const user = result.rows[0];

  await pool.query(`
    INSERT INTO public."UserSubscription" ("id", "userId", "board", "class", "subject", "createdBy")
    VALUES ($1, $2, $3, $4, $5, $6)
  `, [crypto.randomUUID(), userId, "CBSE", "IX", "Mathematics", "master-admin"]);

  console.log("✅ Test user created:");
  console.log(`   Email: ${user.email}`);
  console.log(`   Institute Code: ${user.instituteCode}`);
  console.log(`   Role: ${user.role}`);
  console.log(`   Password: password123`);
  console.log("\n✅ Subscription created for CBSE IX Mathematics");
  console.log("\nYou can now login at http://localhost:3000/login");
}

main().catch((err) => {
  console.error("❌ Failed to seed user:", err);
  process.exit(1);
});