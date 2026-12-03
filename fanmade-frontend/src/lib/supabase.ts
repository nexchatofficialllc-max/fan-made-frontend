// src/lib/supabase.ts — REAL — frontend holds NO keys, all through Worker proxy
import AsyncStorage from "@react-native-async-storage/async-storage";

const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";
export const supabaseUrl = WORKER;
export const supabasePublishableKey = "via-worker-proxy";

// --- Session stored locally, token from Worker ---
async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem("loopa_session_token");
}
async function setToken(t: string | null) {
  if (t) await AsyncStorage.setItem("loopa_session_token", t);
  else await AsyncStorage.removeItem("loopa_session_token");
}

// --- Auth via Worker — Worker holds real Supabase secret key ---
async function callAuth(path: string, body: any) {
  const res = await fetch(`${WORKER}/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) return { data: { user: null, session: null }, error: { message: data.error || data.message || "Auth failed" } };
  return { data, error: null };
}

const auth = {
  signUp: async ({ email, password }: { email: string; password: string }) => {
    const r: any = await callAuth("signup", { email, password });
    if (r.error) return { data: { user: null, session: null }, error: r.error };
    const user = r.data.user || r.data.session?.user || null;
    const session = r.data.session || null;
    if (session?.access_token) await setToken(session.access_token);
    if (user?.id) await AsyncStorage.setItem("loopa_uid", user.id);
    return { data: { user, session }, error: null };
  },
  signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
    const r: any = await callAuth("login", { email, password });
    if (r.error) return { data: { user: null, session: null }, error: r.error };
    const user = r.data.user || r.data.session?.user || null;
    const session = r.data.session || null;
    if (session?.access_token) await setToken(session.access_token);
    if (user?.id) await AsyncStorage.setItem("loopa_uid", user.id);
    return { data: { user, session }, error: null };
  },
  signInWithOAuth: async ({ provider, options }: { provider: string; options?: any }) => {
    // Returns Worker OAuth URL - Signup opens it in WebBrowser
    const redirectTo = options?.redirectTo || "loopa://auth-callback";
    const url = `${WORKER}/auth/${provider}?redirectTo=${encodeURIComponent(redirectTo)}`;
    return { data: { url, provider }, error: null };
  },
  getSession: async () => {
    const token = await getToken();
    const uid = await AsyncStorage.getItem("loopa_uid");
    const email = await AsyncStorage.getItem("loopa_email");
    if (!uid) return { data: { session: null }, error: null };
    return { data: { session: { user: { id: uid, email: email || "" }, access_token: token } }, error: null };
  },
  getUser: async () => {
    const s: any = await auth.getSession();
    return { data: { user: s.data.session?.user || null }, error: null };
  },
  signOut: async () => {
    await setToken(null);
    await AsyncStorage.removeItem("loopa_logged_in");
    return { error: null };
  },
};

// --- from() via Worker — chainable, like real Supabase ---
class QueryBuilder {
  table: string; action: string = "select"; payload: any = null;
  filters: any[] = []; orders: any[] = []; isSingle: boolean = false;
  constructor(table: string) { this.table = table; }
  select(_cols: string = "*") { this.action = "select"; return this; }
  insert(payload: any) { this.action = "insert"; this.payload = payload; return this; }
  update(payload: any) { this.action = "update"; this.payload = payload; return this; }
  delete() { this.action = "delete"; return this; }
  eq(col: string, val: any) { this.filters.push({ col, op: "eq", val }); return this; }
  neq(col: string, val: any) { this.filters.push({ col, op: "neq", val }); return this; }
  order(col: string, opts: any = {}) { this.orders.push({ col, ascending: opts.ascending !== false }); return this; }
  single() { this.isSingle = true; return this; }
  limit(_n: number) { return this; }
  async execute() {
    try {
      const token = await getToken();
      const res = await fetch(`${WORKER}/supabase/${this.table}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ action: this.action, payload: this.payload, filters: this.filters, orders: this.orders, single: this.isSingle }),
      });
      const d: any = await res.json().catch(() => ({}));
      if (!res.ok) return { data: this.isSingle ? null : [], error: { message: d.error || d.message || "Supabase proxy failed" } };
      const data = d.data ?? d.rows ?? d;
      if (this.isSingle) return { data: Array.isArray(data) ? data[0] || null : data, error: null };
      return { data: Array.isArray(data) ? data : data ? [data] : [], error: null };
    } catch (e: any) { return { data: this.isSingle ? null : [], error: { message: e?.message || "Network failed" } }; }
  }
  then(resolve: any, reject: any) { return this.execute().then(resolve, reject); }
  catch(reject: any) { return this.execute().catch(reject); }
}

export const supabase = {
  auth,
  from: (table: string) => new QueryBuilder(table),
};