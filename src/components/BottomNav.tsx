"use client";

import { BarChart3, Home, Kanban, Users } from "lucide-react";

export type NavTab = "home" | "boards" | "pipeline" | "clients";

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: typeof Home }[] = [
  { id: "home", label: "Home", Icon: Home },
  { id: "boards", label: "Boards", Icon: BarChart3 },
  { id: "pipeline", label: "Pipeline", Icon: Kanban },
  { id: "clients", label: "Clients", Icon: Users },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--line)] bg-[var(--card)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-[520px] grid-cols-4">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "text-[var(--brand)]"
                  : "text-[var(--mute)] hover:text-[var(--ink)]"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
