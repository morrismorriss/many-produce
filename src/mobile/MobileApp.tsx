// Many Produce on your phone: add income and expenses to the ledger, see and
// add links, and keep the to-do list, all saved into your vault in Google Drive.
// Items queue on the phone and send when there's a connection.
import { useCallback, useEffect, useMemo, useState } from "react";
import { filterLinks, groupLinks, hostOf } from "../lib/hub";
import { LOOSE_PHONE_DIR, parseSnapshot, type PhoneBudget, type PhoneItem, type PhoneMoney, type PhoneSnapshot } from "../lib/phone";
import { fmtDate, fmtMoney, todayISO, uid } from "../lib/util";
import { AuthError, configured, fileInfo, hasPicker, makeLooseFolder, newSnapshot, openPhoneFolder, pickFolder, readFile, savedToken, sendItem, signIn, signOut, type PhoneFolder, type PickedFolder } from "./drive";

const K = { vault: "mp-phone:vault", phone: "mp-phone:folder", snap: "mp-phone:snapshot", queue: "mp-phone:queue", sent: "mp-phone:sent", last: "mp-phone:last" };
const load = <T,>(k: string, d: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T) ?? d; } catch { return d; } };
const store = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or blocked */ } };

type Tab = "add" | "budget" | "links" | "todos";
interface Last { project: string; expenseSource: string; incomeSource: string }

