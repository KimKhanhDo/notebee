import { z } from "zod";

const TOKEN_ADDRESS = "https://oauth2.googleapis.com/token";
const TIME_LIMIT = 10_000; // milliseconds

const tokens = z.object({ id_token: z.string() });
const claims = z.object({ sub: z.string(), name: z.string(), given_name: z.string().optional(), email: z.string() });
const refusedCode = z.object({ error: z.literal("invalid_grant") });

export type GoogleClient = { clientId: string; clientSecret: string };
export type GoogleAccount = { googleId: string; name: string; firstName: string; email: string };

// The signature is not checked: the token comes straight from Google over HTTPS (OpenID Connect Core, 3.1.3.7).
function accountIn(idToken: string): GoogleAccount {
  const payload = Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString();
  const { sub, name, given_name, email } = claims.parse(JSON.parse(payload));
  return { googleId: sub, name, firstName: given_name ?? name, email };
}

/** Null when Google refuses the code. */
export async function readGoogleAccount(google: GoogleClient, code: string): Promise<GoogleAccount | null> {
  const response = await fetch(TOKEN_ADDRESS, {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: google.clientId,
      client_secret: google.clientSecret,
      grant_type: "authorization_code",
      // What Google expects for a code from its popup.
      redirect_uri: "postmessage",
    }),
    signal: AbortSignal.timeout(TIME_LIMIT),
  });

  try {
    const answer: unknown = await response.json();
    if (response.ok) return accountIn(tokens.parse(answer).id_token);
    if (refusedCode.safeParse(answer).success) return null;
  } catch {
    // The first error is not passed on: it can quote Google's answer, token included.
    throw new Error(`Google's answer with the status ${response.status} could not be read.`);
  }
  throw new Error(`Google answered with the status ${response.status}.`);
}
