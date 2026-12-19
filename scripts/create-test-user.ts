import "dotenv/config";
import { pool } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import crypto from "crypto";

async function main() {
  const userId = crypto.randomUUID();

  await pool.query(`
    INSERT INTO "AppUser" ("id", "name", "email", "instituteCode", "password", "role")
    VALUES ($1, $2, $3, $4, $5, 'user')
  `, [userId, "Test Teacher", "teacher@institute.edu", "INST001", await hashPassword("password123")]);

  await pool.query(`
    INSERT INTO public."UserSubscription" ("id", "userId", "board", "class", "subject", "createdBy")
    VALUES ($1, $2, $3, $4, $5, $6)
  `, [crypto.randomUUID(), userId, "CBSE", "IX", "Mathematics", "master-admin"]);
}

main();