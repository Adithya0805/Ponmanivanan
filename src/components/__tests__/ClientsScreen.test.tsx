import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClientsScreen } from "../ClientsScreen";
import { ClientFormModal } from "../ClientFormModal";
import type { Client } from "@/lib/types";

const mockClients: Client[] = [
  {
    id: "c1",
    owner: "u1",
    name: "Karthik Raja",
    loan_type: "Business",
    amount: 1250000,
    mobile: "9876543210",
    alt_contact: null,
    place: "Coimbatore",
    status: "Applied",
    status_changed_at: "2026-12-10T10:00:00Z",
    next_follow_up: null,
    notes: null,
    created_at: "2026-12-10T10:00:00Z",
  },
];

describe("ClientsScreen", () => {
  it("renders loading, error, and empty states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <ClientsScreen
        clients={[]}
        loading={true}
        error={null}
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectClient={vi.fn()}
        onAddClient={vi.fn()}
        onEditClient={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Loading clients")).toBeInTheDocument();

    rerender(
      <ClientsScreen
        clients={[]}
        loading={false}
        error="Network error"
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectClient={vi.fn()}
        onAddClient={vi.fn()}
        onEditClient={vi.fn()}
      />,
    );
    expect(screen.getByText("Could not load clients")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <ClientsScreen
        clients={[]}
        loading={false}
        error={null}
        onRetry={onRetry}
        onSignOut={vi.fn()}
        onSelectClient={vi.fn()}
        onAddClient={vi.fn()}
        onEditClient={vi.fn()}
      />,
    );
    expect(screen.getByText("No clients yet")).toBeInTheDocument();
  });

  it("renders clients in INR and opens profile on tap", () => {
    const onSelectClient = vi.fn();
    render(
      <ClientsScreen
        clients={mockClients}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onSignOut={vi.fn()}
        onSelectClient={onSelectClient}
        onAddClient={vi.fn()}
        onEditClient={vi.fn()}
      />,
    );

    expect(screen.getAllByText("₹12,50,000").length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByText("Karthik Raja"));
    expect(onSelectClient).toHaveBeenCalledWith(mockClients[0]);
  });

  it("warns on duplicate mobile numbers in ClientFormModal", () => {
    render(
      <ClientFormModal
        client={null}
        existingClients={mockClients}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />,
    );

    const mobileInput = screen.getByLabelText(/mobile \(10 digits\)/i);
    fireEvent.change(mobileInput, { target: { value: "9876543210" } });

    expect(screen.getByText(/duplicate mobile number/i)).toBeInTheDocument();
    expect(screen.getByText(/karthik raja/i)).toBeInTheDocument();
  });

  it("updates client status inline without opening edit modal", () => {
    const onUpdateStatus = vi.fn().mockResolvedValue(null);
    const onEditClient = vi.fn();
    render(
      <ClientsScreen
        clients={mockClients}
        loading={false}
        error={null}
        onRetry={vi.fn()}
        onSignOut={vi.fn()}
        onSelectClient={vi.fn()}
        onAddClient={vi.fn()}
        onEditClient={onEditClient}
        onUpdateStatus={onUpdateStatus}
      />,
    );

    const statusSelect = screen.getByLabelText("Status for Karthik Raja");
    fireEvent.change(statusSelect, { target: { value: "Approved" } });

    expect(onUpdateStatus).toHaveBeenCalledWith(mockClients[0], "Approved");
    expect(onEditClient).not.toHaveBeenCalled();
  });
});
