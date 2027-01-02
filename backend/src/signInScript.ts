/** The browser code that puts "Sign in with Google" on the page at /docs. */
export function signInScript(googleClientId: string): string {
  return `
const clientId = ${JSON.stringify(googleClientId)};
const bar = document.createElement("p");
const button = document.createElement("button");
const result = document.createElement("span");
bar.append(result);
document.body.prepend(bar);

// Only textContent: a name comes from outside.
function show(text) {
  result.textContent = " " + text;
}

function showFailure() {
  show("Sign-in failed.");
}

async function signIn({ code, error }) {
  if (error) return showFailure();

  const answer = await fetch("/api/auth/sign-in", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code }),
  });
  const body = await answer.json();
  show(answer.ok ? "Signed in as " + body.name + " (" + body.email + ")" : "Sign-in failed: " + body.message);
}

function addButton() {
  button.textContent = "Sign in with Google";
  button.disabled = true;
  bar.prepend(button);

  const library = document.createElement("script");
  library.src = "https://accounts.google.com/gsi/client";
  library.onload = () => {
    const client = google.accounts.oauth2.initCodeClient({
      client_id: clientId,
      scope: "openid email profile",
      ux_mode: "popup",
      callback: (response) => signIn(response).catch(showFailure),
      error_callback: showFailure,
    });
    button.onclick = () => client.requestCode();
    button.disabled = false;
  };
  library.onerror = () => show("Google's sign-in could not be loaded.");
  document.head.append(library);
}

if (clientId) {
  addButton();
} else {
  show("To sign in with Google, fill in GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env and start the server again.");
}
`;
}
