(() => {
  const ACCOUNT_KEY = "merofinance_account_v1";
  const SESSION_KEY = "merofinance_session_v1";

  function getAccount() {
    try {
      return JSON.parse(localStorage.getItem(ACCOUNT_KEY));
    } catch {
      return null;
    }
  }

  async function sha256(value) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map(byte => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  function isLoggedIn() {
    try {
      const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
      return Boolean(session && session.username);
    } catch {
      return false;
    }
  }

  function validPassword(password) {
    return password.length >= 10 &&
      /[A-Za-z]/.test(password) &&
      /\d/.test(password) &&
      /[@#$!%^&*]/.test(password);
  }

  function addStyles() {
    const style = document.createElement("style");
    style.textContent = `
      .auth-overlay {
        position: fixed; inset: 0; z-index: 99999;
        display: flex; align-items: center; justify-content: center;
        padding: 20px; background: rgba(15,23,42,.72);
        backdrop-filter: blur(8px);
      }
      .auth-card {
        width: min(380px, 100%); background: #fff; border-radius: 16px;
        padding: 22px; box-shadow: 0 20px 50px rgba(15,23,42,.28);
        font-family: system-ui, -apple-system, Arial, sans-serif;
      }
      .auth-card h2 { margin: 0 0 6px; color: #0f172a; }
      .auth-card p { margin: 0 0 14px; color: #64748b; font-size: 13px; }
      .auth-card label { display:block; margin-top:10px; margin-bottom:4px;
        font-size:13px; font-weight:700; color:#334155; }
      .auth-card input {
        width:100%; padding:11px; border:1px solid #cbd5e1;
        border-radius:8px; font-size:14px;
      }
      .auth-card button {
        width:100%; margin-top:14px; padding:12px; border:none;
        border-radius:8px; background:#15803d; color:#fff;
        font-size:15px; font-weight:700; cursor:pointer;
      }
      .auth-card .auth-switch {
        margin-top:10px; background:transparent; color:#1d4ed8;
        border:1px solid #bfdbfe;
      }
      .auth-error {
        min-height:18px; margin-top:10px !important;
        color:#b91c1c !important; font-weight:700;
      }
      .auth-password-rule { color:#64748b; font-size:12px; margin-top:6px; }
      .app-topbar {
        position:relative; display:flex; align-items:center; justify-content:flex-end;
        gap:8px; min-height:42px; margin:0 0 12px; font-family:system-ui,-apple-system,Arial,sans-serif;
      }
      .app-brand {
        position:absolute; left:50%; transform:translateX(-50%);
        color:#15803d; font-size:18px; font-weight:800; white-space:nowrap;
      }
      .app-developer {
        color:#64748b; font-size:12px; font-weight:700; white-space:nowrap;
      }
      .app-install {
        border:0; border-radius:8px; padding:8px 10px;
        background:#15803d; color:#fff; font-size:12px; font-weight:700;
        white-space:nowrap; cursor:pointer;
      }
      .app-install[hidden] { display:none; }
      .auth-logout {
        display:block; margin:24px 0 0 auto;
        border:none; border-radius:8px; padding:9px 16px;
        background:#b91c1c; color:#fff; font-size:12px; font-weight:700; cursor:pointer;
      }
      @media (max-width:380px) {
        .app-brand { position:static; margin-right:auto; font-size:15px; transform:none; }
        .app-developer { font-size:11px; }
        .app-install { padding:7px 8px; }
      }
    `;
    document.head.appendChild(style);
  }

  function addAppHeader() {
    if (document.querySelector(".app-topbar")) return;
    const header = document.createElement("header");
    header.className = "app-topbar";
    header.innerHTML = `
      <div class="app-brand">MeroFinance</div>
      <div class="app-developer">Developer by Karan</div>
      <button type="button" class="app-install" hidden>Install app</button>
    `;
    document.body.insertBefore(header, document.body.firstChild);
  }

  function showAuth() {
    const overlay = document.createElement("div");
    overlay.className = "auth-overlay";
    overlay.innerHTML = `
      <div class="auth-card">
        <h2 id="authTitle">Login</h2>
        <p id="authSubtitle">मेरोफाइनान्स account मा login गर्नुहोस्।</p>
        <div id="usernameWrap">
          <label for="authUsername">Username</label>
          <input id="authUsername" autocomplete="username" placeholder="Username">
        </div>
        <label for="authPassword">Password</label>
        <input id="authPassword" type="password" autocomplete="current-password">
        <div class="auth-password-rule" id="authPasswordRule">
          कम्तीमा 10 अक्षर, number र @ # $ ! % ^ & * मध्ये symbol हुनुपर्छ।
        </div>
        <p class="auth-error" id="authError"></p>
        <button type="button" id="authSubmit">Login</button>
        <button type="button" class="auth-switch" id="authSwitch">Create Account</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const account = getAccount();
    let createMode = !account;
    const title = overlay.querySelector("#authTitle");
    const subtitle = overlay.querySelector("#authSubtitle");
    const username = overlay.querySelector("#authUsername");
    const password = overlay.querySelector("#authPassword");
    const error = overlay.querySelector("#authError");
    const submit = overlay.querySelector("#authSubmit");
    const switchButton = overlay.querySelector("#authSwitch");
    const passwordRule = overlay.querySelector("#authPasswordRule");

    function renderMode() {
      title.textContent = createMode ? "Create Account" : "Login";
      subtitle.textContent = createMode
        ? "पहिलो पटक प्रयोग गर्न नयाँ account बनाउनुहोस्।"
        : "मेरोफाइनान्स account मा login गर्नुहोस्।";
      submit.textContent = createMode ? "Create Account" : "Login";
      switchButton.textContent = createMode ? "पहिले नै account छ? Login" : "Create Account";
      switchButton.style.display =
        !createMode && getAccount() ? "none" : "block";
      passwordRule.style.display = createMode ? "block" : "none";
      password.autocomplete = createMode ? "new-password" : "current-password";
      error.textContent = "";
    }
    renderMode();

    switchButton.addEventListener("click", () => {
      if (createMode) {
        if (getAccount()) createMode = false;
      } else {
        if (!getAccount()) createMode = true;
      }
      renderMode();
    });

    submit.addEventListener("click", async () => {
      const enteredUsername = username.value.trim();
      const enteredPassword = password.value;
      error.textContent = "";

      if (enteredUsername.length < 3) {
        error.textContent = "Username कम्तीमा 3 अक्षर हुनुपर्छ।";
        return;
      }
      if (!enteredPassword) {
        error.textContent = "Password लेख्नुहोस्।";
        return;
      }

      if (createMode) {
        if (!validPassword(enteredPassword)) {
          error.textContent = "Password 10 अक्षर, letter, number र symbol (@#...)" +
            " सहित हुनुपर्छ।";
          return;
        }
        const accountRecord = {
          username: enteredUsername,
          passwordHash: await sha256(enteredPassword),
          createdAt: new Date().toISOString()
        };
        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accountRecord));
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({
          username: enteredUsername,
          createdAt: accountRecord.createdAt
        }));
        overlay.remove();
        unlockPage();
        addLogoutButton();
        return;
      }

      const savedAccount = getAccount();
      if (!savedAccount ||
          savedAccount.username !== enteredUsername ||
          savedAccount.passwordHash !== await sha256(enteredPassword)) {
        error.textContent = "Username वा password मिलेन।";
        return;
      }

      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        username: enteredUsername,
        loginAt: new Date().toISOString()
      }));
      overlay.remove();
      unlockPage();
      addLogoutButton();
    });

    password.addEventListener("keydown", event => {
      if (event.key === "Enter") submit.click();
    });
  }

  function addLogoutButton() {
    if (document.querySelector(".auth-logout")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "auth-logout";
    button.textContent = "Logout";
    button.addEventListener("click", () => {
      if (!confirm("Logout गर्न चाहनुहुन्छ?")) return;
      sessionStorage.removeItem(SESSION_KEY);
      location.reload();
    });
    const appendButton = () => {
      if (!document.querySelector(".auth-logout")) document.body.appendChild(button);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", appendButton, { once: true });
    } else {
      appendButton();
    }
  }

  function unlockPage() {
    document.documentElement.style.overflow = "";
  }

  addStyles();
  addAppHeader();
  if (isLoggedIn()) {
    addLogoutButton();
  } else {
    showAuth();
  }

  let installPrompt;
  const installButton = document.querySelector(".app-install");
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });
  installButton.addEventListener("click", async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = true;
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    installButton.hidden = true;
  });

  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js")
        .then(registration => registration.update())
        .catch(error => console.error("Service worker update check failed:", error));
    }, { once: true });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      navigator.serviceWorker.getRegistration()
        .then(registration => registration?.update())
        .catch(error => console.error("Service worker update check failed:", error));
    });
  }
})();
