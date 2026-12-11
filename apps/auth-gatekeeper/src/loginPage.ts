/**
 * The portal login page: a single self-contained HTML document (no build
 * step, no external assets). It offers passkey sign-in (explicit button +
 * conditional autofill), recovery-token sign-in, and — once signed in —
 * passkey enrollment/revocation. With an `app` query param, successful
 * sign-in redirects to the app's callback with a one-time code.
 */
export function loginPageHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ilovecode33 Auth</title>
<style>
  :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px; box-sizing: border-box; }
  main { width: 100%; max-width: 380px; display: flex; flex-direction: column; gap: 16px; }
  h1 { font-size: 20px; margin: 0; }
  p { margin: 0; opacity: .75; font-size: 14px; line-height: 1.5; }
  button { min-height: 48px; border-radius: 10px; border: 1px solid transparent; font-size: 16px; font-weight: 600; cursor: pointer; padding: 0 18px; }
  .primary { background: #4f7cff; color: #fff; }
  .primary:disabled { opacity: .5; cursor: default; }
  .ghost { background: transparent; border-color: currentColor; }
  input { min-height: 48px; border-radius: 10px; border: 1px solid #888; background: transparent; color: inherit; font-size: 16px; padding: 0 12px; box-sizing: border-box; width: 100%; }
  form { display: flex; flex-direction: column; gap: 10px; }
  .error { color: #e5534b; }
  .row { display: flex; gap: 8px; align-items: center; justify-content: space-between; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  li { display: flex; gap: 8px; align-items: center; justify-content: space-between; border: 1px solid #8884; border-radius: 10px; padding: 10px 12px; }
  .hidden { display: none !important; }
  small { opacity: .7; }
</style>
</head>
<body>
<main>
  <div>
    <h1>ilovecode33 Auth</h1>
    <p id="subtitle">Sign in to continue.</p>
  </div>

  <section id="login-section">
    <form id="passkey-form">
      <button type="submit" class="primary" id="passkey-btn">Sign in with passkey</button>
    </form>
    <p id="passkey-note" class="hidden">Passkeys are not supported in this browser.</p>
    <form id="token-form">
      <input id="token-input" type="password" autocomplete="current-password" placeholder="Recovery token" aria-label="Recovery token">
      <button type="submit" class="ghost">Use recovery token</button>
    </form>
  </section>

  <section id="manage-section" class="hidden">
    <p>Signed in. Enroll or revoke passkeys for this portal:</p>
    <form id="register-form">
      <input id="label-input" type="text" placeholder="Passkey label (e.g. MacBook)" aria-label="Passkey label">
      <button type="submit" class="primary">Add a passkey</button>
    </form>
    <ul id="credential-list"></ul>
    <button id="continue-btn" class="ghost hidden" type="button">Continue to app</button>
  </section>

  <p id="error" class="error" role="alert"></p>
</main>
<script>
(function () {
  var params = new URLSearchParams(location.search);
  var app = params.get('app');
  var returnTo = params.get('return_to') || '/admin';
  var errorEl = document.getElementById('error');
  var supported = !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.get);
  if (!supported) {
    document.getElementById('passkey-form').classList.add('hidden');
    document.getElementById('passkey-note').classList.remove('hidden');
  }
  if (app) document.getElementById('subtitle').textContent = 'Sign in to continue to ' + app + '.';

  function showError(message) { errorEl.textContent = message || ''; }
  function decodeB64u(s) {
    var b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function encodeB64u(buf) {
    var bytes = new Uint8Array(buf);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  }
  function credentialJson(cred) {
    var out = { id: cred.id, rawId: encodeB64u(cred.rawId), type: cred.type, response: {} };
    var r = cred.response;
    out.response.clientDataJSON = encodeB64u(r.clientDataJSON);
    out.response.authenticatorData = encodeB64u(r.authenticatorData);
    if (r.signature) out.response.signature = encodeB64u(r.signature);
    if (r.attestationObject) out.response.attestationObject = encodeB64u(r.attestationObject);
    if (cred.getTransports) out.transports = cred.getTransports();
    return out;
  }
  async function postJson(path, body) {
    var res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  }
  function afterLogin(data) {
    if (data.redirect) { location.href = data.redirect; return; }
    showManage();
  }
  async function passkeyLogin(mediation) {
    showError('');
    var options = await (await fetch('/api/passkey/login/options')).json();
    var cred = await navigator.credentials.get({
      publicKey: Object.assign({}, options, { challenge: decodeB64u(options.challenge) }),
      mediation: mediation || 'optional',
    });
    if (!cred) return;
    var data = await postJson('/api/passkey/login/verify', {
      app: app, returnTo: returnTo, challenge: options.challenge, response: credentialJson(cred),
    });
    afterLogin(data);
  }
  document.getElementById('passkey-form').addEventListener('submit', function (e) {
    e.preventDefault();
    passkeyLogin('optional').catch(function (err) {
      if (err.name !== 'AbortError') showError(err.message || 'Passkey sign-in failed');
    });
  });
  document.getElementById('token-form').addEventListener('submit', function (e) {
    e.preventDefault();
    showError('');
    var token = document.getElementById('token-input').value;
    postJson('/api/auth/token', { token: token, app: app, returnTo: returnTo })
      .then(afterLogin)
      .catch(function (err) { showError(err.message); });
  });

  function showManage() {
    document.getElementById('login-section').classList.add('hidden');
    document.getElementById('manage-section').classList.remove('hidden');
    if (app) document.getElementById('continue-btn').classList.remove('hidden');
    loadCredentials();
  }
  async function loadCredentials() {
    var res = await fetch('/api/passkeys');
    if (!res.ok) return;
    var data = await res.json();
    var list = document.getElementById('credential-list');
    list.innerHTML = '';
    (data.credentials || []).forEach(function (c) {
      var li = document.createElement('li');
      var label = document.createElement('span');
      label.textContent = c.label + ' ';
      var date = document.createElement('small');
      date.textContent = c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '';
      label.appendChild(date);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Revoke';
      btn.addEventListener('click', function () {
        fetch('/api/passkeys/' + encodeURIComponent(c.id), { method: 'DELETE' }).then(loadCredentials);
      });
      li.appendChild(label);
      li.appendChild(btn);
      list.appendChild(li);
    });
  }
  document.getElementById('register-form').addEventListener('submit', function (e) {
    e.preventDefault();
    showError('');
    (async function () {
      var label = document.getElementById('label-input').value;
      var options = await (await fetch('/api/passkey/register/options')).json();
      var pub = Object.assign({}, options, {
        challenge: decodeB64u(options.challenge),
        user: Object.assign({}, options.user, { id: decodeB64u(options.user.id) }),
      });
      var cred = await navigator.credentials.create({ publicKey: pub });
      await postJson('/api/passkey/register/verify', { challenge: options.challenge, label: label, response: credentialJson(cred) });
      document.getElementById('label-input').value = '';
      loadCredentials();
    })().catch(function (err) { showError(err.message); });
  });
  document.getElementById('continue-btn').addEventListener('click', function () {
    postJson('/api/auth/continue', { app: app, returnTo: returnTo }).then(afterLogin).catch(function (err) { showError(err.message); });
  });

  fetch('/api/me').then(function (res) { if (res.ok) showManage(); }).catch(function () {});
  if (supported && app) {
    // Autofill-style conditional UI for returning users with a synced passkey.
    passkeyLogin('conditional').catch(function () {});
  }
})();
</script>
</body>
</html>
`;
}
