import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminContactMessages } from "@/components/admin/admin-contact-messages";
import { getAdminContextForRender } from "@/lib/admin/get-admin-context";

export const metadata: Metadata = { title: "Contact Messages" };

export default function AdminContactMessagesPage() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10"><p role="status" className="text-sm text-muted-foreground">Loading customer enquiries...</p></main>}>
      <AdminContactMessagesContent />
    </Suspense>
  );
}

async function AdminContactMessagesContent() {
  const { user, isAdmin } = await getAdminContextForRender();
  if (!user) redirect("/login?next=%2Fadmin%2Fcontact-messages");
  if (!isAdmin) redirect("/account");

  return <AdminContactMessages />;
}
