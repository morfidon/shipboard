import { Resend } from "resend";
import { env, required } from "@/lib/env";

let client: Resend | undefined;

// Every email Shipboard sends goes through here: the link that confirms an
// address, an invitation to a team, and the thank-you for Pro.
// With RESEND_API_KEY set, Resend delivers it. Without one, the email goes
// to the terminal, as before: on our computer and in our tests, the terminal
// is still the inbox. In production, the server doesn't start without the
// key (lib/env.ts).
export async function sendEmail(email: {
  to: string;
  subject: string;
  text: string;
}) {
  if (!env.RESEND_API_KEY) {
    // One line, with the address and the link: our tests read it there.
    console.log(`Email to ${email.to}: ${email.subject}. ${email.text}`);
    return;
  }
  client ??= new Resend(env.RESEND_API_KEY);
  const { error } = await client.emails.send({
    from: required("EMAIL_FROM"),
    ...email,
  });
  if (error) {
    // Resend says why, for example that its test address only reaches you.
    throw new Error(`Resend didn't send the email: ${error.message}`);
  }
}
