"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { WifiOff } from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { exportActivitiesToCsv } from "@/lib/csv";
import {
  clearOfflineCache,
  readOfflineCache,
  writeOfflineCache,
} from "@/lib/offlineCache";
import type {
  Activity,
  ActivityType,
  Client,
  ClientInput,
  ClientStatus,
} from "@/lib/types";
import { LoginForm } from "./LoginForm";
import { BottomNav, type NavTab } from "./BottomNav";
import { ClientsScreen } from "./ClientsScreen";
import { HomeScreen } from "./HomeScreen";
import { PipelineScreen } from "./PipelineScreen";
import {
  VisualBoardsScreen,
  type ChartClientFilter,
} from "./VisualBoardsScreen";
import { ClientProfileScreen } from "./ClientProfileScreen";
import { ClientFormModal } from "./ClientFormModal";
import { CsvModal } from "./CsvModal";

interface PendingDelete {
  client: Client;
  timerId: ReturnType<typeof setTimeout>;
}

export function AppShell() {
  const [configured] = useState(() => isSupabaseConfigured());
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(configured);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false,
  );
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    if (typeof window === "undefined") return "system";
    const stored = window.localStorage.getItem("lcb_theme");
    return stored === "light" || stored === "dark" ? stored : "system";
  });

  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [clients, setClients] = useState<Client[]>([]);
  const [clientsLoading, setClientsLoading] = useState(false);
  const [clientsError, setClientsError] = useState<string | null>(null);

  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [activitiesByClient, setActivitiesByClient] = useState<
    Record<string, Activity[]>
  >({});
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [presetFilter, setPresetFilter] = useState<
    (ChartClientFilter & { key: number }) | null
  >(null);

  const [undoBanner, setUndoBanner] = useState<string | null>(null);
  const pendingDeleteRef = useRef<PendingDelete | null>(null);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) ?? null,
    [clients, selectedClientId],
  );

  const selectedActivities = useMemo(
    () => (selectedClientId ? (activitiesByClient[selectedClientId] ?? []) : []),
    [activitiesByClient, selectedClientId],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (theme === "light" || theme === "dark") {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  function toggleTheme() {
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const currentIsDark =
      theme === "dark" || (theme === "system" && prefersDark);
    const next = currentIsDark ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("lcb_theme", next);
  }

  const persistCache = useCallback(
    (nextClients: Client[], nextActivities: Record<string, Activity[]>) => {
      if (!session?.user?.id) return;
      writeOfflineCache({
        userId: session.user.id,
        clients: nextClients,
        activitiesByClient: nextActivities,
        savedAt: new Date().toISOString(),
      });
    },
    [session],
  );

  const loadClients = useCallback(async () => {
    const db = getSupabaseClient();
    if (!db || !session?.user?.id) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const cached = readOfflineCache(session.user.id);
      if (cached) {
        setClients(cached.clients);
        setActivitiesByClient(cached.activitiesByClient);
        setClientsError(null);
      } else {
        setClientsError("You are offline and no cached data is available.");
      }
      setClientsLoading(false);
      return;
    }

    setClientsLoading(true);
    setClientsError(null);
    const { data, error } = await db
      .from("clients")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      const cached = readOfflineCache(session.user.id);
      if (cached) {
        setClients(cached.clients);
        setActivitiesByClient(cached.activitiesByClient);
        setClientsError(null);
      } else {
        setClientsError(error.message);
      }
    } else {
      const nextClients = (data as Client[]) ?? [];
      setClients(nextClients);
      persistCache(nextClients, activitiesByClient);
    }
    setClientsLoading(false);
  }, [session, activitiesByClient, persistCache]);

  const loadActivities = useCallback(
    async (clientId: string) => {
      const db = getSupabaseClient();
      if (!db || !session?.user?.id) return;

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const cached = readOfflineCache(session.user.id);
        if (cached?.activitiesByClient[clientId]) {
          setActivitiesByClient(cached.activitiesByClient);
          setActivitiesError(null);
        }
        setActivitiesLoading(false);
        return;
      }

      setActivitiesLoading(true);
      setActivitiesError(null);
      const { data, error } = await db
        .from("activities")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });

      if (error) {
        setActivitiesError(error.message);
      } else {
        const nextList = (data as Activity[]) ?? [];
        setActivitiesByClient((prev) => {
          const updated = { ...prev, [clientId]: nextList };
          persistCache(clients, updated);
          return updated;
        });
      }
      setActivitiesLoading(false);
    },
    [session, clients, persistCache],
  );

  useEffect(() => {
    const db = getSupabaseClient();
    if (!db) return;

    let mounted = true;
    db.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
      if (!nextSession) {
        clearOfflineCache();
        setClients([]);
        setClientsError(null);
        setSelectedClientId(null);
        setActivitiesByClient({});
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const db = getSupabaseClient();
    if (!db || !session) return;

    let cancelled = false;
    const userId = session.user.id;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const cached = readOfflineCache(userId);
      if (cached) {
        queueMicrotask(() => {
          if (cancelled) return;
          setClients(cached.clients);
          setActivitiesByClient(cached.activitiesByClient);
          setClientsError(null);
          setClientsLoading(false);
        });
      }
      return;
    }

    void db
      .from("clients")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          const cached = readOfflineCache(userId);
          if (cached) {
            setClients(cached.clients);
            setActivitiesByClient(cached.activitiesByClient);
            setClientsError(null);
          } else {
            setClientsError(error.message);
          }
        } else {
          const nextClients = (data as Client[]) ?? [];
          const existingCache = readOfflineCache(userId);
          setClients(nextClients);
          setClientsError(null);
          writeOfflineCache({
            userId,
            clients: nextClients,
            activitiesByClient: existingCache?.activitiesByClient ?? {},
            savedAt: new Date().toISOString(),
          });
        }
        setClientsLoading(false);
      });

    const channel = db
      .channel("clients-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "clients" },
        () => {
          void loadClients();
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      db.removeChannel(channel);
    };
  }, [session, loadClients]);

  useEffect(() => {
    const db = getSupabaseClient();
    if (!db || !session || !selectedClientId) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return;
    }

    let cancelled = false;
    void db
      .from("activities")
      .select("*")
      .eq("client_id", selectedClientId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setActivitiesError(error.message);
        } else {
          const nextList = (data as Activity[]) ?? [];
          setActivitiesByClient((prev) => ({
            ...prev,
            [selectedClientId]: nextList,
          }));
          setActivitiesError(null);
        }
        setActivitiesLoading(false);
      });

    const channel = db
      .channel(`activities-${selectedClientId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "activities",
          filter: `client_id=eq.${selectedClientId}`,
        },
        () => {
          void loadActivities(selectedClientId);
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      db.removeChannel(channel);
    };
  }, [session, selectedClientId, loadActivities]);

  const flushPendingDelete = useCallback(async () => {
    const pending = pendingDeleteRef.current;
    if (!pending) return;
    clearTimeout(pending.timerId);
    pendingDeleteRef.current = null;
    setUndoBanner(null);

    const db = getSupabaseClient();
    if (!db) return;
    const { error } = await db
      .from("clients")
      .delete()
      .eq("id", pending.client.id);
    if (error) {
      setClientsError(`Could not delete client: ${error.message}`);
      void loadClients();
    }
  }, [loadClients]);

  useEffect(() => {
    return () => {
      if (pendingDeleteRef.current) {
        clearTimeout(pendingDeleteRef.current.timerId);
      }
    };
  }, []);

  async function handleSignIn(
    email: string,
    password: string,
  ): Promise<string | null> {
    const db = getSupabaseClient();
    if (!db) return "Supabase is not configured.";
    const { error } = await db.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  }

  async function handleSignOut() {
    await flushPendingDelete();
    clearOfflineCache();
    const db = getSupabaseClient();
    if (!db) return;
    await db.auth.signOut();
  }

  async function handleSaveClient(
    input: ClientInput,
    clientId?: string,
  ): Promise<string | null> {
    if (isOffline) return "You are offline. Changes are disabled.";
    const db = getSupabaseClient();
    if (!db) return "Supabase is not configured.";

    const prev = clientId ? clients.find((c) => c.id === clientId) : null;
    const { error } = clientId
      ? await db.from("clients").update(input).eq("id", clientId)
      : await db.from("clients").insert(input);

    if (error) return error.message;

    if (clientId && prev && prev.status !== input.status) {
      await db.from("activities").insert({
        client_id: clientId,
        type: "status",
        text: `Status changed from ${prev.status} to ${input.status}`,
      });
      if (selectedClientId === clientId) {
        void loadActivities(clientId);
      }
    }

    await loadClients();
    return null;
  }

  async function handleUpdateStatus(
    client: Client,
    nextStatus: ClientStatus,
  ): Promise<string | null> {
    if (isOffline) return "You are offline. Changes are disabled.";
    const db = getSupabaseClient();
    if (!db) return "Supabase is not configured.";

    const { error } = await db
      .from("clients")
      .update({ status: nextStatus })
      .eq("id", client.id);

    if (error) return error.message;

    await db.from("activities").insert({
      client_id: client.id,
      type: "status",
      text: `Status changed from ${client.status} to ${nextStatus}`,
    });

    await Promise.all([loadClients(), loadActivities(client.id)]);
    return null;
  }

  async function handleUpdateFollowUp(
    client: Client,
    nextDate: string | null,
  ): Promise<string | null> {
    if (isOffline) return "You are offline. Changes are disabled.";
    const db = getSupabaseClient();
    if (!db) return "Supabase is not configured.";

    const { error } = await db
      .from("clients")
      .update({ next_follow_up: nextDate })
      .eq("id", client.id);

    if (error) return error.message;
    await loadClients();
    return null;
  }

  async function handleAddActivity(
    clientId: string,
    type: Exclude<ActivityType, "status">,
    text: string,
  ): Promise<string | null> {
    if (isOffline) return "You are offline. Changes are disabled.";
    const db = getSupabaseClient();
    if (!db) return "Supabase is not configured.";

    const { error } = await db.from("activities").insert({
      client_id: clientId,
      type,
      text,
    });

    if (error) return error.message;
    await loadActivities(clientId);
    return null;
  }

  async function handleExportActivities(): Promise<string | null> {
    const db = getSupabaseClient();
    if (!db) return null;
    const { data, error } = await db
      .from("activities")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return null;
    const byId = new Map(clients.map((c) => [c.id, c]));
    return exportActivitiesToCsv((data as Activity[]) ?? [], byId);
  }

  async function handleImportClients(
    rows: ClientInput[],
  ): Promise<string | null> {
    if (isOffline) return "You are offline. Import is disabled.";
    const db = getSupabaseClient();
    if (!db) return "Supabase is not configured.";
    const { error } = await db.from("clients").insert(rows);
    if (error) return error.message;
    await loadClients();
    return null;
  }

  function handleDeleteWithUndo(target: Client) {
    if (isOffline) return;
    if (pendingDeleteRef.current) {
      void flushPendingDelete();
    }

    if (selectedClientId === target.id) {
      setSelectedClientId(null);
    }

    setClients((prev) => prev.filter((c) => c.id !== target.id));
    setUndoBanner(`Deleted ${target.name}`);

    const timerId = setTimeout(() => {
      void flushPendingDelete();
    }, 5000);

    pendingDeleteRef.current = { client: target, timerId };
  }

  function handleUndoDelete() {
    const pending = pendingDeleteRef.current;
    if (!pending) return;
    clearTimeout(pending.timerId);
    pendingDeleteRef.current = null;
    setUndoBanner(null);
    setClients((prev) => [pending.client, ...prev]);
  }

  function openAddModal() {
    if (isOffline) return;
    setEditingClient(null);
    setModalOpen(true);
  }

  function openEditModal(client: Client) {
    if (isOffline) return;
    setEditingClient(client);
    setModalOpen(true);
  }

  function openProfile(client: Client) {
    setActivitiesError(null);
    setActivitiesLoading(!isOffline);
    setSelectedClientId(client.id);
  }

  function handleTabSelect(tab: NavTab) {
    setSelectedClientId(null);
    setActiveTab(tab);
  }

  function handleSelectChartFilter(filter: ChartClientFilter) {
    setPresetFilter({ ...filter, key: Date.now() });
    setSelectedClientId(null);
    setActiveTab("clients");
  }

  if (!configured) {
    return (
      <main className="mx-auto max-w-[520px] p-4">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
          <h1 className="text-lg font-semibold">Supabase setup required</h1>
          <p className="mt-2 text-sm text-[var(--mute)]">
            Copy <code>.env.example</code> to <code>.env.local</code> and add
            your <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
          </p>
        </div>
      </main>
    );
  }

  if (authLoading) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[520px] items-center justify-center p-4">
        <p className="text-sm text-[var(--mute)]">Checking session...</p>
      </main>
    );
  }

  if (!session) {
    return <LoginForm onSignIn={handleSignIn} />;
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[520px] px-3.5">
      {isOffline && (
        <div
          role="status"
          className="-mx-3.5 flex items-center justify-center gap-2 bg-[var(--warn-bg)] px-3 py-1.5 text-xs font-medium text-[var(--warn-ink)]"
        >
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Offline — read-only cached view</span>
        </div>
      )}

      {selectedClient ? (
        <ClientProfileScreen
          client={selectedClient}
          activities={selectedActivities}
          activitiesLoading={activitiesLoading}
          activitiesError={activitiesError}
          isOffline={isOffline}
          onRetryActivities={() => void loadActivities(selectedClient.id)}
          onBack={() => setSelectedClientId(null)}
          onEdit={openEditModal}
          onDelete={handleDeleteWithUndo}
          onUpdateStatus={handleUpdateStatus}
          onUpdateFollowUp={handleUpdateFollowUp}
          onAddActivity={handleAddActivity}
        />
      ) : activeTab === "home" ? (
        <HomeScreen
          clients={clients}
          loading={clientsLoading}
          error={clientsError}
          theme={theme}
          onToggleTheme={toggleTheme}
          onRetry={loadClients}
          onSignOut={handleSignOut}
          onSelectClient={openProfile}
          onGoToClients={() => setActiveTab("clients")}
        />
      ) : activeTab === "boards" ? (
        <VisualBoardsScreen
          clients={clients}
          loading={clientsLoading}
          error={clientsError}
          onRetry={loadClients}
          onSignOut={handleSignOut}
          onSelectFilter={handleSelectChartFilter}
          onGoToClients={() => setActiveTab("clients")}
        />
      ) : activeTab === "pipeline" ? (
        <PipelineScreen
          clients={clients}
          loading={clientsLoading}
          error={clientsError}
          isOffline={isOffline}
          onRetry={loadClients}
          onSignOut={handleSignOut}
          onSelectClient={openProfile}
          onUpdateStatus={handleUpdateStatus}
          onGoToClients={() => setActiveTab("clients")}
        />
      ) : (
        <ClientsScreen
          key={presetFilter?.key ?? 0}
          clients={clients}
          loading={clientsLoading}
          error={clientsError}
          isOffline={isOffline}
          presetFilter={presetFilter}
          onClearPresetFilter={() => setPresetFilter(null)}
          onOpenCsv={() => setCsvOpen(true)}
          onRetry={loadClients}
          onSignOut={handleSignOut}
          onSelectClient={openProfile}
          onAddClient={openAddModal}
          onEditClient={openEditModal}
          onUpdateStatus={handleUpdateStatus}
        />
      )}

      {modalOpen && (
        <ClientFormModal
          client={editingClient}
          existingClients={clients}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveClient}
          onDelete={(target) => {
            setModalOpen(false);
            handleDeleteWithUndo(target);
          }}
        />
      )}

      {csvOpen && (
        <CsvModal
          clients={clients}
          isOffline={isOffline}
          onClose={() => setCsvOpen(false)}
          onExportActivities={handleExportActivities}
          onImportClients={handleImportClients}
        />
      )}

      {undoBanner && (
        <div
          role="status"
          className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] left-3.5 right-3.5 z-40 mx-auto flex max-w-[492px] items-center justify-between gap-3 rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm text-[var(--card)] shadow-lg"
        >
          <span className="truncate">{undoBanner}</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="min-h-[44px] shrink-0 px-2 font-semibold text-[var(--gold)]"
          >
            Undo
          </button>
        </div>
      )}

      <BottomNav activeTab={activeTab} onSelectTab={handleTabSelect} />
    </div>
  );
}
