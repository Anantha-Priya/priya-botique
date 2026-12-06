"use client";

import { useRef, useState, type FormEvent } from "react";
import { Home, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { addressSchema } from "@/lib/auth-validation";

export interface CustomerAddress {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export function AddressManager({
  initialAddresses,
  migrationPending = false,
}: {
  initialAddresses: CustomerAddress[];
  migrationPending?: boolean;
}) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [editing, setEditing] = useState<CustomerAddress | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (migrationPending) {
      setError("Address storage is not enabled until the customer-address migration is applied.");
      return;
    }
    setError("");
    setMessage("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const values = addressSchema.parse({
        fullName: String(form.get("fullName") ?? ""),
        phone: String(form.get("phone") ?? ""),
        line1: String(form.get("line1") ?? ""),
        line2: String(form.get("line2") ?? ""),
        city: String(form.get("city") ?? ""),
        state: String(form.get("state") ?? ""),
        postalCode: String(form.get("postalCode") ?? ""),
        country: String(form.get("country") ?? "India"),
        isDefault: form.get("isDefault") === "on",
      });
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Please sign in again.");

      if (values.isDefault) {
        const { error: clearError } = await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", userData.user.id)
          .eq("is_default", true);
        if (clearError) throw clearError;
      }

      const row = {
        user_id: userData.user.id,
        full_name: values.fullName,
        phone: values.phone,
        line1: values.line1,
        line2: values.line2 || null,
        city: values.city,
        state: values.state,
        postal_code: values.postalCode,
        country: values.country,
        is_default: values.isDefault,
      };

      if (editing) {
        const { data, error: saveError } = await supabase
          .from("addresses")
          .update(row)
          .eq("id", editing.id)
          .eq("user_id", userData.user.id)
          .select()
          .single();
        if (saveError) throw saveError;
        setAddresses((current) =>
          current.map((address) => (address.id === editing.id ? data : address)).map((address) => ({
            ...address,
            is_default: values.isDefault ? address.id === editing.id : address.is_default,
          })),
        );
      } else {
        const { data, error: saveError } = await supabase
          .from("addresses")
          .insert(row)
          .select()
          .single();
        if (saveError) throw saveError;
        setAddresses((current) => [
          data,
          ...current.map((address) =>
            values.isDefault ? { ...address, is_default: false } : address,
          ),
        ]);
      }
      const wasEditing = Boolean(editing);
      setEditing(null);
      setMessage(wasEditing ? "Address updated." : "Address saved.");
      setIsModalOpen(false);
      formRef.current?.reset();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save address.");
    } finally {
      setPending(false);
    }
  }

  async function removeAddress(address: CustomerAddress) {
    if (migrationPending) return;
    setPending(true);
    setError("");
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("addresses")
      .delete()
      .eq("id", address.id);
    if (deleteError) {
      setError(deleteError.message);
    } else {
      setAddresses((current) => current.filter((item) => item.id !== address.id));
      if (editing?.id === address.id) {
        setEditing(null);
      }
      setMessage("Address deleted.");
    }
    setPending(false);
  }

  return (
    <div className="lg:h-full">
      <section className="rounded-2xl border border-brand-champagne/45 bg-card p-5 shadow-(--shadow-card) sm:p-7 lg:h-full">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-champagne/25 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-beige/55 text-brand-burgundy">
              <MapPin className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="addresses-heading" className="font-heading text-xl font-semibold text-foreground sm:text-2xl">
                Saved Delivery Addresses
              </h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Manage your preferred delivery destinations.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setError("");
              setMessage("");
              setIsModalOpen(true);
            }}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-burgundy px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-burgundy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy sm:text-sm"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add New Address
          </button>
        </div>

        {message && !isModalOpen ? (
          <p role="status" className="mt-4 text-sm font-medium text-brand-burgundy">
            {message}
          </p>
        ) : null}
        {error && !isModalOpen ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {migrationPending ? (
          <p className="mt-5 rounded-xl border border-brand-champagne bg-brand-beige/50 p-4 text-sm text-foreground">
            Address storage is prepared but pending migration approval.
          </p>
        ) : addresses.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 py-8 text-center">
            <span className="grid size-12 place-items-center rounded-full border border-brand-champagne/45 bg-brand-beige/45 text-brand-burgundy">
              <MapPin className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">
              No Addresses Saved
            </h3>
            <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
              Add a delivery address for a smoother checkout on your next order.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setError("");
                setMessage("");
                setIsModalOpen(true);
              }}
              className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand-burgundy px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add First Address
            </button>
          </div>
        ) : (
          <ul className="mt-5 space-y-3">
            {addresses.map((address) => (
              <li
                key={address.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-brand-champagne/40 bg-background/60 p-4 sm:flex-row sm:items-center sm:gap-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-brand-beige/55 text-brand-burgundy">
                    <Home className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{address.full_name}</p>
                      {address.is_default ? (
                        <span className="inline-flex items-center rounded-full bg-brand-beige px-2 py-0.5 text-[10px] font-semibold text-brand-burgundy">
                          Default
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{address.phone}</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {address.line1}
                      {address.line2 ? `, ${address.line2}` : ""}, {address.city}, {address.state}{" "}
                      {address.postal_code}, {address.country}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end border-t border-border pt-2 sm:self-center sm:border-0 sm:pt-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(address);
                      setError("");
                      setMessage("");
                      setIsModalOpen(true);
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground transition-colors hover:bg-brand-beige/45 hover:text-brand-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy"
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => removeAddress(address)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground transition-colors hover:bg-destructive/5 hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

      </section>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/45 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="address-modal-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-brand-champagne/45 bg-card p-5 shadow-(--shadow-floating) sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 id="address-modal-title" className="font-heading text-xl font-medium text-foreground">
                {editing ? "Edit Address" : "Add New Address"}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setIsModalOpen(false);
                  setEditing(null);
                  setError("");
                }}
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <form
              ref={formRef}
              key={editing ? editing.id : "new-address"}
              onSubmit={submit}
              className="mt-5 grid gap-3"
            >
              <input name="fullName" defaultValue={editing?.full_name ?? ""} placeholder="Full name" required className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
              <input name="phone" defaultValue={editing?.phone ?? ""} placeholder="Phone" required className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
              <input name="line1" defaultValue={editing?.line1 ?? ""} placeholder="Address line 1" required className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
              <input name="line2" defaultValue={editing?.line2 ?? ""} placeholder="Address line 2 (optional)" className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
              <div className="grid grid-cols-2 gap-3">
                <input name="city" defaultValue={editing?.city ?? ""} placeholder="City" required className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
                <input name="state" defaultValue={editing?.state ?? ""} placeholder="State" required className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input name="postalCode" defaultValue={editing?.postal_code ?? ""} placeholder="Postal code" required className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
                <input name="country" defaultValue={editing?.country ?? "India"} placeholder="Country" required className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground" />
              </div>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input name="isDefault" type="checkbox" defaultChecked={editing ? editing.is_default : addresses.length === 0} />
                Make default address
              </label>
              {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
              <div className="mt-1 flex gap-3">
                <button type="submit" disabled={pending || migrationPending} className="min-h-11 flex-1 rounded-lg bg-brand-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90 disabled:opacity-60">
                  {editing ? "Save Address" : "Save Address"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditing(null);
                    setError("");
                  }}
                  className="min-h-11 rounded-lg border border-border px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
