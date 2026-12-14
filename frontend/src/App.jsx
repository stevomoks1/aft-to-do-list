import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest } from "./api.js";

const EMPTY_FORM = { full_name: "", email: "", password: "", confirm_password: "" };

function getPasswordError(password) {
  if (password.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include a lowercase letter.";
  if (!/\d/.test(password)) return "Password must include a number.";
  if (!/[^A-Za-z0-9\s]/.test(password)) return "Password must include a special character.";
  return "";
}

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function Icon({ name, size = 20 }) {
  const paths = {
    check: <><path d="m5 12 4 4L19 6" /><path d="m3 6 1 1 2-2" /></>,
    lists: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M8 9h8M8 13h8M8 16h4" /><path d="m2 8 1 1 2-2M2 14l1 1 2-2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    done: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
    share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4" /></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L7.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1L11 7.4h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    edit: <><path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    moon: <><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    grip: <><circle cx="9" cy="6" r="1" /><circle cx="15" cy="6" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="9" cy="18" r="1" /><circle cx="15" cy="18" r="1" /></>,
  };
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] || paths.check}
    </svg>
  );
}

function Brand({ compact = false }) {
  return <span className={`brand ${compact ? "brand-compact" : ""}`}><span className="brand-mark"><Icon name="check" size={23} /></span>TaskFlow</span>;
}

function Landing({ onNavigate }) {
  return (
    <main className="landing scenic">
      <header className="site-header">
        <a className="brand-link" href="#" onClick={(event) => { event.preventDefault(); onNavigate("home"); }}><Brand /></a>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#home">Home</a><a href="#about">About</a><a href="mailto:hello@taskflow.app">Contact</a>
        </nav>
      </header>
      <section className="hero" id="home">
        <p className="eyebrow">A little more focus, every day</p>
        <h1>Get things done with calm, clear to-do lists.</h1>
        <p className="hero-copy" id="about">TaskFlow helps you organise your day, track what matters, and tick off wins — all from a beautiful interface that works on phone and desktop.</p>
        <div className="hero-actions">
          <button className="button button-primary" onClick={() => onNavigate("register")}><Icon name="people" size={19} /> Create account</button>
          <button className="button button-glass" onClick={() => onNavigate("login")}><Icon name="logout" size={18} /> Sign in</button>
        </div>
      </section>
      <footer className="landing-footer"><span>© {new Date().getFullYear()} TaskFlow. Built for focus.</span><div><a href="#about">About</a><a href="mailto:hello@taskflow.app">Contact</a><a href="#privacy">Privacy</a></div></footer>
    </main>
  );
}

function AuthPage({ mode, onNavigate, onAuthenticated, onVerificationRequired }) {
  const isRegister = mode === "register";
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [mode]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (isRegister) {
      const passwordError = getPasswordError(form.password);
      if (passwordError) {
        setError(passwordError);
        return;
      }
      if (form.password !== form.confirm_password) {
        setError("Passwords do not match.");
        return;
      }
    }
    setBusy(true);
    try {
      const result = await apiRequest(isRegister ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(isRegister
          ? { full_name: form.full_name, email: form.email, password: form.password }
          : { email: form.email, password: form.password }),
      });
      if (isRegister) {
        onVerificationRequired(result.email);
      } else {
        onAuthenticated(result);
      }
    } catch (requestError) {
      if (!isRegister && requestError.status === 403) {
        onVerificationRequired(form.email);
      } else {
        setError(requestError.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page scenic">
      <button className="auth-back" onClick={() => onNavigate("login")} aria-label="Back to login">← <span>Sign in</span></button>
      <section className="auth-card">
        <Brand />
        <p className="auth-subtitle">Organise your day, beautifully.</p>
        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
        {error && <div className="form-error" role="alert">{error}</div>}
        <form onSubmit={submit}>
          {isRegister && <label>Full name<input autoComplete="name" required maxLength={120} value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} placeholder="Alex Morgan" /></label>}
          <label>Email<input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
          <div className="auth-field">
            <label htmlFor="auth-password">Password</label>
            <div className="password-field">
              <input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 8 : undefined} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={isRegister ? "Create a strong password" : "Enter your password"} />
              <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-controls="auth-password" aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? "Hide" : "Show"}</button>
            </div>
            {isRegister && <small className="password-hint">At least 8 characters, with uppercase and lowercase letters, a number, and a special character.</small>}
          </div>
          {isRegister && <div className="auth-field">
            <label htmlFor="auth-confirm-password">Confirm password</label>
            <div className="password-field">
              <input id="auth-confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required value={form.confirm_password} onChange={(event) => setForm({ ...form, confirm_password: event.target.value })} placeholder="Re-enter your password" />
              <button type="button" className="password-toggle" aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"} aria-controls="auth-confirm-password" aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword((visible) => !visible)}>{showConfirmPassword ? "Hide" : "Show"}</button>
            </div>
          </div>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : <><Icon name="logout" size={18} /> {isRegister ? "Create account" : "Log in"}</>}</button>
          {!isRegister && <button type="button" className="forgot-password-link" onClick={() => onNavigate("forgot-password")}>Forgot password?</button>}
        </form>
        <p className="auth-switch">{isRegister ? "Already have an account?" : "No account?"}{" "}
          <button onClick={() => onNavigate(isRegister ? "login" : "register")}>{isRegister ? "Sign in" : "Sign up"}</button>
        </p>
      </section>
    </main>
  );
}