const safeUrl = (u: string) => {
  const s = /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`;
  return /^(https?|mailto):/i.test(s) ? s : "";
};

export function MobileApp() {
  const [token, setToken] = useState<string | null>(savedToken());
  const [vault, setVault] = useState<(PickedFolder & { loose?: boolean }) | null>(load(K.vault, null));
  const [folder, setFolder] = useState<PhoneFolder | null>(load(K.phone, null));
  const [snap, setSnap] = useState<PhoneSnapshot | null>(load(K.snap, null));
  const [queue, setQueue] = useState<PhoneItem[]>(load(K.queue, []));
  const [sent, setSent] = useState<PhoneItem[]>(load(K.sent, []));
  const [tab, setTab] = useState<Tab>("add");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => store(K.queue, queue), [queue]);
  useEffect(() => store(K.sent, sent), [sent]);

  const lostToken = () => { setToken(null); setError("Google signed you out. Sign in again to send."); };

  /** Send everything waiting, oldest first. */
  const flush = useCallback(async (tok = token, f = folder) => {
    const waiting: PhoneItem[] = load(K.queue, []);
    if (!tok || !f || !waiting.length || !navigator.onLine) return;
    for (const item of waiting) {
      try {
        await sendItem(tok, f.phoneId, item);
        const rest = load<PhoneItem[]>(K.queue, []).filter((x) => x.id !== item.id);
        store(K.queue, rest);
        setQueue(rest);
        setSent((s) => [item, ...s].slice(0, 30));
      } catch (e) {
        if (e instanceof AuthError) lostToken();
        else setError(String((e as Error).message ?? e));
        return;
      }
    }
    setError("");
  }, [token, folder]);

  const [sync, setSync] = useState<{ checked: string; problem: string }>({ checked: "", problem: "" });
  const refresh = useCallback(async (tok = token, f = folder) => {
    if (!tok || !f) return;
    try {
      let current = f;
      const info = await fileInfo(tok, f.snapshotId);
      if (!info || info.trashed) {
        // The computer's sync replaced or removed the file this page can read: make a new one.
        current = { ...f, snapshotId: await newSnapshot(tok, f.phoneId) };
        store(K.phone, current);
        setFolder(current);
      }
      const s = parseSnapshot(await readFile(tok, current.snapshotId));
      if (s) { setSnap(s); store(K.snap, s); }
      setSync({ checked: new Date().toISOString(), problem: "" });
    } catch (e) {
      if (e instanceof AuthError) lostToken();
      else setSync({ checked: new Date().toISOString(), problem: String((e as Error).message ?? e) });
    }
  }, [token, folder]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sends to and reads from Google Drive; state changes once it answers
    void flush();
    void refresh();
    const on = () => { void flush(); void refresh(); };
    window.addEventListener("online", on);
    document.addEventListener("visibilitychange", on);
    return () => { window.removeEventListener("online", on); document.removeEventListener("visibilitychange", on); };
  }, [flush, refresh]);

  const doSignIn = async () => {
    setError(""); setBusy(true);
    try {
      const t = await signIn(!!vault);
      setToken(t);
      if (folder) { await flush(t, folder); await refresh(t, folder); }
    } catch (e) {
      setError(String((e as Error).message ?? e));
    } finally { setBusy(false); }
  };

  const choose = async () => {
    if (!token) return;
    setError(""); setBusy(true);
    try {
      setStatus("Opening Google's folder chooser…");
      const v = await pickFolder(token);
      if (!v) return;
      setStatus(`Picked "${v.name}". Setting up…`);
      const f = await openPhoneFolder(token, v.id, setStatus);
      setStatus("Done.");
      store(K.vault, v); store(K.phone, f);
      setVault(v); setFolder(f);
      await refresh(token, f);
      await flush(token, f);
    } catch (e) {
      if (e instanceof AuthError) lostToken(); else setError(String((e as Error).message ?? e));
    } finally { setBusy(false); setStatus(""); }
  };

  /** Setup without the folder chooser: make "Many Produce phone" in My Drive. */
  const makeLoose = async () => {
    if (!token) return;
    setError(""); setBusy(true);
    try {
      const f = await makeLooseFolder(token, setStatus);
      const v = { id: f.phoneId, name: LOOSE_PHONE_DIR, loose: true };
      store(K.vault, v); store(K.phone, f);
      setVault(v); setFolder(f);
      await refresh(token, f);
      await flush(token, f);
    } catch (e) {
      if (e instanceof AuthError) lostToken(); else setError(String((e as Error).message ?? e));
    } finally { setBusy(false); setStatus(""); }
  };

  const add = (item: PhoneItem) => {
    const next = [...load<PhoneItem[]>(K.queue, []), item];
    store(K.queue, next);
    setQueue(next);
    void flush();
  };

  const forget = () => {
    const waiting = load<PhoneItem[]>(K.queue, []).length;
    const msg = waiting
      ? `Sign out and clear Many Produce from this phone? ${waiting} item${waiting > 1 ? "s" : ""} not sent yet will be deleted too.`
      : "Sign out and clear Many Produce from this phone?";
    if (!confirm(msg)) return;
    signOut();
    // Leave nothing behind on a shared or borrowed phone.
    for (const k of Object.values(K)) store(k, null);
    setToken(null); setVault(null); setFolder(null); setSnap(null); setQueue([]); setSent([]);
  };

  if (!configured()) {
    return (
      <Screen>
        <div className="m-card">
          <h2>Not set up yet</h2>
          <p>This copy of the phone page doesn't have Google sign-in settings. Whoever hosts it needs to follow <code>docs/phone-quick-add.md</code>.</p>
        </div>
      </Screen>
    );
  }

  if (!vault || !folder) {
    return (
      <Screen>
        <div className="m-card m-welcome">
          <h2>Add to Many Produce from your phone</h2>
          {hasPicker() ? (
            <ol>
              <li>On your computer, keep your Many Produce folder in Google Drive (with Google Drive for desktop).</li>
              <li>Here, sign in with the same Google account and choose that folder.</li>
            </ol>
          ) : (
            <ol>
              <li>On your computer, keep your Many Produce folder in Google Drive (with Google Drive for desktop).</li>
              <li>Here, sign in with the same Google account. The page makes a folder called <strong>{LOOSE_PHONE_DIR}</strong> in My Drive.</li>
              <li>Once, on your computer, move that folder into your Many Produce folder.</li>
            </ol>
          )}
          <p className="m-muted">This page can only see {hasPicker() ? "the folder you choose" : "its own folder"} and the files it adds. Nothing else in your Drive.</p>
          {!token ? (
            <button className="m-btn primary" disabled={busy} onClick={() => void doSignIn()}>Sign in with Google</button>
          ) : hasPicker() ? (
            <>
              <button className="m-btn primary" disabled={busy} onClick={() => void choose()}>Choose your Many Produce folder</button>
              <button className="m-btn" style={{ marginTop: 8, width: "100%" }} disabled={busy} onClick={() => void makeLoose()}>Can&apos;t choose it? Set up another way</button>
            </>
          ) : (
            <button className="m-btn primary" disabled={busy} onClick={() => void makeLoose()}>Set up in Google Drive</button>
          )}
          {status && <p className="m-muted" role="status">{status}</p>}
          {busy && <button className="m-link" onClick={() => { setBusy(false); setStatus(""); }}>Stuck? Start over</button>}
          {error && <p className="m-error">{error}</p>}
        </div>
      </Screen>
    );
  }

  return (
    <Screen
      bar={
        <>
          {queue.length > 0 && <span className="m-pill amber">{queue.length} waiting</span>}
          <button className="m-link" onClick={forget} title={`Connected to ${vault.name}`}>Sign out</button>
        </>
      }
    >
      {(!token || error) && (
        <div className="m-banner">
          <span>{error || "Signed out."} {queue.length ? `${queue.length} item${queue.length > 1 ? "s" : ""} will send once you're signed in.` : ""}</span>
          {!token && <button className="m-btn small" disabled={busy} onClick={() => void doSignIn()}>Sign in</button>}
        </div>
      )}
      {vault.loose && !snap && (
        <div className="m-note">
          <strong>One more step, on your computer:</strong> in Google Drive (in Finder or File Explorer, or at drive.google.com), move the folder <strong>{LOOSE_PHONE_DIR}</strong> from My Drive into your Many Produce folder. Then open Many Produce. You can add things here now; they&apos;ll be picked up once it&apos;s moved.
        </div>
      )}
      {!vault.loose && !snap && <p className="m-note">Open Many Produce on your computer once so this page gets your projects, categories and links. You can still add things now.</p>}
      <SyncLine snap={snap} sync={sync} onCheck={() => void refresh()} />

      <nav className="m-tabs" role="tablist">
        {(["add", "budget", "links", "todos"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {{ add: "Add", budget: "Budget", links: "Links", todos: "To-dos" }[t]}
          </button>
        ))}
      </nav>

      {tab === "add" && <MoneyForm snap={snap} onAdd={add} />}
      {tab === "budget" && <BudgetView snap={snap} />}
      {tab === "links" && <Links snap={snap} pending={queue} onAdd={add} />}
      {tab === "todos" && <Todos snap={snap} pending={[...queue, ...sent]} onAdd={add} />}

      {tab === "add" && (queue.length > 0 || sent.length > 0) && <Recent queue={queue} sent={sent} currency={snap?.currency} />}
    </Screen>
  );
}

