import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

/**
 * Upserts the signed-in Clerk user into the Prisma `User` table. Called from
 * the Dashboard route rather than a Clerk webhook — no extra infra (signing
 * secret, endpoint, svix verification) for a solo v1 build, per PRD §15.
 */
export async function getOrCreateUser() {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email = clerkUser.emailAddresses.find(
    (e) => e.id === clerkUser.primaryEmailAddressId
  )?.emailAddress;
  if (!email) return null;

  return prisma.user.upsert({
    where: { clerkId: clerkUser.id },
    update: { email },
    create: {
      clerkId: clerkUser.id,
      email,
      name: [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || null,
    },
  });
}
