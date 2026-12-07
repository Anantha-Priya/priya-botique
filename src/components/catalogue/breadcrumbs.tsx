import Link from "next/link";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({
  items,
  singleLineOnMobile = false,
}: {
  items: BreadcrumbItem[];
  singleLineOnMobile?: boolean;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-8 text-sm">
      <ol
        className={`flex items-center gap-2 text-muted-foreground ${
          singleLineOnMobile
            ? "min-w-0 flex-nowrap overflow-hidden sm:flex-wrap"
            : "flex-wrap"
        }`}
      >
        {items.map((item, index) => (
          <li
            key={`${item.label}-${index}`}
            className={`flex items-center gap-2 ${
              singleLineOnMobile
                ? index === items.length - 1
                  ? "min-w-0 flex-1 overflow-hidden sm:flex-auto"
                  : "shrink-0"
                : ""
            }`}
          >
            {index > 0 ? (
              <span aria-hidden="true" className={singleLineOnMobile ? "shrink-0" : ""}>
                /
              </span>
            ) : null}
            {item.href ? (
              <Link
                href={item.href}
                className="rounded-sm hover:text-brand-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current="page"
                className={
                  singleLineOnMobile
                    ? "block truncate text-foreground sm:whitespace-normal sm:break-words"
                    : "text-foreground"
                }
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
