import { z } from "zod";

export const CONTACT_SUBJECTS = [
  "Order Enquiry",
  "Product Information",
  "Shipping and Delivery",
  "Return or Exchange",
  "Payment Enquiry",
  "Other",
] as const;

export const contactMessageSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120, "Name must be 120 characters or fewer."),
  email: z.string().trim().email("Enter a valid email address.").max(254, "Email address is too long."),
  subject: z.enum(CONTACT_SUBJECTS, { error: "Choose a subject." }),
  orderId: z.string().trim().max(100, "Order ID must be 100 characters or fewer.").nullable().optional().transform((value) => value || null),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(5000, "Message must be 5,000 characters or fewer."),
});

export type ContactMessageInput = z.input<typeof contactMessageSchema>;
export type ContactMessage = z.output<typeof contactMessageSchema>;
