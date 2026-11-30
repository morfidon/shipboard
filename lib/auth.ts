import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { ac, roles } from "@/lib/permissions";
import { siteUrl } from "@/lib/site";

// Everything about signing in: where Better Auth keeps users and sessions,
// and how people prove who they are. Better Auth reads BETTER_AUTH_SECRET
// by itself; lib/env.ts checks it with the others.
export const auth = betterAuth({
  // The app's address, from lib/env.ts: on a preview, the preview's own.
  baseURL: siteUrl,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // Better Auth's own web addresses for these three are closed. Our actions
  // call Better Auth directly, with our limits, so they are the only doors.
  disabledPaths: [
    "/sign-in/email",
    "/sign-up/email",
    "/organization/invite-member",
  ],
  emailAndPassword: {
    enabled: true,
    // No session until the person proves the email address is theirs.
    requireEmailVerification: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    // Signing in before verifying sends a fresh link.
    sendOnSignIn: true,
    // The link in the email also signs them in.
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      // For now, the terminal is our inbox.
      console.log(`Verify ${user.email}: ${url}`);
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Every session starts in one of the person's teams.
        before: async (session) => {
          const activeOrganizationId = await teamToStartIn(session.userId);
          return { data: { ...session, activeOrganizationId } };
        },
      },
    },
  },
  plugins: [
    organization({
      // Our roles, viewer included (lib/permissions.ts).
      ac,
      roles,
      sendInvitationEmail: async ({ id, email, organization, inviter }) => {
        // For now, the terminal is our inbox here too.
        console.log(
          `Invite ${email} to ${organization.name} (from ${inviter.user.name}): ` +
            `${siteUrl}/invitations/${id}`,
        );
      },
    }),
    // In a Server Action, the cookies Better Auth sets go to the browser.
    // Keep it the last plugin.
    nextCookies(),
  ],
});

// The team the person joined last. Someone who has none yet gets a new
// one, with them as its owner.
async function teamToStartIn(userId: string): Promise<string> {
  // One transaction: the team and its owner are made together, or not at
  // all. Locking the person's row first makes a second sign-in at the same
  // moment wait, and then find this team instead of making another one.
  return db.transaction(async (tx) => {
    const [person] = await tx
      .select({ name: schema.user.name })
      .from(schema.user)
      .where(eq(schema.user.id, userId))
      .for("update");

    const [latest] = await tx
      .select({ organizationId: schema.member.organizationId })
      .from(schema.member)
      .where(eq(schema.member.userId, userId))
      .orderBy(desc(schema.member.createdAt))
      .limit(1);
    if (latest) {
      return latest.organizationId;
    }

    const organizationId = crypto.randomUUID();
    await tx.insert(schema.organization).values({
      id: organizationId,
      name: `${person.name}'s team`,
      slug: organizationId,
    });
    await tx.insert(schema.member).values({
      id: crypto.randomUUID(),
      organizationId,
      userId,
      role: "owner",
    });
    return organizationId;
  });
}
