import { reportCloudBoardFailure } from './cloud-monitoring.js';
import { createClient, type Session } from '@supabase/supabase-js';
import { useEffect, useState, type FormEvent } from 'react';
import { BoardRequestError, ConnectedBoard, input, primary, type BoardTransport, type View } from './StaffBoard';

function isBrowserKey(key: string): boolean {
  if (key.startsWith('sb_publishable_')) return true;
  try {
    // Lovable Classic projects may still issue legacy JWT-shaped public anon keys.
    const claims = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return claims.role === 'anon';
  } catch { return false; }
}

const url: string = import.meta.env.VITE_SUPABASE_URL ?? '';
const key: string = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
const authStorage = {
  // A mail link can open a new tab in the same profile. Share the temporary PKCE verifier,
  // but keep signed-in tokens tab-local. Let auth-js consume and remove the verifier.
  getItem: (name: string) => (name.endsWith('-code-verifier') ? localStorage : sessionStorage).getItem(name),
  setItem: (name: string, value: string) => (name.endsWith('-code-verifier') ? localStorage : sessionStorage).setItem(name, value),
  removeItem: (name: string) => (name.endsWith('-code-verifier') ? localStorage : sessionStorage).removeItem(name),
};
const cloud = url.startsWith('https://') && isBrowserKey(key) ? createClient(url, key, {
  auth: { flowType: 'pkce', storage: authStorage },
}) : null;

const request: BoardTransport = async (command, cancel) => {
  const deadline = AbortSignal.timeout(5000);
  const signal = cancel ? AbortSignal.any([cancel, deadline]) : deadline;
  const call = command
    ? cloud!.rpc('axe_staff_command_v1', { p_command: command })
    : cloud!.rpc('axe_staff_read_v1');
  const { data, error, status } = await call.abortSignal(signal);
  if (error) {
    reportCloudBoardFailure(status);
    if (status === 403) throw new BoardRequestError(403, 'This account does not have staff board access. Ask your venue admin.');
    if (status === 401) throw new BoardRequestError(401, 'This sign-in has expired. Sign out and sign in again.');
    if (status === 409) throw new BoardRequestError(409, 'The board changed or the action is unavailable. Check the latest lane status before retrying.');
    throw new BoardRequestError(status, 'The staff board is unavailable right now.');
  }
  return data as View;
};

export default function CloudStaffBoard() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!cloud) return;
    let active = true;
    // Broadcast events may come from another tab, whose session is not stored here.
    // Read local auth after the auth callback releases its lock.
    const { data } = cloud.auth.onAuthStateChange(() => {
      setTimeout(() => void cloud.auth.getSession().then(({ data: { session: next } }) => {
        if (!active) return;
        setSession(next);
        setChecking(false);
      }).catch(() => {
        if (!active) return;
        setSession(null);
        setChecking(false);
      }), 0);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cloud || busy) return;
    setBusy(true);
    setNotice('');
    try {
      await cloud.auth.signInWithOtp({ email: email.trim(), options: {
        shouldCreateUser: false, emailRedirectTo: new URL('/staff', location.origin).href,
      } });
      setNotice('If this address has a staff account, you’ll receive a link. Open it in the same browser.');
    } catch {
      setNotice('Could not request a link right now. Try again later.');
    } finally { setBusy(false); }
  }

  async function signOut() {
    if (!cloud) return;
    const { error } = await cloud.auth.signOut({ scope: 'local' });
    if (error) setNotice('Sign-out could not be confirmed. Close this browser tab.');
    else setNotice('Signed out.');
  }

  return <main className="min-h-screen bg-background px-4 py-6 sm:px-8">
    <div className="mx-auto max-w-6xl">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Axe Lane · Staff only</p>
      <h1 className="text-3xl font-black">Shared staff board</h1>
      <p className="mb-6 mt-2 max-w-2xl text-sm text-muted-foreground">Shares lane labels and timers only. Do not enter customer names into lane labels.</p>
      {notice && <p role="status" className="mb-4 text-sm">{notice}</p>}
      {!cloud ? <p role="alert">The staff board is not configured.</p> : checking ? <p>Checking sign-in…</p> :
        session ? <ConnectedBoard key={session.user.id} request={request} pollMs={10_000} disconnectLabel="Sign out" disconnect={() => void signOut()} /> :
          <form className="flex max-w-sm flex-col gap-3 rounded-xl border bg-card p-4" onSubmit={sendLink}>
            <label className="grid gap-2 text-sm font-semibold">Staff email
              <input type="email" autoComplete="email" className={input} value={email} onChange={e => setEmail(e.target.value)} required />
            </label>
            <button className={primary} disabled={busy || !email.trim()}>{busy ? 'Requesting…' : 'Email me a sign-in link'}</button>
            <p className="text-xs text-muted-foreground">Accounts are invite only. Ask your venue admin for access.</p>
          </form>}
    </div>
  </main>;
}
