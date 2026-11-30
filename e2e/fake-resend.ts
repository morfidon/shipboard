// A fake Resend for the test servers, loaded after the fake Stripe (see
// playwright.config.ts). Production needs RESEND_API_KEY, so the test
// servers get a made-up one, and every email they send to api.resend.com is
// answered here: it's printed to the terminal, our tests' inbox, in the same
// line our app prints when it has no key. Nothing leaves the machine.
import { http, HttpResponse } from "msw";
import { stripeServer } from "../tests/stripe-mock.ts";

// Only next to the made-up key. With a real key the server stops right here,
// so the fake can never swallow a real email.
if (process.env.RESEND_API_KEY !== "re_made_up_for_tests") {
  throw new Error("The fake Resend only runs with the made-up key.");
}

stripeServer.use(
  http.post("https://api.resend.com/emails", async ({ request }) => {
    const email = (await request.json()) as {
      to: string;
      subject: string;
      text: string;
    };
    console.log(`Email to ${email.to}: ${email.subject}. ${email.text}`);
    return HttpResponse.json({ id: crypto.randomUUID() });
  }),
);