function ForgotPasswordPage({ onNavigate }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState("");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setSentEmail("");
    setResendNotice("");
    setError("");
    try {
      await apiRequest("/auth/password-reset/request", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSentEmail(email.trim());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setResending(true);
    setResendNotice("");
    setError("");
    try {
      await apiRequest("/auth/password-reset/request", {
        method: "POST",
        body: JSON.stringify({ email: sentEmail }),
      });
      setResendNotice("If an account exists, the instructions have been sent again.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="auth-page scenic">
      <section className="auth-card">
        <Brand />
        {sentEmail ? <>
          <h1>Check your email</h1>
          <p className="inbox-copy">If an account exists for <strong>{sentEmail}</strong>, we’ve sent instructions on how to reset your password. Please check your inbox and spam folder.</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          {resendNotice && <p className="inbox-message" role="status">{resendNotice}</p>}
          <button className="button button-primary auth-submit" onClick={() => onNavigate("login")}>Back to sign in</button>
          <p className="auth-switch">Didn’t receive the email? <button disabled={resending} onClick={resend}>{resending ? "Sending…" : "Click to resend"}</button></p>
        </> : <>
          <p className="auth-subtitle">Enter the email address associated with your TaskFlow account and we’ll send you a link to reset your password.</p>
          <h1>Reset your password</h1>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={submit}>
            <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          </form>
          <p className="auth-switch"><button onClick={() => onNavigate("login")}>Back to sign in</button></p>
        </>}
      </section>
    </main>
  );
}

function ResetPasswordPage({ token, onNavigate }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    const passwordError = getPasswordError(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await apiRequest("/auth/password-reset/confirm", {
        method: "POST",
        body: JSON.stringify({ token, new_password: password }),
      });
      setMessage(result.message);
      window.history.replaceState({}, "", window.location.pathname);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page scenic">
      <section className="auth-card">
        <Brand />
        <p className="auth-subtitle">Choose a new password for your account.</p>
        <h1>Set a new password</h1>
        {message ? <><p className="inbox-message" role="status">{message}</p><button className="button button-primary auth-submit" onClick={() => onNavigate("login")}>Continue to sign in</button></> : <>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={submit}>
            <label>New password<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            <small className="password-hint">At least 8 characters, with uppercase and lowercase letters, a number, and a special character.</small>
            <label>Confirm new password<input type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
            <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Saving…" : "Update password"}</button>
          </form>
        </>}
      </section>
    </main>
  );
}

function CheckInbox({ email, onNavigate, onLogout }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function resendVerification() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await apiRequest("/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page scenic">
      <section className="auth-card">
        <Brand />
        <p className="auth-subtitle">One more step to get started.</p>
        <h1>Check your inbox</h1>
        <p className="inbox-copy">We sent a verification link to <strong>{email}</strong>. Open it to verify your email, then sign in.</p>
        {message && <p className="inbox-message" role="status">{message}</p>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="inbox-actions">
          <button className="button button-primary auth-submit" disabled={busy || !email} onClick={resendVerification}>
            {busy ? "Sending…" : "Resend verification email"}
          </button>
          {onLogout
            ? <button className="button button-glass auth-submit" onClick={onLogout}>Log out</button>
            : <button className="button button-glass auth-submit" onClick={() => onNavigate("login")}>Continue to sign in</button>}
        </div>
      </section>
    </main>
  );
}

function VerifyPage({ token, onNavigate }) {
  const [state, setState] = useState({ loading: true, message: "" });
  const requestedToken = useRef(null);
  useEffect(() => {
    if (!token) {
      setState({ loading: false, message: "This verification link is missing its token." });
      return;
    }
    if (requestedToken.current === token) return;
    requestedToken.current = token;
    apiRequest(`/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((result) => setState({ loading: false, message: result.message }))
      .catch((error) => setState({ loading: false, message: error.message }));
  }, [token]);
  return <main className="auth-page scenic"><section className="auth-card verify-card"><Brand /><h1>Verify your email</h1><p>{state.loading ? "Checking your verification link…" : state.message}</p><button className="button button-primary auth-submit" disabled={state.loading} onClick={() => onNavigate("login")}>Proceed to login</button></section></main>;
}

function Modal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div>
        {children}
      </section>
    </div>
  );
}

function Dashboard({ token, user, onLogout, theme, setTheme }) {
  const [lists, setLists] = useState([]);
  const [activeView, setActiveView] = useState("lists");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [input, setInput] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [shareMembers, setShareMembers] = useState([]);
  const [shareEmail, setShareEmail] = useState("");
  const [shareRole, setShareRole] = useState("viewer");
  const [shareError, setShareError] = useState("");

  const loadLists = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const result = await apiRequest("/lists", { token });
      const withItems = await Promise.all(result.map(async (list) => ({
        ...list,
        items: await apiRequest(`/lists/${list.id}/items`, { token }),
      })));
      setLists(withItems);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadLists(); }, [loadLists]);

  const allItems = useMemo(() => lists.flatMap((list) => list.items.map((item) => ({ ...item, listName: list.name }))), [lists]);
  const completedCount = allItems.filter((item) => item.is_done).length;
  const openCount = allItems.length - completedCount;
  const today = getLocalDate();
  const todayItems = allItems.filter((item) => item.due_date === today);
  const todayCompleted = todayItems.filter((item) => item.is_done).length;
  const progress = todayItems.length ? Math.round((todayCompleted / todayItems.length) * 100) : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = user.full_name.split(" ")[0] || user.full_name;

  function visibleItems(list) {
    if (activeView === "today") return list.items.filter((item) => item.due_date === today && !item.is_done);
    if (activeView === "upcoming") return list.items.filter((item) => item.due_date && item.due_date > today && !item.is_done);
    if (activeView === "completed") return list.items.filter((item) => item.is_done);
    return list.items;
  }

  async function submitModal(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (modal.type === "list") {
        await apiRequest("/lists", { token, method: "POST", body: JSON.stringify({ name: input }) });
      } else {
        await apiRequest(`/lists/${modal.listId}/items`, {
          token,
          method: "POST",
          body: JSON.stringify({ title: input, ...(dueDate ? { due_date: dueDate } : {}) }),
        });
      }
      setModal(null);
      setInput("");
      setDueDate("");
      await loadLists();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleItem(item) {
    setError("");
    try {
      const updated = await apiRequest(`/items/${item.id}`, { token, method: "PATCH", body: JSON.stringify({ is_done: !item.is_done }) });
      setLists((current) => current.map((list) => ({ ...list, items: list.items.map((entry) => entry.id === item.id ? updated : entry) })));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function editItem(item) {
    const promptedTitle = window.prompt("Edit task", item.title);
    if (promptedTitle === null) return;
    const title = promptedTitle.trim();
    if (!title) {
      setError("Task text cannot be empty.");
      return;
    }
    if (title === item.title) return;
    setError("");
    try {
      const updated = await apiRequest(`/items/${item.id}`, {
        token,
        method: "PATCH",
        body: JSON.stringify({ title }),
      });
      setLists((current) => current.map((list) => ({
        ...list,
        items: list.items.map((entry) => entry.id === item.id ? updated : entry),
      })));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function renameList(list) {
    const name = window.prompt("Rename this list", list.name)?.trim();
    if (!name || name === list.name) return;
    setError("");
    try {
      await apiRequest(`/lists/${list.id}`, { token, method: "PATCH", body: JSON.stringify({ name }) });
      await loadLists();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteList(list) {
    if (!window.confirm(`Delete "${list.name}" and all its tasks?`)) return;
    setError("");
    try {
      await apiRequest(`/lists/${list.id}`, { token, method: "DELETE" });
      setLists((current) => current.filter((entry) => entry.id !== list.id));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteItem(item) {
    setError("");
    try {
      await apiRequest(`/items/${item.id}`, { token, method: "DELETE" });
      setLists((current) => current.map((list) => ({ ...list, items: list.items.filter((entry) => entry.id !== item.id) })));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function clearCompletedItems(list) {
    const completedItems = list.items.filter((item) => item.is_done);
    if (!completedItems.length || !window.confirm(`Clear ${completedItems.length} completed task${completedItems.length === 1 ? "" : "s"} from "${list.name}"?`)) return;
    setError("");
    try {
      await apiRequest(`/lists/${list.id}/items/completed`, { token, method: "DELETE" });
      setLists((current) => current.map((entry) => entry.id === list.id
        ? { ...entry, items: entry.items.filter((item) => !item.is_done) }
        : entry));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function openShare(list) {
    setError("");
    setShareError("");
    setShareEmail("");
    setShareRole("viewer");
    setShareMembers([]);
    setModal({ type: "share", listId: list.id, listName: list.name });
    try {
      const members = await apiRequest(`/lists/${list.id}/shares`, { token });
      setShareMembers(members);
    } catch (requestError) {
      setShareError(requestError.message);
    }
  }

  async function addShare(event) {
    event.preventDefault();
    if (!shareEmail.trim()) return;
    setBusy(true);
    setShareError("");
    try {
      const member = await apiRequest(`/lists/${modal.listId}/shares`, {
        token,
        method: "POST",
        body: JSON.stringify({ email: shareEmail.trim(), role: shareRole }),
      });
      setShareMembers((current) => [...current, member]);
      setShareEmail("");
    } catch (requestError) {
      setShareError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateShare(member, role) {
    setShareError("");
    try {
      const updated = await apiRequest(`/lists/${modal.listId}/shares/${member.id}`, {
        token,
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      setShareMembers((current) => current.map((entry) => entry.id === member.id ? updated : entry));
    } catch (requestError) {
      setShareError(requestError.message);
    }
  }

  async function removeShare(member) {
    setShareError("");
    try {
      await apiRequest(`/lists/${modal.listId}/shares/${member.id}`, { token, method: "DELETE" });
      setShareMembers((current) => current.filter((entry) => entry.id !== member.id));
    } catch (requestError) {
      setShareError(requestError.message);
    }
  }

  async function reorderItems(listId, draggedItemId, targetItemId) {
    if (draggedItemId === targetItemId) return;
    const list = lists.find((entry) => entry.id === listId);
    if (!list) return;
    const reorderedItems = [...list.items];
    const sourceIndex = reorderedItems.findIndex((item) => item.id === draggedItemId);
    const targetIndex = reorderedItems.findIndex((item) => item.id === targetItemId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const [draggedItem] = reorderedItems.splice(sourceIndex, 1);
    reorderedItems.splice(sourceIndex < targetIndex ? targetIndex - 1 : targetIndex, 0, draggedItem);
    setError("");
    try {
      const updatedItems = await apiRequest(`/lists/${listId}/items/order`, {
        token,
        method: "PUT",
        body: JSON.stringify({ item_ids: reorderedItems.map((item) => item.id) }),
      });
      setLists((current) => current.map((entry) => entry.id === listId
        ? { ...entry, items: updatedItems }
        : entry));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const navItems = [
    { id: "lists", label: "My Lists", icon: "lists", count: lists.length },
    { id: "today", label: "Today", icon: "calendar", count: allItems.filter((item) => item.due_date === today && !item.is_done).length },
    { id: "upcoming", label: "Upcoming", icon: "clock" },
    { id: "completed", label: "Completed", icon: "done" },
  ];
  const viewTitle = { lists: "My Lists", today: "Today's Tasks", upcoming: "Upcoming Tasks", completed: "Completed Tasks", "shared-with": "Shared with Me", "shared-by": "Shared by Me", profile: "Your Profile", settings: "Settings" }[activeView];
  const visibleLists = lists
    .map((list) => ({ ...list, visibleItems: visibleItems(list) }))
    .filter((list) => {
      if (activeView === "shared-with") return list.role !== "owner";
      if (activeView === "shared-by") return list.role === "owner";
      return activeView === "lists" || list.visibleItems.length;
    });

  return (
    <main className="dashboard scenic">
      <aside className="sidebar">
        <a className="sidebar-brand" href="#" onClick={(event) => event.preventDefault()}><Brand compact /></a>
        <p className="side-label">Workspace</p>
        <nav className="side-nav" aria-label="Workspace">
          {navItems.map((item) => <button key={item.id} className={activeView === item.id ? "active" : ""} onClick={() => setActiveView(item.id)}><Icon name={item.icon} size={18} /><span>{item.label}</span>{item.count > 0 && <span className="nav-count">{item.count}</span>}</button>)}
        </nav>
        <p className="side-label">Sharing</p>
        <nav className="side-nav side-nav-muted" aria-label="Sharing">
          <button className={activeView === "shared-with" ? "active" : ""} onClick={() => setActiveView("shared-with")}><Icon name="share" size={18} /><span>Shared with me</span></button>
          <button className={activeView === "shared-by" ? "active" : ""} onClick={() => setActiveView("shared-by")}><Icon name="people" size={18} /><span>Shared by me</span></button>
        </nav>
        <p className="side-label">Account</p>
        <nav className="side-nav">
          <button className={activeView === "profile" ? "active" : ""} onClick={() => setActiveView("profile")}><Icon name="user" size={18} /><span>Profile</span></button>
          <button className={activeView === "settings" ? "active" : ""} onClick={() => setActiveView("settings")}><Icon name="settings" size={18} /><span>Settings</span></button>
          <button onClick={onLogout}><Icon name="logout" size={18} /><span>Log out</span></button>
        </nav>
        <div className="sidebar-bottom">TaskFlow v1.0</div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar"><div className="mobile-brand"><Brand compact /></div><div className="topbar-actions"><button className="round-button notification-button" aria-label="Notifications" onClick={() => setNotice(openCount ? `You have ${openCount} open task${openCount === 1 ? "" : "s"}.` : "You're all caught up!")}><Icon name="bell" size={18} /><i /></button><button className="user-pill" onClick={() => setActiveView("profile")}><span className="avatar">{firstName.slice(0, 1).toUpperCase()}</span><span>{user.full_name}</span></button></div></header>
        <div className="dashboard-content">
          <div className="welcome-row">
            <div><h1>{activeView === "lists" ? `${greeting}, ${firstName}` : viewTitle}{activeView === "lists" && <span className="wave"> 👋</span>}</h1><p>{activeView === "lists" ? `You have ${openCount} open task${openCount === 1 ? "" : "s"} across ${lists.length} list${lists.length === 1 ? "" : "s"}. Let's make progress.` : activeView === "profile" ? "Manage your TaskFlow account." : activeView === "settings" ? "Your account preferences." : `A clear view of your ${activeView} work.`}</p></div><button className="round-button theme-button" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} aria-pressed={theme === "dark"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}><Icon name={theme === "dark" ? "sun" : "moon"} size={17} /><span>{theme === "dark" ? "Light mode" : "Dark mode"}</span></button>
          </div>
          {(error || notice) && <div className={error ? "dashboard-alert error-alert" : "dashboard-alert"} role="status">{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss"><Icon name="close" size={16} /></button></div>}

          {activeView === "profile" ? (
            <section className="profile-panel"><div className="profile-avatar">{firstName.slice(0, 1).toUpperCase()}</div><div><h2>{user.full_name}</h2><p>{user.email}</p><span className={`status-tag ${user.is_verified ? "verified" : ""}`}>{user.is_verified ? "Email verified" : "Email not verified"}</span></div><button className="button button-secondary profile-logout" onClick={onLogout}>Log out</button></section>
          ) : activeView === "settings" ? (
            <section className="profile-panel settings-panel"><div className="setting-icon"><Icon name="settings" size={24} /></div><div className="settings-content"><h2>Appearance</h2><p>Choose how TaskFlow looks on this device.</p><label className="theme-setting"><span><strong>{theme === "dark" ? "Dark mode" : "Light mode"}</strong><small>{theme === "dark" ? "Dim colors for low-light work" : "Bright colors for everyday use"}</small></span><input type="checkbox" checked={theme === "dark"} onChange={(event) => setTheme(event.target.checked ? "dark" : "light")} /><span className="theme-toggle" aria-hidden="true" /></label><button className="text-button" onClick={onLogout}>Log out of TaskFlow <Icon name="arrow" size={16} /></button></div></section>
          ) : (
            <>
              {activeView === "lists" && <section className="stats-grid" aria-label="Task summary">
                <StatCard icon="lists" value={lists.length} label="Active lists" color="blue" />
                <StatCard icon="clock" value={openCount} label="Open tasks" color="orange" />
                <StatCard icon="done" value={completedCount} label="Completed" color="green" />
                <StatCard icon="check" value={`${progress}%`} label="Today's progress" color="pink" />
              </section>}
              <div className="list-heading"><h2>{viewTitle}</h2>{activeView === "lists" && <button className="round-button add-list-button" aria-label="Create a list" onClick={() => { setInput(""); setModal({ type: "list" }); }}><Icon name="plus" size={22} /></button>}</div>
              {loading ? <div className="empty-state">Loading your lists…</div> : visibleLists.length ? <div className="lists-grid">{visibleLists.map((list) => <ListCard key={list.id} list={list} onAdd={() => { setInput(""); setDueDate(""); setModal({ type: "task", listId: list.id, listName: list.name }); }} onToggle={toggleItem} onEditItem={editItem} onRename={() => renameList(list)} onDelete={() => deleteList(list)} onDeleteItem={deleteItem} onClearCompleted={() => clearCompletedItems(list)} onReorderItems={reorderItems} onShare={() => openShare(list)} editable={list.role === "owner" || list.role === "editor"} />)}</div> : <div className="empty-state"><div className="empty-icon"><Icon name={activeView === "lists" ? "lists" : "done"} size={25} /></div><h3>{activeView === "lists" ? "Your first list starts here" : "Nothing to see here yet"}</h3><p>{activeView === "lists" ? "Create a list and gather all your next steps in one place." : "Tasks matching this view will show up here."}</p>{activeView === "lists" && <button className="button button-primary" onClick={() => { setInput(""); setModal({ type: "list" }); }}><Icon name="plus" size={18} /> Create your first list</button>}</div>}
            </>
          )}
        </div>
      </section>
      {modal && modal.type === "share" ? <Modal title={`Share ${modal.listName}`} onClose={() => setModal(null)}>
        {shareError && <div className="dashboard-alert error-alert share-error" role="alert">{shareError}<button onClick={() => setShareError("")} aria-label="Dismiss error"><Icon name="close" size={16} /></button></div>}
        <form className="modal-form share-form" onSubmit={addShare}><label>Email address<input type="email" required value={shareEmail} onChange={(event) => setShareEmail(event.target.value)} placeholder="person@example.com" /></label><label>Access<select value={shareRole} onChange={(event) => setShareRole(event.target.value)}><option value="viewer">Viewer</option><option value="editor">Editor</option></select></label><div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setModal(null)}>Close</button><button className="button button-primary" disabled={busy}>{busy ? "Adding…" : "Share list"}</button></div></form>
        <div className="share-members"><h3>People with access</h3>{shareMembers.length ? shareMembers.map((member) => <div className="share-member" key={member.id}><div><strong>{member.full_name}</strong><span>{member.email}</span></div><select aria-label={`Role for ${member.full_name}`} value={member.role} onChange={(event) => updateShare(member, event.target.value)}><option value="viewer">Viewer</option><option value="editor">Editor</option></select><button className="icon-button" aria-label={`Remove ${member.full_name}`} onClick={() => removeShare(member)}><Icon name="trash" size={15} /></button></div>) : <p>No one else has access yet.</p>}</div>
      </Modal> : modal && <Modal title={modal.type === "list" ? "Create a list" : `Add a task to ${modal.listName}`} onClose={() => setModal(null)}>
        <form className="modal-form" onSubmit={submitModal}><label>{modal.type === "list" ? "List name" : "Task"}<input autoFocus required maxLength={modal.type === "list" ? 120 : 200} value={input} onChange={(event) => setInput(event.target.value)} placeholder={modal.type === "list" ? "e.g. Work, Personal…" : "What do you need to do?"} /></label>{modal.type === "task" && <label>Due date <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>}<div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : modal.type === "list" ? "Create list" : "Add task"}</button></div></form>
      </Modal>}
    </main>
  );
}

function StatCard({ icon, value, label, color }) {
  return <article className="stat-card"><span className={`stat-icon ${color}`}><Icon name={icon} size={21} /></span><div><strong>{value}</strong><span>{label}</span></div></article>;
}

function ListCard({ list, onAdd, onToggle, onEditItem, onRename, onDelete, onDeleteItem, onClearCompleted, onReorderItems, onShare, editable }) {
  const [taskFilter, setTaskFilter] = useState("all");
  const done = list.visibleItems.filter((item) => item.is_done).length;
  const total = list.visibleItems.length;
  const openCount = list.items.filter((item) => !item.is_done).length;
  const completedCount = list.items.length - openCount;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const activeTaskFilter = editable ? taskFilter : "all";
  const filteredItems = list.visibleItems.filter((item) => (
    activeTaskFilter === "open" ? !item.is_done : activeTaskFilter === "done" ? item.is_done : true
  ));
  return <article className="list-card">
    <div className="list-card-heading"><h3><span className="list-icon"><Icon name="lists" size={17} /></span>{list.name}</h3><div className="list-actions">{list.role === "owner" && <button className="icon-button" aria-label={`Share ${list.name}`} onClick={onShare}><Icon name="share" size={16} /></button>}{editable && <><button className="icon-button" aria-label={`Rename ${list.name}`} onClick={onRename}><Icon name="edit" size={16} /></button>{list.role === "owner" && <button className="icon-button" aria-label={`Delete ${list.name}`} onClick={onDelete}><Icon name="trash" size={16} /></button>}</>}</div></div>
    <div className="progress-info"><span>{openCount} open</span><span>{percent}% done</span></div><div className="progress-track"><span style={{ width: `${percent}%` }} /></div>
    {editable && <div className="list-task-tools"><div className="task-filter" role="group" aria-label={`Filter ${list.name} tasks`}>{[["all", "All"], ["open", "Open"], ["done", "Done"]].map(([value, label]) => <button key={value} className={taskFilter === value ? "active" : ""} aria-pressed={taskFilter === value} onClick={() => setTaskFilter(value)}>{label}</button>)}</div>{completedCount > 0 && <button className="clear-completed" onClick={onClearCompleted}>Clear completed</button>}</div>}
    <ul className="task-list">{filteredItems.length ? filteredItems.map((item) => {
      const overdue = !item.is_done && item.due_date && item.due_date < getLocalDate();
      return <li key={item.id} className={`${item.is_done ? "task-done" : ""}${overdue ? " task-overdue" : ""}`} onDragOver={(event) => { if (editable && taskFilter === "all") event.preventDefault(); }} onDrop={(event) => { if (!editable || taskFilter !== "all") return; event.preventDefault(); const draggedId = Number(event.dataTransfer.getData("text/plain")); if (draggedId) onReorderItems(list.id, draggedId, item.id); }}>
        <div className="task-completion"><button className={`task-check ${item.is_done ? "checked" : ""}`} onClick={() => editable && onToggle(item)} disabled={!editable} aria-label={`${item.is_done ? "Mark undone" : "Mark done"}: ${item.title}`}>{item.is_done && <Icon name="check" size={14} />}</button><small className="task-completion-label">{item.is_done ? "Mark undone" : "Mark done"}</small></div>
        <span className="task-title">{item.title}{item.due_date && <small className={`task-due${overdue ? " overdue-due" : ""}`}>{overdue ? "Overdue · " : ""}{item.due_date}</small>}</span>
        {editable && <button className="task-drag-handle" draggable={taskFilter === "all"} aria-label={`Drag to reorder ${item.title}`} title={taskFilter === "all" ? "Drag to reorder task" : "Choose All to reorder tasks"} onDragStart={(event) => { event.dataTransfer.setData("text/plain", String(item.id)); event.dataTransfer.effectAllowed = "move"; }}><Icon name="grip" size={15} /><span>Drag</span></button>}
        {editable && <button className="task-edit" aria-label={`Edit ${item.title}`} onClick={() => onEditItem(item)}><Icon name="edit" size={15} /></button>}
        {editable && <button className="task-delete" aria-label={`Delete ${item.title}`} onClick={() => onDeleteItem(item)}><Icon name="close" size={15} /></button>}
      </li>;
    }) : <li className="no-tasks">{taskFilter === "open" ? "No open tasks" : taskFilter === "done" ? "No completed tasks" : "No tasks in this view"}</li>}</ul>
    {editable && <button className="add-task-link" onClick={onAdd}><Icon name="plus" size={16} /> Add a task</button>}
  </article>;
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("taskflow_theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("taskflow_theme", theme);
  }, [theme]);

  const verifyToken = useMemo(() => new URLSearchParams(window.location.search).get("token"), []);
  const passwordResetToken = useMemo(() => new URLSearchParams(window.location.search).get("reset_token"), []);
  const [page, setPage] = useState(passwordResetToken ? "password-reset" : verifyToken ? "verify" : "login");
  const [token, setToken] = useState(() => localStorage.getItem("taskflow_token"));
  const [user, setUser] = useState(null);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(Boolean(localStorage.getItem("taskflow_token")));

  useEffect(() => {
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiRequest("/auth/me", { token })
      .then((profile) => {
        setUser(profile);
        if (!profile.is_verified) {
          localStorage.removeItem("taskflow_token");
          setToken(null);
          setVerificationEmail(profile.email);
          if (!verifyToken && !passwordResetToken) setPage("check-inbox");
        } else if (!verifyToken && !passwordResetToken) {
          setPage("dashboard");
        }
      })
      .catch(() => {
        localStorage.removeItem("taskflow_token");
        setToken(null);
        setUser(null);
          if (!verifyToken && !passwordResetToken) setPage("login");
      })
      .finally(() => setCheckingAuth(false));
        }, [token, verifyToken, passwordResetToken]);

  function handleAuthenticated(result) {
    localStorage.setItem("taskflow_token", result.access_token);
    setToken(result.access_token);
    setUser(result.user);
    setVerificationEmail("");
    setPage("dashboard");
  }

  function handleVerificationRequired(email) {
    setVerificationEmail(email);
    setPage("check-inbox");
  }

  async function logout() {
    try {
      await apiRequest("/auth/logout", { token, method: "POST" });
    } catch (error) {
      console.error("Could not clear the server session:", error);
    } finally {
      localStorage.removeItem("taskflow_token");
      setToken(null);
      setUser(null);
      setPage("login");
    }
  }

  if (checkingAuth) return <main className="loading-screen scenic"><span className="loading-spinner" />Loading TaskFlow…</main>;
  if (page === "password-reset") return <ResetPasswordPage token={passwordResetToken || ""} onNavigate={setPage} />;
  if (page === "verify") return <VerifyPage token={verifyToken} onNavigate={setPage} />;
  if (page === "forgot-password") return <ForgotPasswordPage onNavigate={setPage} />;
  if (page === "check-inbox") {
    return <CheckInbox email={verificationEmail || user?.email || ""} onNavigate={setPage} onLogout={user && !user.is_verified ? logout : undefined} />;
  }
  if (page === "login" || page === "register") {
    return <AuthPage mode={page} onNavigate={setPage} onAuthenticated={handleAuthenticated} onVerificationRequired={handleVerificationRequired} />;
  }
  if (user && !user.is_verified) {
    return <CheckInbox email={user.email} onNavigate={setPage} onLogout={logout} />;
  }
  if (user && token) return <Dashboard key={user.id} token={token} user={user} onLogout={logout} theme={theme} setTheme={setTheme} />;
  return <AuthPage mode="login" onNavigate={setPage} onAuthenticated={handleAuthenticated} onVerificationRequired={handleVerificationRequired} />;
}
