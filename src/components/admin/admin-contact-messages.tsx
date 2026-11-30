"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, LoaderCircle, Mail, MessageSquareText } from "lucide-react";

const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
] as const;
type MessageStatus = (typeof STATUS_OPTIONS)[number]["value"];
type ContactMessage = {
  id: string;
  full_name: string;
  email: string;
  subject: string;
  order_id: string | null;
  message: string;
  status: MessageStatus;
  created_at: string;
};
type ResponseData = { messages?: ContactMessage[]; count?: number; error?: string };

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function AdminContactMessages() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [count, setCount] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function fetchMessages() {
      try {
        const query = new URLSearchParams({ status, page: String(page) });
        const response = await fetch(`/api/admin/contact-messages?${query}`, { cache: "no-store" });
        const result = await response.json() as ResponseData;
        if (!response.ok) throw new Error(result.error ?? "Unable to load customer enquiries.");
        if (active) {
          setMessages(result.messages ?? []);
          setCount(result.count ?? 0);
          setError("");
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Unable to load customer enquiries.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchMessages();
    return () => { active = false; };
  }, [page, status]);

  async function updateStatus(message: ContactMessage, nextStatus: MessageStatus) {
    if (message.status === nextStatus) return;
    setUpdating(message.id);
    setError("");
    try {
      const response = await fetch("/api/admin/contact-messages", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: message.id, status: nextStatus }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to update this enquiry.");
      setMessages((current) => {
        const updated = current.map((item) => item.id === message.id ? { ...item, status: nextStatus } : item);
        return status !== "all" && status !== nextStatus
          ? updated.filter((item) => item.id !== message.id)
          : updated;
      });
      if (status !== "all" && status !== nextStatus) setCount((current) => Math.max(0, current - 1));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update this enquiry.");
    } finally {
      setUpdating(null);
    }
  }

  const pageCount = Math.max(1, Math.ceil(count / 20));

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-burgundy">Customer care</p>
          <h1 className="mt-2 font-heading text-3xl font-medium text-foreground sm:text-4xl">Contact Messages</h1>
          <p className="mt-2 text-sm text-muted-foreground">Review customer enquiries and keep their status up to date.</p>
        </div>
        <label className="grid gap-1.5 text-sm font-medium text-foreground">
          Filter by status
          <select value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value); setPage(1); }} className="min-h-10 min-w-44 rounded-lg border border-border bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-brand-burgundy">
            <option value="all">All messages</option>
            {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </header>

      {error ? <p role="alert" className="mt-5 flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"><AlertCircle className="size-4 shrink-0" aria-hidden="true" />{error}</p> : null}

      <section aria-label="Customer enquiries" className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-(--shadow-card)">
        {loading ? (
          <div role="status" className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-beige/60 text-brand-burgundy"><MessageSquareText className="size-5" aria-hidden="true" /></span>
            <h2 className="mt-4 font-heading text-xl font-medium text-foreground">No messages yet</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">Customer enquiries will appear here when they are submitted.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
              <thead className="bg-brand-beige/45 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>{["Customer Name", "Email Address", "Subject", "Order ID", "Message Preview", "Submitted", "Status", "Actions"].map((heading) => <th key={heading} scope="col" className="px-4 py-3 font-semibold">{heading}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {messages.map((message) => (
                  <tr key={message.id} className="align-top">
                    <td className="px-4 py-4 font-medium text-foreground">{message.full_name}</td>
                    <td className="px-4 py-4"><a href={`mailto:${message.email}`} className="inline-flex items-center gap-1.5 text-brand-burgundy underline-offset-4 hover:underline"><Mail className="size-3.5" aria-hidden="true" />{message.email}</a></td>
                    <td className="px-4 py-4">{message.subject}</td>
                    <td className="px-4 py-4">{message.order_id || "—"}</td>
                    <td className="max-w-52 px-4 py-4"><p className="line-clamp-2 text-muted-foreground">{message.message}</p><button type="button" aria-expanded={expanded === message.id} onClick={() => setExpanded(expanded === message.id ? null : message.id)} className="mt-1 text-xs font-semibold text-brand-burgundy underline-offset-4 hover:underline">{expanded === message.id ? "Hide message" : "Read full message"}</button>{expanded === message.id ? <p className="mt-3 whitespace-pre-wrap rounded-lg bg-brand-beige/35 p-3 text-foreground">{message.message}</p> : null}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">{formatDate(message.created_at)}</td>
                    <td className="px-4 py-4"><span className="inline-flex rounded-full bg-brand-beige/60 px-2.5 py-1 text-xs font-semibold capitalize text-brand-burgundy">{message.status.replace("_", " ")}</span></td>
                    <td className="px-4 py-4"><label className="sr-only" htmlFor={`status-${message.id}`}>Update status for {message.full_name}&apos;s enquiry</label><select id={`status-${message.id}`} value={message.status} disabled={updating === message.id} onChange={(event) => void updateStatus(message, event.target.value as MessageStatus)} className="min-h-9 rounded-md border border-border bg-background px-2 text-xs focus-visible:outline-2 focus-visible:outline-brand-burgundy disabled:opacity-60">{STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!loading && count > 0 ? <div className="mt-4 flex items-center justify-between gap-4 text-sm text-muted-foreground"><p>{count} {count === 1 ? "message" : "messages"} · Page {page} of {pageCount}</p><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage((current) => current - 1); }} className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border bg-card px-3 disabled:opacity-50"><ChevronLeft className="size-4" aria-hidden="true" />Previous</button><button type="button" disabled={page >= pageCount} onClick={() => { setLoading(true); setPage((current) => current + 1); }} className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border bg-card px-3 disabled:opacity-50">Next<ChevronRight className="size-4" aria-hidden="true" /></button></div></div> : null}
    </main>
  );
}
