"use client";

import { useState, type FormEvent } from "react";
import { Pencil, X } from "lucide-react";
import type { CustomerAddress } from "@/components/account/address-manager";
import { createClient } from "@/lib/supabase/client";
import { profileSchema } from "@/lib/auth-validation";

export function ProfileForm({
  fullName,
  phone,
  email,
  addresses,
  addressStoragePending,
}: {
  fullName: string;
  phone: string;
  email: string;
  addresses: CustomerAddress[];
  addressStoragePending: boolean;
}) {
  const [currentFullName, setCurrentFullName] = useState(fullName);
  const [currentPhone, setCurrentPhone] = useState(phone);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const values = profileSchema.parse({
        fullName: String(form.get("fullName") ?? ""),
        phone: String(form.get("phone") ?? ""),
      });
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Please sign in again.");
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ full_name: values.fullName, phone: values.phone })
        .eq("id", userData.user.id);
      if (updateError) throw updateError;
      setCurrentFullName(values.fullName);
      setCurrentPhone(values.phone ?? "");
      setMessage("Profile updated.");
      setIsModalOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update profile.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <section
        aria-labelledby="profile-heading"
        className="rounded-2xl border border-brand-champagne/45 bg-card p-5 shadow-(--shadow-card) sm:p-7 lg:h-full"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-champagne/25 pb-4">
          <h2
            id="profile-heading"
            className="font-heading text-2xl font-semibold text-foreground sm:text-3xl"
          >
            Personal Information
          </h2>
          <button
            type="button"
            onClick={() => {
              setError("");
              setMessage("");
              setIsModalOpen(true);
            }}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-brand-burgundy/35 px-3.5 text-sm font-semibold text-brand-burgundy transition-colors hover:bg-brand-beige/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-burgundy"
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            Edit
          </button>
        </header>

        <dl className="mt-5 grid gap-5 sm:mt-6 sm:gap-6">
          <div>
            <dt className="text-sm text-muted-foreground">Full Name</dt>
            <dd className="mt-1.5 break-words text-base font-semibold text-foreground">
              {currentFullName.trim() || "Not provided"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Email</dt>
            <dd className="mt-1.5 break-all text-base font-semibold text-foreground">
              {email || "Not provided"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Mobile</dt>
            <dd className="mt-1.5 break-words text-base font-semibold text-foreground">
              {currentPhone || "Not provided"}
            </dd>
          </div>
        </dl>

        <section
          aria-labelledby="profile-address-heading"
          className="mt-6 border-t border-brand-champagne/25 pt-5"
        >
          <h3
            id="profile-address-heading"
            className="font-heading text-xl font-semibold text-foreground"
          >
            Address
          </h3>
          {addressStoragePending ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Address storage is not enabled yet.
            </p>
          ) : addresses.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No saved address found.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {addresses.map((savedAddress) => (
                <li
                  key={savedAddress.id}
                  className="rounded-xl border border-brand-champagne/35 bg-background/60 p-4"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {savedAddress.full_name}
                    </p>
                    {savedAddress.is_default ? (
                      <span className="rounded-full bg-brand-beige/65 px-2 py-0.5 text-[10px] font-semibold text-brand-burgundy">
                        Default
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {savedAddress.phone}
                  </p>
                  <address className="mt-1 text-sm leading-6 text-muted-foreground not-italic">
                    {savedAddress.line1}
                    {savedAddress.line2 ? `, ${savedAddress.line2}` : ""}
                    <br />
                    {savedAddress.city}, {savedAddress.state}{" "}
                    {savedAddress.postal_code}
                    <br />
                    {savedAddress.country}
                  </address>
                </li>
              ))}
            </ul>
          )}
        </section>

        {message ? (
          <p role="status" className="mt-4 text-sm font-medium text-brand-burgundy">
            {message}
          </p>
        ) : null}
      </section>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-modal-title"
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-(--shadow-floating)"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 id="edit-profile-modal-title" className="font-heading text-xl font-medium text-foreground">
                Edit Profile
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setIsModalOpen(false);
                  setError("");
                }}
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={submit} className="mt-5 grid gap-4">
              <label className="grid gap-1.5 text-sm font-medium text-foreground">
                Full Name
                <input
                  name="fullName"
                  defaultValue={currentFullName}
                  autoComplete="name"
                  required
                  className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-foreground">
                Phone Number
                <input
                  name="phone"
                  defaultValue={currentPhone}
                  autoComplete="tel"
                  className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                />
              </label>
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <div className="mt-1 flex gap-3">
                <button
                  type="submit"
                  disabled={pending}
                  className="min-h-11 flex-1 rounded-lg bg-brand-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-burgundy/90 disabled:opacity-60"
                >
                  {pending ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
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
    </>
  );
}
