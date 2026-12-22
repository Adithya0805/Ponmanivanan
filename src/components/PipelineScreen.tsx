"use client";

import { useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { ArrowRightLeft, GripVertical, LogOut, RefreshCw, X } from "lucide-react";
import { CLIENT_STATUSES, type Client, type ClientStatus } from "@/lib/types";
import { formatINR } from "@/lib/format";

interface PipelineScreenProps {
  clients: Client[];
  loading: boolean;
  error: string | null;
  isOffline?: boolean;
  onRetry: () => void;
  onSignOut: () => void;
  onSelectClient: (client: Client) => void;
  onUpdateStatus: (client: Client, nextStatus: ClientStatus) => Promise<string | null>;
  onGoToClients: () => void;
}

export function PipelineScreen({
  clients,
  loading,
  error,
  isOffline = false,
  onRetry,
  onSignOut,
  onSelectClient,
  onUpdateStatus,
  onGoToClients,
}: PipelineScreenProps) {
  const [activeStatus, setActiveStatus] = useState<ClientStatus>("Lead");
  const [draggingClient, setDraggingClient] = useState<Client | null>(null);
  const [moveMenuClient, setMoveMenuClient] = useState<Client | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const colRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const sensors = useSensors(
    useSensor(TouchSensor, {
      activationConstraint: { delay: 300, tolerance: 8 },
    }),
    useSensor(MouseSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
  );

  const grouped = useMemo(() => {
    const map: Record<ClientStatus, { items: Client[]; total: number }> = {
      Lead: { items: [], total: 0 },
      Documents: { items: [], total: 0 },
      Applied: { items: [], total: 0 },
      Approved: { items: [], total: 0 },
      Disbursed: { items: [], total: 0 },
      Rejected: { items: [], total: 0 },
    };
    for (const c of clients) {
      const bucket = map[c.status] ?? map.Lead;
      bucket.items.push(c);
      bucket.total += Number(c.amount || 0);
    }
    return map;
  }, [clients]);

  function scrollToStatus(status: ClientStatus) {
    setActiveStatus(status);
    const el = colRefs.current[status];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }

  function handleTrackScroll() {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    const next = CLIENT_STATUSES[index];
    if (next && next !== activeStatus) {
      setActiveStatus(next);
    }
  }

  async function moveClient(client: Client, nextStatus: ClientStatus) {
    if (client.status === nextStatus) return;
    setMoveError(null);
    setMoving(true);
    try {
      const err = await onUpdateStatus(client, nextStatus);
      if (err) {
        setMoveError(err);
      }
    } finally {
      setMoving(false);
    }
  }

  function handleDragStart(event: DragStartEvent) {
    const client = event.active.data.current?.client as Client | undefined;
    if (client) setDraggingClient(client);
  }

  function handleDragEnd(event: DragEndEvent) {
    setDraggingClient(null);
    if (isOffline) return;
    const client = event.active.data.current?.client as Client | undefined;
    const overId = event.over?.id ? String(event.over.id) : null;
    if (!client || !overId) return;

    const targetStatus = (
      overId.startsWith("col-") ? overId.slice(4) : overId
    ) as ClientStatus;
    if (CLIENT_STATUSES.includes(targetStatus)) {
      void moveClient(client, targetStatus);
    }
  }

  return (
    <div className="pb-24">
      <header className="-mx-3.5 mb-3 border-b-4 border-[var(--gold)] bg-[var(--brand)] px-4 pb-4 pt-[calc(14px+env(safe-area-inset-top))] text-[var(--on-brand)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold">Pipeline Board</h1>
            <p className="text-sm opacity-90">
              Swipe columns · Long-press or Move to
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-white/30 bg-black/15 px-3 py-2 text-sm font-medium text-[var(--on-brand)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {moveError && (
        <p
          role="alert"
          className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
        >
          {moveError}
        </p>
      )}

      {loading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading pipeline">
          <div className="h-11 animate-pulse rounded-xl border border-[var(--line)] bg-[var(--card)]" />
          <div className="h-40 animate-pulse rounded-xl border border-[var(--line)] bg-[var(--card)]" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-100"
        >
          <p className="font-medium">Could not load pipeline</p>
          <p className="mt-1 opacity-90">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[var(--brand)] px-4 py-2 font-medium text-[var(--on-brand)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : clients.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-6 text-center">
          <p className="text-base font-medium text-[var(--ink)]">
            No clients in pipeline
          </p>
          <p className="mt-1 text-sm text-[var(--mute)]">
            Add clients first to track them across stages.
          </p>
          <button
            type="button"
            onClick={onGoToClients}
            className="mt-4 min-h-[44px] rounded-[10px] bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-[var(--on-brand)]"
          >
            Go to Clients
          </button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setDraggingClient(null)}
        >
          <div
            role="tablist"
            aria-label="Pipeline stages"
            className="mb-3 flex gap-1.5 overflow-x-auto pb-1"
          >
            {CLIENT_STATUSES.map((status) => (
              <StageDropPill
                key={status}
                status={status}
                count={grouped[status].items.length}
                active={activeStatus === status}
                onSelect={() => scrollToStatus(status)}
              />
            ))}
          </div>

          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2"
          >
            {CLIENT_STATUSES.map((status) => {
              const bucket = grouped[status];
              return (
                <PipelineColumn
                  key={status}
                  status={status}
                  clients={bucket.items}
                  total={bucket.total}
                  isOffline={isOffline}
                  columnRef={(el) => {
                    colRefs.current[status] = el;
                  }}
                  onSelectClient={onSelectClient}
                  onOpenMoveMenu={(client) => setMoveMenuClient(client)}
                />
              );
            })}
          </div>

          <DragOverlay>
            {draggingClient ? (
              <div className="w-[300px] rounded-xl border-2 border-[var(--brand)] bg-[var(--card)] p-3.5 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div className="truncate text-base font-semibold text-[var(--ink)]">
                    {draggingClient.name}
                  </div>
                  <div className="shrink-0 text-sm font-bold tabular-nums text-[var(--ink)]">
                    {formatINR(draggingClient.amount)}
                  </div>
                </div>
                <div className="text-xs text-[var(--mute)]">
                  Drop on a stage pill above to move
                </div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {moveMenuClient && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="move-menu-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
        >
          <div className="w-full max-w-[520px] rounded-t-2xl border border-[var(--line)] bg-[var(--card)] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 id="move-menu-title" className="text-base font-semibold">
                  Move {moveMenuClient.name}
                </h2>
                <p className="text-xs text-[var(--mute)]">
                  Current stage: {moveMenuClient.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoveMenuClient(null)}
                aria-label="Close move menu"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--line)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CLIENT_STATUSES.map((targetStatus) => {
                const isCurrent = moveMenuClient.status === targetStatus;
                return (
                  <button
                    key={targetStatus}
                    type="button"
                    disabled={isCurrent || moving}
                    onClick={() => {
                      const target = moveMenuClient;
                      setMoveMenuClient(null);
                      void moveClient(target, targetStatus);
                    }}
                    className={`min-h-[46px] rounded-[10px] border px-3 text-sm font-medium ${
                      isCurrent
                        ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)] opacity-60"
                        : "border-[var(--line)] bg-[var(--card)] text-[var(--ink)]"
                    }`}
                  >
                    {targetStatus}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StageDropPill({
  status,
  count,
  active,
  onSelect,
}: {
  status: ClientStatus;
  count: number;
  active: boolean;
  onSelect: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <button
      ref={setNodeRef}
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onSelect}
      className={`min-h-[44px] shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
        isOver
          ? "border-[var(--gold)] bg-[var(--gold)] text-black"
          : active
            ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]"
            : "border-[var(--line)] bg-[var(--card)] text-[var(--ink)]"
      }`}
    >
      {status} ({count})
    </button>
  );
}

function PipelineColumn({
  status,
  clients,
  total,
  isOffline,
  columnRef,
  onSelectClient,
  onOpenMoveMenu,
}: {
  status: ClientStatus;
  clients: Client[];
  total: number;
  isOffline: boolean;
  columnRef: (el: HTMLDivElement | null) => void;
  onSelectClient: (client: Client) => void;
  onOpenMoveMenu: (client: Client) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${status}` });

  return (
    <section
      ref={(el) => {
        setNodeRef(el);
        columnRef(el as HTMLDivElement | null);
      }}
      aria-label={`${status} column`}
      className={`w-full shrink-0 snap-center rounded-xl border p-3 transition-colors ${
        isOver
          ? "border-[var(--brand)] bg-[var(--card)]"
          : "border-[var(--line)] bg-[var(--card)]"
      }`}
    >
      <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-[var(--line)] pb-2">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          {status}{" "}
          <span className="text-sm font-normal text-[var(--mute)]">
            ({clients.length})
          </span>
        </h2>
        <span className="text-sm font-bold tabular-nums text-[var(--brand)]">
          {formatINR(total)}
        </span>
      </div>

      {clients.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--mute)]">
          No clients in {status}
        </p>
      ) : (
        <div className="space-y-2.5">
          {clients.map((c) => (
            <DraggablePipelineCard
              key={c.id}
              client={c}
              isOffline={isOffline}
              onSelect={() => onSelectClient(c)}
              onOpenMoveMenu={() => onOpenMoveMenu(c)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function DraggablePipelineCard({
  client,
  isOffline,
  onSelect,
  onOpenMoveMenu,
}: {
  client: Client;
  isOffline: boolean;
  onSelect: () => void;
  onOpenMoveMenu: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: client.id,
    data: { client },
  });

  return (
    <article
      ref={setNodeRef}
      style={{ opacity: isDragging ? 0.4 : 1 }}
      className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3"
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-label={`Drag ${client.name}`}
          {...listeners}
          {...attributes}
          className="flex min-h-[44px] min-w-[36px] shrink-0 cursor-grab items-center justify-center rounded-lg text-[var(--mute)] active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onSelect}
          className="min-h-[44px] min-w-0 flex-1 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="truncate text-sm font-semibold text-[var(--ink)]">
              {client.name}
            </div>
            <div className="shrink-0 text-sm font-bold tabular-nums text-[var(--ink)]">
              {formatINR(client.amount)}
            </div>
          </div>
          <div className="text-xs text-[var(--mute)]">
            {client.loan_type} · {client.place}
          </div>
          {client.next_follow_up && (
            <div className="mt-0.5 text-xs text-[var(--mute)]">
              Follow-up: {client.next_follow_up}
            </div>
          )}
        </button>
      </div>

      <div className="mt-2 flex justify-end">
        <button
          type="button"
          disabled={isOffline}
          onClick={onOpenMoveMenu}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 text-xs font-medium text-[var(--ink)] disabled:opacity-50"
        >
          <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Move to</span>
        </button>
      </div>
    </article>
  );
}
