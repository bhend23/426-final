"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zoomToSign } from "@/components/pixel/zoom";

/** The things on the table. `beer`, `bottles` and `cards` are their drawings. */
export default function TableButtons({
  beer,
  bottles,
  cards,
}: Record<"beer" | "bottles" | "cards", React.ReactNode>) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  const buttons = [
    { href: "/find", label: "Find a posse", item: beer, sign: "beer" },
    { href: "/create", label: "Create a posse", item: bottles, sign: "open" },
    { href: "/posses", label: "Your posses", item: cards, sign: "cocktail" },
  ];

  async function leave(href: string, sign: string) {
    if (leaving) return;
    setLeaving(true);
    await zoomToSign(sign);
    router.push(href);
  }

  return (
    <div className="table-buttons" inert={leaving}>
      {buttons.map(({ href, label, item, sign }) => (
        <Link
          key={href}
          href={href}
          className="table-button"
          onNavigate={(event) => {
            event.preventDefault();
            leave(href, sign);
          }}
        >
          <span className="table-item">{item}</span>
          <span className="table-label">{label}</span>
        </Link>
      ))}
    </div>
  );
}
