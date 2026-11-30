import "server-only";
import { and, eq, sql } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/db";
import { member, organization, stripeEvent, user } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { PRO_PRODUCT_ID } from "@/lib/plans";
import { stripe } from "@/lib/stripe";

// A team is on Pro while a subscription to our Pro price is paid up, or in
// a trial.
const proStatuses = new Set<Stripe.Subscription.Status>(["active", "trialing"]);

// The Stripe customer a subscription event is about, or null for an event
// we don't use.
export function customerOf(event: Stripe.Event) {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const { customer } = event.data.object;
      return typeof customer === "string" ? customer : customer.id;
    }
    default:
      return null;
  }
}

// The team's plan as Stripe sees it now. Stripe doesn't promise the order of
// events, so we don't trust the copy inside one event: we ask for all of the
// customer's subscriptions, on every page. Pro means a subscription to our Pro
// product, whatever its price: the lookup key only picks the price for new
// purchases.
export async function planNow(customerId: string) {
  let pro: Stripe.Subscription | undefined;
  let newest: Stripe.Subscription | undefined;
  for await (const subscription of stripe().subscriptions.list({
    customer: customerId,
    status: "all",
  })) {
    newest ??= subscription;
    if (
      proStatuses.has(subscription.status) &&
      subscription.items.data.some(
        (item) => productOf(item.price) === PRO_PRODUCT_ID,
      )
    ) {
      pro = subscription;
      break;
    }
  }
  return {
    plan: pro ? ("pro" as const) : ("free" as const),
    planStatus: (pro ?? newest)?.status ?? null,
  };
}

function productOf(price: Stripe.Price) {
  return typeof price.product === "string" ? price.product : price.product.id;
}

// Handles each event once, one team at a time: lock the team, check the
// event's id, ask Stripe, write. Stripe can send the same event again: after
// a timeout, an error, or a resend. A copy finds its id, and stops there.
export async function handleStripeEvent(event: Stripe.Event) {
  const customerId = customerOf(event);
  if (!customerId) {
    return;
  }

  const result = await db.transaction(async (tx) => {
    // Waiting for another event of this team: 5 seconds at most. After that,
    // the route fails, and Stripe tries again later.
    await tx.execute(sql`set local lock_timeout = '5s'`);
    // First the lock: another event for the same team waits here.
    const [team] = await tx
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.stripeCustomerId, customerId))
      .for("update");
    if (!team) {
      return "not ours" as const;
    }
    // Then the event's id, in the same transaction as the change: a copy
    // stops here, before we ask Stripe anything.
    const [first] = await tx
      .insert(stripeEvent)
      .values({ id: event.id, type: event.type })
      .onConflictDoNothing()
      .returning({ id: stripeEvent.id });
    if (!first) {
      return "copy" as const;
    }
    // Then ask Stripe, and write.
    const now = await planNow(customerId);
    await tx.update(organization).set(now).where(eq(organization.id, team.id));
    return { teamId: team.id, plan: now.plan };
  });

  if (result === "not ours") {
    console.log(`Skipped ${event.type}: not one of our teams.`);
    return;
  }
  if (result === "copy") {
    console.log(`Already handled ${event.id}, skipped it.`);
    return;
  }
  // The email goes out only after the change is saved, and only when the
  // team really is on Pro now.
  if (event.type === "customer.subscription.created" && result.plan === "pro") {
    // A failed email doesn't fail the event: the plan is saved, and Stripe's
    // retry would only find "Already handled".
    await sendWelcomeEmail(result.teamId).catch((error) =>
      console.error(error),
    );
  }
}

// The thank-you for Pro, to every owner of the team.
async function sendWelcomeEmail(organizationId: string) {
  const owners = await db
    .select({ email: user.email, team: organization.name })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(
      and(eq(member.organizationId, organizationId), eq(member.role, "owner")),
    );
  for (const owner of owners) {
    await sendEmail({
      to: owner.email,
      subject: `${owner.team} is on Pro now`,
      text: "Thank you! Every issue in your team can have file attachments now.",
    });
  }
}
