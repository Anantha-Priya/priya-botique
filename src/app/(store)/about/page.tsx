import Image from "next/image";

export default function AboutPage() {
  return (
    <main className="relative min-h-screen">
      <div className="absolute inset-0">
        <Image
          src="/images/south-indian-bridal-editorial.jpg"
          alt=""
          fill
          sizes="100vw"
          loading="lazy"
          className="object-cover object-center"
        />
      </div>
      <div className="absolute inset-0 bg-white/70" />
      <div className="relative mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-burgundy">
          GET TO KNOW US
        </p>
        <h1 className="mt-4 font-heading text-4xl font-medium sm:text-5xl">
          The Story Behind PRIYA
        </h1>
        <div className="mt-6 space-y-4 text-base leading-7 text-foreground/90">
          <p>
            PRIYA&apos;S BOUTIQUE was born from a love for timeless elegance,
            beautiful details, and personal style.
          </p>
          <p>
            We believe every woman deserves to feel confident, graceful, and
            beautiful in her own way.
          </p>
          <p>
            From clothing to jewellery and accessories, we bring together
            thoughtful styles that make everyday moments and special occasions
            more memorable.
          </p>
          <p>Because true elegance isn&apos;t just what you wear; it&apos;s how you feel.</p>
        </div>
      </div>
    </main>
  );
}