function Screen({ children, bar }: { children: React.ReactNode; bar?: React.ReactNode }) {
  return (
    <div className="m-app">
      <header className="m-head">
        <img src="./icon.svg" alt="" width={26} height={26} />
        <strong>Many Produce</strong>
        <span className="m-spacer" />
        {bar}
      </header>
      <main className="m-main">{children}</main>
    </div>
  );
}

function MoneyForm({ snap, onAdd }: { snap: PhoneSnapshot | null; onAdd: (i: PhoneItem) => void }) {
  const last = load<Last>(K.last, { project: "", expenseSource: "", incomeSource: "" });
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const projects = snap?.projects ?? [];
  const [picked, setProject] = useState(last.project);
  // The project list can arrive after the form opens, so pick a real one when it does.
  const has = (slug: string | undefined) => !!slug && projects.some((p) => p.slug === slug);
  const project = has(picked) ? picked : has(snap?.last_project) ? snap!.last_project : projects[0]?.slug ?? "";
  const cats = (kind === "income" ? snap?.income_categories : snap?.expense_categories) ?? [];
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(todayISO());
  const [source, setSource] = useState(last.expenseSource);
  const [counterparty, setCounterparty] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState("");

  const switchKind = (k: "expense" | "income") => {
    setKind(k); setCategory("");
    setSource(k === "income" ? last.incomeSource : last.expenseSource);
  };
  const n = Number(amount.replace(/[^0-9.]/g, ""));
  const ok = n > 0;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    const item: PhoneMoney = {
      v: 1, id: uid(), created: new Date().toISOString(), kind, date, amount: n, description: description.trim(), project,
      category: category || cats[0] || "", source, counterparty: counterparty.trim(), notes: notes.trim(),
    };
    onAdd(item);
    store(K.last, { ...last, project, [kind === "income" ? "incomeSource" : "expenseSource"]: source });
    setSaved(`${kind === "income" ? "Income" : "Expense"} of ${fmtMoney(n, snap?.currency)} added`);
    setAmount(""); setDescription(""); setCounterparty(""); setNotes("");
    setTimeout(() => setSaved(""), 3000);
  };

  return (
    <form className="m-card m-form" onSubmit={submit}>
      <div className="m-seg" role="radiogroup" aria-label="Type">
        <button type="button" role="radio" aria-checked={kind === "expense"} className={kind === "expense" ? "on" : ""} onClick={() => switchKind("expense")}>Expense</button>
        <button type="button" role="radio" aria-checked={kind === "income"} className={kind === "income" ? "on in" : ""} onClick={() => switchKind("income")}>Income</button>
      </div>
      <label className="m-amount">
        <span>Amount</span>
        <input inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
      </label>
      <label><span>What for</span><input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={kind === "income" ? "Ticket sales, donation…" : "Props from the thrift store…"} /></label>
      <label><span>Project</span>
        <select value={project} onChange={(e) => setProject(e.target.value)}>
          {!projects.length && <option value="">Your current project</option>}
          {projects.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </label>
      <label><span>Category</span>
        {cats.length ? (
          <select value={category || cats[0]} onChange={(e) => setCategory(e.target.value)}>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
        ) : <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" />}
      </label>
      <div className="m-row">
        <label><span>Date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label><span>{kind === "income" ? "Landed in" : "Paid from"}</span>
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">—</option>
            {(snap?.money_sources ?? []).map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <label><span>{kind === "income" ? "From" : "Paid to"}</span><input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} /></label>
      <label><span>Notes</span><textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <button className={`m-btn primary big${kind === "income" ? " blue" : ""}`} disabled={!ok}>Add {kind}</button>
      <p className="m-saved" role="status">{saved}</p>
    </form>
  );
}

function Recent({ queue, sent, currency }: { queue: PhoneItem[]; sent: PhoneItem[]; currency?: string }) {
  const rows = [...queue.map((i) => ({ i, waiting: true })), ...sent.map((i) => ({ i, waiting: false }))].filter((x) => x.i.kind === "income" || x.i.kind === "expense").slice(0, 8);
  if (!rows.length) return null;
  return (
    <section className="m-card">
      <h3>Recently added</h3>
      <ul className="m-list">
        {rows.map(({ i, waiting }) => {
          const m = i as PhoneMoney;
          return (
            <li key={i.id}>
              <span className="m-grow">{m.description || (m.kind === "income" ? "Income" : "Expense")}<small>{fmtDate(m.date)} · {waiting ? "waiting to send" : "sent"}</small></span>
              <span className={m.kind === "income" ? "in" : ""}>{m.kind === "income" ? "+" : "−"}{fmtMoney(m.amount, currency)}</span>
            </li>
          );
        })}
      </ul>
      <p className="m-muted small">Sent items show up in Transactions the next time Many Produce is open on your computer.</p>
    </section>
  );
}

function Links({ snap, pending, onAdd }: { snap: PhoneSnapshot | null; pending: PhoneItem[]; onAdd: (i: PhoneItem) => void }) {
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const all = useMemo(() => [
    ...(snap?.links ?? []),
    ...pending.flatMap((p) => (p.kind === "link" ? [{ id: p.id, title: p.title, url: p.url, group: p.group, notes: p.notes }] : [])),
  ], [snap, pending]);
  const groups = groupLinks(filterLinks(all, q));
  return (
    <>
      <div className="m-toolbar">
        <input type="search" placeholder="Find a link" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a link" />
        <button className="m-btn" onClick={() => setAdding((a) => !a)}>{adding ? "Cancel" : "+ Link"}</button>
      </div>
      {adding && <LinkForm groups={[...new Set(all.map((l) => l.group).filter(Boolean))]} onAdd={(i) => { onAdd(i); setAdding(false); }} />}
      {!all.length && <p className="m-muted">No links yet. Links you keep on the Dashboard on your computer show up here.</p>}
      {groups.map((g) => (
        <section key={g.group || "_"} className="m-card">
          {g.group && <h3>{g.group}</h3>}
          <ul className="m-list links">
            {g.links.map((l) => {
              const href = safeUrl(l.url);
              return (
                <li key={l.id}>
                  <a href={href || undefined} target="_blank" rel="noopener noreferrer">
                    <span className="m-grow">{l.title || hostOf(l.url)}<small>{hostOf(l.url)}</small></span>
                    <span aria-hidden>↗</span>
                  </a>
                  {l.notes && <p className="m-notes">{l.notes}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

function LinkForm({ groups, onAdd }: { groups: string[]; onAdd: (i: PhoneItem) => void }) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [group, setGroup] = useState("");
  const [notes, setNotes] = useState("");
  return (
    <form className="m-card m-form" onSubmit={(e) => { e.preventDefault(); if (url.trim()) onAdd({ v: 1, id: uid(), created: new Date().toISOString(), kind: "link", title: title.trim(), url: url.trim(), group: group.trim(), notes: notes.trim() }); }}>
      <label><span>Address</span><input inputMode="url" autoCapitalize="none" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="canva.com/…" autoFocus /></label>
      <label><span>Name</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label><span>Group</span><input list="m-groups" value={group} onChange={(e) => setGroup(e.target.value)} /></label>
      <datalist id="m-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
      <label><span>Notes</span><textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <button className="m-btn primary" disabled={!url.trim()}>Add link</button>
    </form>
  );
}

function Todos({ snap, pending, onAdd }: { snap: PhoneSnapshot | null; pending: PhoneItem[]; onAdd: (i: PhoneItem) => void }) {
  const [text, setText] = useState("");
  const [due, setDue] = useState("");
  const projects = snap?.projects ?? [];
  const [project, setProject] = useState("");
  const ticked = new Set(pending.flatMap((p) => (p.kind === "done" ? [p.todo] : [])));
  const list = [
    ...(snap?.todos ?? []),
    ...pending.flatMap((p) => (p.kind === "todo" ? [{ id: `ph-${p.id}`, text: p.text, project: p.project, due: p.due }] : [])),
  ].filter((t, i, a) => a.findIndex((x) => x.id === t.id) === i);
  const name = (slug: string) => projects.find((p) => p.slug === slug)?.name;
  const tick = (id: string) => onAdd({ v: 1, id: uid(), created: new Date().toISOString(), kind: "done", todo: id, date: todayISO() });
  return (
    <>
      <form className="m-card m-form" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; onAdd({ v: 1, id: uid(), created: new Date().toISOString(), kind: "todo", text: text.trim(), project, due }); setText(""); setDue(""); }}>
        <label><span>New to-do or note</span><input value={text} onChange={(e) => setText(e.target.value)} placeholder="Call the venue about load-in" /></label>
        <div className="m-row">
          <label><span>Project</span>
            <select value={project} onChange={(e) => setProject(e.target.value)}>
              <option value="">General</option>
              {projects.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </label>
          <label><span>Due</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
        </div>
        <button className="m-btn primary" disabled={!text.trim()}>Add</button>
      </form>
      <section className="m-card">
        {list.length ? (
          <ul className="m-list todos">
            {list.map((t) => (
              <li key={t.id} className={ticked.has(t.id) ? "done" : ""}>
                <input type="checkbox" aria-label={`Done: ${t.text}`} checked={ticked.has(t.id)} disabled={ticked.has(t.id)} onChange={() => tick(t.id)} />
                <span className="m-grow">{t.text}<small>{[name(t.project), t.due && `due ${fmtDate(t.due)}`].filter(Boolean).join(" · ")}</small></span>
              </li>
            ))}
          </ul>
        ) : <p className="m-muted">Nothing on the list.</p>}
      </section>
    </>
  );
}

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

function Bar({ value, max, blue }: { value: number; max: number; blue?: boolean }) {
  const over = !blue && value > max + 0.005;
  const w = max > 0 ? Math.min(100, (value / max) * 100) : value > 0 ? 100 : 0;
  return (
    <div className="m-bar" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(max)}>
      <span className={blue ? "blue" : over ? "over" : ""} style={{ width: `${w}%` }} />
    </div>
  );
}

/** How the budget is doing: totals, then each line, for one project or all of them. */
function BudgetView({ snap }: { snap: PhoneSnapshot | null }) {
  const projects = snap?.projects ?? [];
  const budgets = snap?.budgets;
  const [slug, setSlug] = useState<string>(load<Last>(K.last, { project: "", expenseSource: "", incomeSource: "" }).project || snap?.last_project || "");
  if (!snap) return <p className="m-muted">Your budget shows up here once Many Produce has opened on your computer.</p>;
  if (!budgets) return <p className="m-note">To see budgets here, update Many Produce on your computer to the latest version and open it once.</p>;
  const money = (n: number) => fmtMoney(n, snap.currency);
  const picked = budgets.filter((b) => !slug || b.project === slug);
  const sum = (k: "total" | "paid" | "still_to_pay" | "income_raised" | "income_goal") => picked.reduce((a, b) => a + b[k], 0);
  const one: PhoneBudget | undefined = slug ? picked[0] : undefined;
  const name = (s: string) => projects.find((p) => p.slug === s)?.name ?? s;
  const total = sum("total"), paid = sum("paid"), still = sum("still_to_pay"), raised = sum("income_raised"), goal = sum("income_goal");
  const over = picked.flatMap((b) => b.expenses.filter((e) => e.paid > e.budgeted + 0.005).map((e) => ({ ...e, project: b.project })));
  return (
    <>
      <label className="m-select">
        <span className="sr-only">Project</span>
        <select value={slug} onChange={(e) => setSlug(e.target.value)}>
          <option value="">All projects</option>
          {projects.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </label>

      <section className="m-tiles">
        <div><small>Total budget</small><strong>{money(total)}</strong></div>
        <div><small>Paid so far</small><strong>{money(paid)}</strong><small>{pct(paid, total)}% of budget</small></div>
        <div><small>Still to pay</small><strong>{money(still)}</strong></div>
        <div><small>Income raised</small><strong className="in">{money(raised)}</strong><small>of {money(goal)}</small></div>
      </section>

      <section className="m-card">
        <div className="m-split"><span>Spent</span><span>{money(paid)} of {money(total)}</span></div>
        <Bar value={paid} max={total} />
        <div className="m-split" style={{ marginTop: 10 }}><span>Raised</span><span>{money(raised)} of {money(goal)}</span></div>
        <Bar value={raised} max={goal} blue />
        <p className={`m-gap ${goal - total < 0 ? "neg" : ""}`}>
          {goal - total < 0 ? `Income goal is ${money(total - goal)} short of the budget` : `Income goal covers the budget${goal - total > 0 ? ` with ${money(goal - total)} to spare` : ""}`}
        </p>
        {over.length > 0 && (
          <p className="m-warn">Over budget: {over.map((e) => `${e.item || e.category}${slug ? "" : ` (${name(e.project)})`} by ${money(e.paid - e.budgeted)}`).join("; ")}</p>
        )}
      </section>

      {(one ? [one] : picked).filter((b) => b.expenses.length || b.income.length).map((b) => (
        <div key={b.project} className="m-budget-project">
          {!one && <h2 className="m-proj">{name(b.project)}</h2>}
          {b.expenses.length > 0 && (
            <section className="m-card">
              <h3>Expenses</h3>
              <ul className="m-list m-lines">
                {b.expenses.map((e, i) => (
                  <li key={i}>
                    <div className="m-split"><span className="m-grow">{e.item || e.category}{e.item && e.item !== e.category && <small>{e.category}</small>}</span><span className={e.paid > e.budgeted + 0.005 ? "neg" : ""}>{money(e.paid)} <small>of {money(e.budgeted)}</small></span></div>
                    <Bar value={e.paid} max={e.budgeted} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {b.income.length > 0 && (
            <section className="m-card">
              <h3>Income</h3>
              <ul className="m-list m-lines">
                {b.income.map((e, i) => (
                  <li key={i}>
                    <div className="m-split"><span className="m-grow">{e.item}<small>{[e.in_kind ? "In-kind" : e.category, e.confidence, e.expected && `expected ${fmtDate(e.expected)}`].filter(Boolean).join(" · ")}</small></span><span className="in">{money(e.raised)} <small>of {money(e.goal)}</small></span></div>
                    <Bar value={e.raised} max={e.goal} blue />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ))}
      {!picked.some((b) => b.expenses.length || b.income.length) && <p className="m-muted">No budget lines yet. Add them in Money → Budget on your computer.</p>}
      <p className="m-muted small">As of {new Date(snap.updated).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}. Things added on this phone count once your computer has picked them up.</p>
    </>
  );
}

/** When the computer last sent projects, budgets and links, with a way to check again. */
function SyncLine({ snap, sync, onCheck }: { snap: PhoneSnapshot | null; sync: { checked: string; problem: string }; onCheck: () => void }) {
  const when = (iso: string) => new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <div className="m-sync">
      <span>
        {sync.problem
          ? <span className="m-error">Couldn&apos;t check: {sync.problem}</span>
          : snap ? <>Computer last updated this {when(snap.updated)}</> : sync.checked ? "Nothing from your computer yet" : "Checking…"}
      </span>
      <button className="m-link" onClick={onCheck}>Check again</button>
    </div>
  );
}
