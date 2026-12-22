import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HomeScreen } from "../HomeScreen";
import { ClientProfileScreen } from "../ClientProfileScreen";
import type { Activity, Client } from "@/lib/types";
import { getLocalDateISO } from "@/lib/metrics";

const today = getLocalDateISO();

const sampleClient: Client = {
  id: "c1",
  owner: "u1",
  name: "Suresh Babu",
  loan_type: "Home",
  amount: 1500000,
  mobile: "9876501234",
  alt_contact: "9876500000",
  place: "Salem",
  status: "Documents",
  status_changed_at: "2026-12-10T10:00:00Z",
  next_follow_up: today,
  notes: "Check salary slips",
  created_at: "2026-12-01T10:00:00Z",
};

const sampleActivities: Activity[] = [
  {
    id: "a1",
    client_id: "c1",
    owner: "u1",
    type: "call",
    text: "Spoke about income proof",
    created_at: "2026-12-20T11:30:00Z",
  },
];

describe("HomeScreen", () => {
  it("shows summary metrics and due today follow-up", () => {
    const onSelectClient = vi.fn();
    render(
      <HomeScreen
        clients={[sampleClient]}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onSignOut={vi.fn()}
        onSelectClient={onSelectClient}
        onGoToClients={vi.fn()}
      />,
    );

    expect(screen.getByText("₹15,00,000")).toBeInTheDocument();
    expect(screen.getByText("Due today (1)")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Suresh Babu"));
    expect(onSelectClient).toHaveBeenCalledWith(sampleClient);
  });
});

describe("ClientProfileScreen", () => {
  it("renders profile details, Call/WhatsApp links, and activity timeline", () => {
    const onAddActivity = vi.fn().mockResolvedValue(null);
    const onUpdateFollowUp = vi.fn().mockResolvedValue(null);

    render(
      <ClientProfileScreen
        client={sampleClient}
        activities={sampleActivities}
        activitiesLoading={false}
        activitiesError={null}
        onRetryActivities={vi.fn()}
        onBack={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onUpdateStatus={vi.fn().mockResolvedValue(null)}
        onUpdateFollowUp={onUpdateFollowUp}
        onAddActivity={onAddActivity}
      />,
    );

    expect(screen.getByText("Suresh Babu")).toBeInTheDocument();
    expect(screen.getByText("₹15,00,000")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /call/i })).toHaveAttribute(
      "href",
      "tel:9876501234",
    );
    expect(screen.getByRole("link", { name: /whatsapp/i })).toHaveAttribute(
      "href",
      "https://wa.me/919876501234",
    );
    expect(screen.getByText("Spoke about income proof")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/activity note/i), {
      target: { value: "Visited shop" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add activity/i }));
    expect(onAddActivity).toHaveBeenCalledWith("c1", "call", "Visited shop");
  });
});
