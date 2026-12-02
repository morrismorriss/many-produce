import { useEffect, useState } from "react";
import { PHONE_DIRS, PHONE_URL, SNAPSHOT_FILE, parseSnapshot } from "../lib/phone";
import { useApp } from "../store";
import { openExternal } from "../components/Support";

/** Settings card for the phone quick add page. */
export function PhoneSettings() {
  const { fs, syncPhone } = useApp();
  const [connected, setConnected] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    void (async () => {
      for (const dir of PHONE_DIRS) {
        const t = await fs.read(`${dir}/${SNAPSHOT_FILE}`);
        if (t !== null) return setConnected(parseSnapshot(t)?.updated ?? "");
      }
      setConnected(null);
    })();
  }, [fs]);
  return (
    <section className="card">
      <div className="card-head"><h2>Phone quick add</h2></div>
      <p className="small muted">
        Add income, expenses, links and to-dos from your phone&apos;s browser. Keep this vault in Google Drive (with Google Drive for desktop), open the page on your phone, sign in with Google and choose this folder. What you add shows up here a minute or so later.
      </p>
      <div className="toolbar">
        <button className="btn" onClick={() => void openExternal(PHONE_URL)}>Open the phone page</button>
        <button className="btn" onClick={() => { void navigator.clipboard?.writeText(PHONE_URL); }}>Copy link</button>
        {connected !== null && connected !== undefined && <button className="btn" onClick={() => void syncPhone()}>Check for phone items now</button>}
      </div>
      <p className="small muted">
        {connected === undefined ? "" : connected === null ? "No phone connected to this vault yet." : `A phone is connected to this vault.${connected ? ` Last updated ${new Date(connected).toLocaleString()}.` : ""}`}
      </p>
    </section>
  );
}
