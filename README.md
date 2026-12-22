# PRIYA'S BOUTIQUE

A modern, responsive e-commerce web application built to provide an elegant online shopping experience for clothing, jewellery, and accessories.

🌐 **Live Website:** [https://priya-botique.vercel.app/](https://priya-botique.vercel.app/)

## Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes and server-side logic
- **Database:** Supabase PostgreSQL
- **Authentication:** Supabase Auth
- **State Management:** Zustand
- **Image Management:** Cloudinary
- **Validation:** Zod
- **UI Components:** shadcn/ui
- **Deployment:** Vercel

## Requirements

- Node.js 22.6 or newer
- npm

## Local Development

Clone the repository:

```bash
git clone https://github.com/Anantha-Priya/priya-botique.git
```

Navigate to the project directory:

```bash
cd priya-botique
```

Install dependencies:

```bash
npm install
```

Configure the required environment variables in `.env.local` using `.env.example` as a reference.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Production Build and Checks

Run the following commands to verify the application:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Environment Variables

Create a `.env.local` file in the project root and configure the required environment variables.

The application uses:

- **Supabase:** Project URL and publishable key for database and authentication access, along with a server-side privileged key for administrative operations.
- **Cloudinary:** Cloud name, API key, API secret, and optional upload preset for product image uploads.
- **Site URL:** Production website origin for secure same-origin request validation.

Refer to `.env.example` for the configuration template.

**Important:** Never commit `.env.local` or expose server-side secrets through `NEXT_PUBLIC_` variables.

The application is configured to use the owner's existing Supabase project (`wpikdibypalxgwvwpugt`).

For database migrations, setup instructions, and Row Level Security (RLS) policies, refer to the [Supabase Setup Guide](./supabase/README.md).

## Deployment

The application is deployed using Vercel.

**Production URL:** [https://priya-botique.vercel.app/](https://priya-botique.vercel.app/)

Future changes pushed to the connected GitHub deployment branch can trigger automatic Vercel deployments.

## UI Foundation

shadcn/ui is initialized as the UI component foundation. Additional components can be integrated using the shadcn CLI as required.

## Future Enhancements

- Razorpay payment gateway integration.
- Additional e-commerce features and improvements.

---

**PRIYA'S BOUTIQUE** – An elegant online shopping experience for fashion and lifestyle products.
