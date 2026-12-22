import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PipelineScreen } from "../PipelineScreen";
import type { Client } from "@/lib/types";

const mockClients: Client[] = [
  {
    id: "p1",
    owner: "u1",
    name: "Anitha Raj",
    loan_type: "Home",
    amount: 1250000,
    mobile: "9876543210",
    alt_contact: null,
    place: "Erode",
    status: "Lead",
    status_changed_at: "2026-12-10T10:00:00Z",
    next_follow_up: null,
    notes: null,
    created_at: "2026-12-10T10:00:00Z",
  },
];

describe("PipelineScreen", () => {
  it("renders loading, error, and empty states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <PipelineScreen
        clients={[]}
        loading={true}
        error={null}
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectClient={vi.fn()}
        onUpdateStatus={vi.fn().mockResolvedValue(null)}
        onGoToClients={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Loading pipeline")).toBeInTheDocument();

    rerender(
      <PipelineScreen
        clients={[]}
        loading={false}
        error="Offline"
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectClient={vi.fn()}
        onUpdateStatus={vi.fn().mockResolvedValue(null)}
        onGoToClients={vi.fn()}
      />,
    );
    expect(screen.getByText("Could not load pipeline")).toBeInTheDocument();

    rerender(
      <PipelineScreen
        clients={[]}
        loading={false}
        error={null}
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectClient={vi.fn()}
        onUpdateStatus={vi.fn().mockResolvedValue(null)}
        onGoToClients={vi.fn()}
      />,
    );
    expect(screen.getByText("No clients in pipeline")).toBeInTheDocument();
  });

  it("displays column count/total and moves a client via Move to menu", () => {
    const onUpdateStatus = vi.fn().mockResolvedValue(null);
    const onSelectClient = vi.fn();

    render(
      <PipelineScreen
        clients={mockClients}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onSignOut={vi.fn()}
        onSelectClient={onSelectClient}
        onUpdateStatus={onUpdateStatus}
        onGoToClients={vi.fn()}
      />,
    );

    expect(screen.getAllByText("₹12,50,000").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("tab", { name: "Lead (1)" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /move to/i }));
    expect(screen.getByText("Move Anitha Raj")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Approved" }));
    expect(onUpdateStatus).toHaveBeenCalledWith(mockClients[0], "Approved");
  });
});
