export const shippingPolicy = {
  title: "Shipping & delivery",
  description:
    "Free delivery across India, subject to courier serviceability.",
  sections: [
    {
      heading: "Processing and dispatch",
      paragraphs: [
        "Orders placed before 12:00 PM are processed the same business day.",
        "Orders are dispatched within 1–2 business days after order confirmation. Saturday dispatch is available; orders are not dispatched on Sundays or public holidays.",
      ],
    },
    {
      heading: "Delivery estimates",
      paragraphs: [
        "Estimated delivery is within 3–7 business days.",
        "Delivery timelines may vary depending on the destination PIN code and courier availability.",
      ],
    },
    {
      heading: "Shipping charges",
      paragraphs: [
        "Delivery is free across India, subject to courier serviceability.",
      ],
    },
  ],
} as const;

export const productShippingSummary =
  "Free delivery across India, subject to courier serviceability. Estimated delivery within 3–7 business days; timing may vary by destination PIN code and courier availability.";

export const returnsPolicy = {
  title: "Returns \u0026 exchanges",
  description:
    "We want you to love everything you receive from PRIYA. If something is not right, we are here to help.",
  sections: [
    {
      heading: "Return window",
      paragraphs: [
        "You may request a return or exchange within 7 days of receiving your order.",
        "Requests submitted after 7 days from the delivery date will not be accepted.",
      ],
    },
    {
      heading: "Eligibility conditions",
      paragraphs: [
        "Items must be unworn and in their original condition with all original tags attached.",
        "Original packaging is not required.",
        "The following items are not eligible for return or exchange: items purchased on sale or at a discounted price, and items that have been worn, washed, or returned without their original tags.",
      ],
    },
    {
      heading: "How to request a return or exchange",
      paragraphs: [
        "To initiate a return or exchange, please use the contact form on our website and include your order number, the item or items you wish to return, and the reason for your request.",
        "Our team will review your request and respond within 2 business days with next steps.",
        "For damaged or incorrect orders, please report the issue within 48 hours of delivery.",
      ],
    },
    {
      heading: "Return shipping",
      paragraphs: [
        "If your item arrived damaged, defective, or is incorrect, we will cover the cost of return shipping.",
        "For all other returns or exchanges, return shipping costs are the responsibility of the customer.",
      ],
    },
    {
      heading: "Refunds",
      paragraphs: [
        "Once your return is approved, the refund will be processed.",
        "Please allow 3–5 business days for the refund after approval.",
      ],
    },
  ],
} as const;

export const termsPolicy = {
  title: "Terms & Conditions",
  description:
    "These terms apply to your use of the PRIYA'S BOUTIQUE website and any orders placed through it.",
  sections: [
    {
      heading: "Website use and customer responsibilities",
      paragraphs: [
        "Use this website lawfully and provide accurate information when creating an account, contacting us, or placing an order.",
        "You are responsible for keeping your account credentials confidential and for activity carried out through your account.",
        "Do not misuse the website, interfere with its operation, or submit unlawful, misleading, or harmful content.",
      ],
    },
    {
      heading: "Products, availability and pricing",
      paragraphs: [
        "We aim to display product descriptions, images, prices, sizes, and availability accurately. Product appearance may vary slightly between screens and the physical item.",
        "Products are subject to availability. We may correct listing errors or update product information and prices. The price and availability applicable to an order will be shown during checkout.",
      ],
    },
    {
      heading: "Orders and acceptance",
      paragraphs: [
        "Submitting an order is a request to purchase the selected items. An order is accepted when PRIYA'S BOUTIQUE confirms it through the order process.",
        "If an item is unavailable or an order cannot be fulfilled, we will contact you using the details provided with the order.",
      ],
    },
    {
      heading: "Payment",
      paragraphs: [
        "Online payment is not currently enabled. When checkout payments are enabled, the available payment methods and any applicable payment terms will be displayed at checkout.",
      ],
    },
    {
      heading: "Cancellations",
      paragraphs: [
        "Contact us as soon as possible with your order details to request a cancellation. A request is handled based on the order's fulfillment status, and we will confirm whether it can be cancelled.",
        "For an order that has already been dispatched, please refer to the Returns & exchanges policy.",
      ],
    },
    {
      heading: "Shipping, returns, exchanges and refunds",
      paragraphs: [
        "Delivery is free across India, subject to courier serviceability. Estimated delivery is 3–7 business days.",
        "Returns and exchanges are available within 7 days, subject to the eligibility conditions in our Returns & exchanges policy. Damaged or incorrect orders must be reported within 48 hours of delivery.",
        "Approved refunds are processed within 3–5 business days. Please review our Shipping & delivery and Returns & exchanges policies for full details.",
      ],
    },
    {
      heading: "Limitation of liability",
      paragraphs: [
        "To the extent permitted by applicable law, PRIYA'S BOUTIQUE is not responsible for indirect or consequential loss arising from website use or a delay outside our reasonable control. Nothing in these terms limits a right or liability that cannot lawfully be limited.",
      ],
    },
    {
      heading: "Applicable law and disputes",
      paragraphs: [
        "These terms are governed by the laws of India. If you have a concern, please contact us first so we can try to resolve it. Any unresolved dispute may be taken to the appropriate forum under applicable Indian law.",
      ],
    },
    {
      heading: "Business and grievance contact",
      paragraphs: [
        "Business name: PRIYA'S BOUTIQUE. Proprietor: Priya. Business type: Individual proprietorship.",
        "Business address: Near Dmart,Velachery, Chennai",
        "Support email: priyasolairaj133@gmail.com. Support phone: 9876554321.",
        "Grievance officer: Priya, Proprietor. Please contact the grievance officer using the support email or phone above.",
      ],
    },
  ],
} as const;

