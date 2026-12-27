import "server-only";
import crypto from "node:crypto";
import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class AuthError extends Error {
  constructor(
    message: string,
    public status: 401 | 403 = 401
  ) {
    super(message);
    this.name = "AuthError";
  }
}

const USER_PROFILE_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  avatarUrl: true,
  role: true,
  isActive: true,
} as const;

function extractEmailFromClaims(claims: Record<string, unknown> | null | undefined): string | null {
  if (!claims) return null;
  const candidate =
    claims.email ??
    claims.primary_email ??
    claims.email_address ??
    (claims.user as { email?: unknown } | undefined)?.email;
  if (typeof candidate === "string" && candidate.includes("@")) {
    return candidate.toLowerCase();
  }
  return null;
}

/**
 * Per-request deduplicated current user lookup.
 * Uses Clerk sessionClaims email when available to avoid an extra remote currentUser()
 * HTTP roundtrip on every API call and Server Component render.
 * Never caches user data across requests or users.
 */
export const getCurrentUser = cache(async () => {
  try {
    const { userId, sessionClaims } = await auth();
    if (!userId) return null;

    let email = extractEmailFromClaims(sessionClaims as Record<string, unknown> | null);

    if (email) {
      const existing = await prisma.userProfile.findUnique({
        where: { email },
        select: USER_PROFILE_SELECT,
      });
      if (existing) {
        return existing.isActive ? existing : null;
      }
    }

    // Fallback to Clerk remote currentUser() only if email is missing from session claims
    // or the profile has not yet been provisioned in PostgreSQL.
    const clerkUser = await currentUser();
    if (!clerkUser) return null;

    const primaryEmail =
      clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)
        ?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress;

    if (!primaryEmail) return null;
    email = primaryEmail.toLowerCase();
    const fullName =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
      clerkUser.username ||
      null;

    // Match existing UserProfile by email to preserve existing ADMIN roles and order history
    let profile = await prisma.userProfile.findUnique({
      where: { email },
      select: USER_PROFILE_SELECT,
    });

    if (!profile) {
      profile = await prisma.userProfile.create({
        data: {
          id: crypto.randomUUID(),
          email,
          fullName,
          avatarUrl: clerkUser.imageUrl || null,
          role: UserRole.CUSTOMER,
          isActive: true,
        },
        select: USER_PROFILE_SELECT,
      });
    }

    if (!profile.isActive) return null;
    return profile;
  } catch {
    return null;
  }
});

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireAuth();
  if (user.role !== UserRole.ADMIN) {
    throw new AuthError("Administrator access required", 403);
  }
  return user;
}
