"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Calendar,
  MessageCircle,
  Pencil,
  Phone,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  CLIENT_STATUSES,
  type Activity,
  type ActivityType,
  type Client,
  type ClientStatus,
} from "@/lib/types";
import { formatINR } from "@/lib/format";

interface ClientProfileScreenProps {
  client: Client;
  activities: Activity[];
  activitiesLoading: boolean;
  activitiesError: string | null;
  isOffline?: boolean;
  onRetryActivities: () => void;
  onBack: () => void;
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => void;
  onUpdateStatus: (client: Client, nextStatus: ClientStatus) => Promise<string | null>;
  onUpdateFollowUp: (client: Client, nextDate: string | null) => Promise<string | null>;
  onAddActivity: (
    clientId: string,
    type: Exclude<ActivityType, "status">,
    text: string,
  ) => Promise<string | null>;
}

const ACTIVITY_LABELS: Record<ActivityType, string> = {
  call: "Call",
  visit: "Visit",
  note: "Note",
  status: "Status",
};

export function ClientProfileScreen({
  client,
  activities,
  activitiesLoading,
  activitiesError,
  isOffline = false,
  onRetryActivities,
  onBack,
  onEdit,
  onDelete,
  onUpdateStatus,
  onUpdateFollowUp,
  onAddActivity,
}: ClientProfileScreenProps) {
  const [activityType, setActivityType] =
    useState<Exclude<ActivityType, "status">>("call");
  const [activityText, setActivityText] = useState("");
  const [submittingActivity, setSubmittingActivity] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingField, setSavingField] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  function openDatePicker() {
    const input = dateInputRef.current;
    if (!input || input.disabled) return;
    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
      } catch {
        input.focus();
      }
    } else {
      input.focus();
    }
  }

  async function handleStatusChange(nextStatus: ClientStatus) {
    if (nextStatus === client.status) return;
    setActionError(null);
    setSavingField(true);
    try {
      const err = await onUpdateStatus(client, nextStatus);
      if (err) setActionError(err);
    } finally {
      setSavingField(false);
    }
  }

  async function handleFollowUpChange(value: string) {
    setActionError(null);
    setSavingField(true);
    try {
      const err = await onUpdateFollowUp(client, value || null);
      if (err) setActionError(err);
    } finally {
      setSavingField(false);
    }
  }

  async function handleActivitySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = activityText.trim();
    if (!trimmed) return;
    setActionError(null);
    setSubmittingActivity(true);
    try {
      const err = await onAddActivity(client.id, activityType, trimmed);
      if (err) {
        setActionError(err);
      } else {
        setActivityText("");
      }
    } finally {
      setSubmittingActivity(false);
    }
  }

  return (
    <div className="pb-24">
      <header className="-mx-3.5 mb-3 border-b-4 border-[var(--gold)] bg-[var(--brand)] px-3 pb-3.5 pt-[calc(12px+env(safe-area-inset-top))] text-[var(--on-brand)]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-1 rounded-[10px] px-2 text-sm font-medium text-[var(--on-brand)]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <button
            type="button"
            disabled={isOffline}
            onClick={() => onEdit(client)}
            className="flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-white/30 bg-black/15 px-3 text-sm font-medium text-[var(--on-brand)] disabled:opacity-50"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span>Edit</span>
          </button>
        </div>

        <div className="mt-2 px-1">
          <h1 className="truncate text-xl font-bold">{client.name}</h1>
          <div className="mt-0.5 text-2xl font-bold tabular-nums">
            {formatINR(client.amount)}
          </div>
          <p className="text-sm opacity-90">
            {client.loan_type} loan · {client.place}
          </p>
        </div>
      </header>

      {actionError && (
        <p
          role="alert"
          className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
        >
          {actionError}
        </p>
      )}

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={`tel:${client.mobile}`}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] bg-[var(--brand)] px-3 text-base font-semibold text-[var(--on-brand)]"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Call</span>
          </a>
          <a
            href={`https://wa.me/91${client.mobile}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 text-base font-semibold text-[var(--ink)]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>

        <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5 space-y-3">
          <div className="text-sm">
            <div className="text-xs font-medium text-[var(--mute)]">
              Mobile
            </div>
            <div className="font-medium text-[var(--ink)]">
              {client.mobile}
              {client.alt_contact ? ` (Alt: ${client.alt_contact})` : ""}
            </div>
          </div>

          {client.notes && (
            <div className="text-sm">
              <div className="text-xs font-medium text-[var(--mute)]">
                Notes
              </div>
              <div className="whitespace-pre-wrap text-[var(--ink)]">
                {client.notes}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div>
              <label
                htmlFor="profile-status"
                className="mb-1 block text-xs font-medium text-[var(--mute)]"
              >
                Status
              </label>
              <select
                id="profile-status"
                disabled={savingField || isOffline}
                value={client.status}
                onChange={(e) =>
                  void handleStatusChange(e.target.value as ClientStatus)
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2.5 text-sm font-medium text-[var(--ink)]"
              >
                {CLIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-followup"
                className="mb-1 flex items-center gap-1 text-xs font-medium text-[var(--mute)]"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Next follow-up</span>
              </label>
              <div className="flex gap-1.5">
                <div className="relative flex min-w-0 flex-1 items-center">
                  <input
                    ref={dateInputRef}
                    id="profile-followup"
                    type="date"
                    disabled={savingField || isOffline}
                    value={client.next_follow_up ?? ""}
                    onChange={(e) => void handleFollowUpChange(e.target.value)}
                    onClick={openDatePicker}
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] pl-2 pr-9 text-sm text-[var(--ink)]"
                  />
                  <button
                    type="button"
                    disabled={savingField || isOffline}
                    onClick={openDatePicker}
                    aria-label="Open calendar picker"
                    className="absolute right-0.5 flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--brand)] disabled:opacity-50"
                  >
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {client.next_follow_up && (
                  <button
                    type="button"
                    disabled={savingField}
                    onClick={() => void handleFollowUpChange("")}
                    aria-label="Clear follow-up date"
                    className="min-h-[44px] rounded-[10px] border border-[var(--line)] px-2.5 text-xs font-medium text-[var(--mute)]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
          <h2 className="mb-2.5 text-sm font-semibold text-[var(--ink)]">
            Activity timeline
          </h2>

          <form onSubmit={handleActivitySubmit} className="mb-4 space-y-2">
            <div className="flex gap-2">
              <select
                aria-label="Activity type"
                value={activityType}
                onChange={(e) =>
                  setActivityType(
                    e.target.value as Exclude<ActivityType, "status">,
                  )
                }
                className="min-h-[46px] rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2.5 text-sm font-medium text-[var(--ink)]"
              >
                <option value="call">Call</option>
                <option value="visit">Visit</option>
                <option value="note">Note</option>
              </select>

              <input
                type="text"
                aria-label="Activity note"
                required
                value={activityText}
                onChange={(e) => setActivityText(e.target.value)}
                placeholder="Log call, visit, or note..."
                className="min-h-[46px] min-w-0 flex-1 rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 text-base text-[var(--ink)]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingActivity || isOffline}
              className="min-h-[46px] w-full rounded-[10px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--on-brand)] disabled:opacity-60"
            >
              {submittingActivity ? "Saving..." : "Add activity"}
            </button>
          </form>

          {activitiesLoading ? (
            <div
              className="space-y-2"
              aria-busy="true"
              aria-label="Loading activities"
            >
              <div className="h-14 animate-pulse rounded-lg border border-[var(--line)]" />
              <div className="h-14 animate-pulse rounded-lg border border-[var(--line)]" />
            </div>
          ) : activitiesError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-100"
            >
              <p>Could not load activities: {activitiesError}</p>
              <button
                type="button"
                onClick={onRetryActivities}
                className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--brand)] px-3 text-sm font-medium text-[var(--on-brand)]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : activities.length === 0 ? (
            <p className="text-sm text-[var(--mute)]">
              No activities logged yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {activities.map((a) => (
                <li
                  key={a.id}
                  className="rounded-lg border border-[var(--line)] p-2.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block rounded-full border border-[var(--line)] px-2 py-0.5 text-xs font-medium text-[var(--ink)]">
                      {ACTIVITY_LABELS[a.type]}
                    </span>
                    <time
                      dateTime={a.created_at}
                      className="text-xs text-[var(--mute)]"
                    >
                      {new Date(a.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                  </div>
                  <p className="mt-1.5 text-[var(--ink)]">{a.text}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <button
          type="button"
          disabled={isOffline}
          onClick={() => onDelete(client)}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] border border-red-300 bg-[var(--card)] px-4 text-sm font-medium text-[var(--danger)] disabled:opacity-50 dark:border-red-900"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Delete client</span>
        </button>
      </div>
    </div>
  );
}
