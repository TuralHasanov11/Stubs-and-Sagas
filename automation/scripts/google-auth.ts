/**
 * One-time Google sign-in on your PC. Opens the consent page, receives the code on a loopback
 * address, checks `state`, uses PKCE, and writes GOOGLE_REFRESH_TOKEN to automation/.env.
 * The token is never printed. Run: npm run auth
 *
 * Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (a "Desktop app" OAuth client) in automation/.env.
 * Keep the consent screen "In production": in "Testing" mode Google expires refresh tokens after 7 days.
 */
import http from "node:http";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import type { AddressInfo } from "node:net";
import { CodeChallengeMethod, OAuth2Client } from "google-auth-library";
import { loadEnvFile, writeEnvValues } from "../src/config.js";
import { SCOPES } from "../src/google/auth.js";

function openBrowser(url: string): void {
  const [cmd, args] =
    process.platform === "win32" ? ["cmd", ["/c", "start", '""', `"${url}"`]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(cmd as string, args as string[], { stdio: "ignore", detached: true, shell: process.platform === "win32" }).unref();
}

async function main(): Promise<void> {
  loadEnvFile();
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Put GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in automation/.env first.");

  const state = crypto.randomBytes(24).toString("hex");
  const server = http.createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const redirectUri = `http://127.0.0.1:${(server.address() as AddressInfo).port}/callback`;
  const client = new OAuth2Client({ clientId, clientSecret, redirectUri });
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();

  const url = client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: CodeChallengeMethod.S256,
  });

  const code = await new Promise<string>((resolve, reject) => {
    server.on("request", (req, res) => {
      const params = new URL(req.url ?? "/", redirectUri).searchParams;
      if (!req.url?.startsWith("/callback")) return void res.writeHead(404).end();
      const fail = (msg: string): void => {
        res.writeHead(400, { "content-type": "text/plain" }).end(msg);
        reject(new Error(msg));
      };
      if (params.get("state") !== state) return fail("State did not match. Start again with npm run auth.");
      if (params.get("error")) return fail(`Google returned: ${params.get("error")}`);
      const c = params.get("code");
      if (!c) return fail("No code in the reply from Google.");
      res.writeHead(200, { "content-type": "text/plain" }).end("Signed in. You can close this tab.");
      resolve(c);
    });
    console.log("Opening Google sign-in in your browser. If it does not open, visit:\n" + url);
    openBrowser(url);
  }).finally(() => server.close());

  const { tokens } = await client.getToken({ code, codeVerifier });
  if (!tokens.refresh_token) throw new Error("Google sent no refresh token. Remove the app's access at myaccount.google.com/permissions and try again.");
  writeEnvValues({ GOOGLE_REFRESH_TOKEN: tokens.refresh_token });
  console.log("Saved GOOGLE_REFRESH_TOKEN to automation/.env. Copy it from there into the cloud environment's variables.");
}

main().catch((err: unknown) => {
  console.error(`ERROR ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
