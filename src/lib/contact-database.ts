import type { ContactMessage } from "@/lib/contact-validation";

export type ContactMessageRow = {
  full_name: string;
  email: string;
  subject: ContactMessage["subject"];
  order_id: string | null;
  message: string;
};

type ContactMessageWriter = {
  insert(row: ContactMessageRow): PromiseLike<{ error: unknown | null }>;
};

export function toContactMessageRow(message: ContactMessage): ContactMessageRow {
  return {
    full_name: message.fullName,
    email: message.email,
    subject: message.subject,
    order_id: message.orderId,
    message: message.message,
  };
}

export async function insertContactMessage(
  writer: ContactMessageWriter,
  message: ContactMessage,
) {
  return writer.insert(toContactMessageRow(message));
}
