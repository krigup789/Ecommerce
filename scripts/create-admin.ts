import { createClient } from "@supabase/supabase-js";
import { PrismaClient, UserRole } from "@prisma/client";
import readline from "node:readline";

const prisma = new PrismaClient();

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (ans) => {
      rl.close();
      resolve(ans.trim());
    })
  );
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  }

  const email = process.env.ADMIN_EMAIL || (await ask("Admin email: "));
  const password = process.env.ADMIN_PASSWORD || (await ask("Admin password (min 10 chars): "));
  const fullName = process.env.ADMIN_NAME || (await ask("Admin full name: ")) || "Store Admin";

  if (!email || password.length < 10) {
    throw new Error("Valid email and password (min 10 characters) are required.");
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  let user = listData.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!user) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createErr || !created.user) throw createErr ?? new Error("Failed to create user");
    user = created.user;
    console.log(`Created Supabase Auth user: ${user.id}`);
  } else {
    console.log(`Found existing Supabase Auth user: ${user.id}`);
  }

  await prisma.userProfile.upsert({
    where: { id: user.id },
    update: { role: UserRole.ADMIN, isActive: true, fullName },
    create: {
      id: user.id,
      email: email.toLowerCase(),
      fullName,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  await prisma.adminAuditLog.create({
    data: {
      actorId: user.id,
      action: "ADMIN_BOOTSTRAP",
      entityType: "UserProfile",
      entityId: user.id,
      metadata: { email: email.toLowerCase() },
    },
  });

  console.log(`Admin account ready for ${email}`);
}

main()
  .catch((err) => {
    console.error("Failed to create admin:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
