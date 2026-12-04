import { loadEnvFile } from "node:process";
import { db } from "../src/lib/server/db";

async function main() {
  try {
    loadEnvFile(".env.local");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const [email, mode = "grant"] = process.argv.slice(2);
  if (!email || !["grant", "revoke"].includes(mode))
    throw new Error("Usage: pnpm admin <existing-email> [grant|revoke]");
  const client = await db();
  try {
    const { rowsAffected } = await client.execute({
      sql: "UPDATE users SET role=? WHERE email=?",
      args: [
        mode === "grant" ? "admin" : "customer",
        email.trim().toLowerCase(),
      ],
    });
    if (!rowsAffected)
      throw new Error("Register that account before changing its role.");
    console.log(
      mode === "grant"
        ? "Dashboard access granted."
        : "Dashboard access revoked.",
    );
  } finally {
    client.close();
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