export const privacyPolicy = {
  title: "Privacy Policy",
  description:
    "This policy describes the customer information handled by PRIYA'S BOUTIQUE through the website's currently implemented features.",
  sections: [
    {
      heading: "Information we handle",
      paragraphs: [
        "When you register, we collect your name, email address, and password through Supabase Auth. When you manage your profile, your name and phone number are stored in the Supabase profiles database.",
        "Saved addresses in Supabase include the recipient's name and phone number, address lines, city, state, postal code, country, and whether the address is marked as the default.",
        "The contact form collects your name, email address, enquiry subject, optional order number, and message. Enquiries are stored in Supabase.",
        "To limit contact-form abuse, the server also uses an IP-derived request value in a temporary in-memory rate limit. This value is not added to the stored enquiry, and the rate-limit data is held only in the running server process.",
        "Your cart and wishlist are stored in your browser's localStorage. They include selected product and variant information, product and image details, prices, quantities, availability information, and the time a wishlist item was added.",
      ],
    },
    {
      heading: "How information is used",
      paragraphs: [
        "Account information is used to provide sign-in and account features. Profile and address information supports account management and saved delivery details.",
        "Contact enquiry information is used to review and respond to your request. Cart and wishlist information is used to preserve your selected items in the browser.",
        "Product images are uploaded to and delivered through Cloudinary for the product catalogue. The implemented Cloudinary upload feature is for product images, not customer identity documents or customer photos.",
      ],
    },
    {
      heading: "Service providers and integrations",
      paragraphs: [
        "Supabase provides the authentication and database services used for accounts, profiles, addresses, and contact enquiries. Cloudinary is used for product image uploads and image delivery.",
        "Online payment processing, analytics, advertising tracking, and other payment or marketing integrations are not currently implemented in the website code.",
        "The exact provider data-processing terms, processing locations, and any provider-side retention or onward-sharing arrangements are not established by the website code and require business confirmation.",
      ],
    },
    {
      heading: "Cookies and browser storage",
      paragraphs: [
        "Supabase authentication uses cookies to maintain the signed-in session. Cart and wishlist data is stored in localStorage in your browser and is not currently stored as a customer order in the website database.",
      ],
    },
    {
      heading: "Security",
      paragraphs: [
        "The application uses account authentication and database access controls. For example, customer profile and address access is scoped to the signed-in account in the database policies. No method of transmission or storage can be guaranteed completely secure.",
      ],
    },
    {
      heading: "Retention",
      paragraphs: [
        "Cart and wishlist information remains in browser localStorage until it is changed or cleared in that browser. Account, profile, address, and enquiry information is stored in Supabase. The website code does not define a fixed retention period or a complete operational deletion schedule for that information.",
      ],
    },
    {
      heading: "Your requests",
      paragraphs: [
        "You may contact us to ask about personal information associated with your account or enquiry, or to request correction or deletion. Requests can be sent to the privacy contact below. The request handling process and response timelines require business confirmation; account deletion is not currently offered as a self-service website feature.",
      ],
    },
    {
      heading: "Business and privacy contact",
      paragraphs: [
        "Business name: PRIYA'S BOUTIQUE. Proprietor: Priya. Business type: Individual proprietorship.",
        "Business address: Near Dmart,Velachery, Chennai",
        "Privacy and support email: priyasolairaj133@gmail.com. Support phone: 9876554321.",
        "Grievance officer: Priya, Proprietor. Please contact the grievance officer using the email or phone above.",
      ],
    },
    {
      heading: "Details requiring confirmation",
      paragraphs: [
        "Before publication, the business should confirm applicable retention periods, the process and timelines for customer privacy requests, the applicable legal and regulatory disclosures, and the data-processing and sharing details that apply to Supabase and Cloudinary.",
      ],
    },
  ],
} as const;
