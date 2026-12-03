"use client";

import Link from "next/link";
import { api } from "@/utils/trpc/api";

/** The names of the posses you're in. */
export default function YourPosses() {
  const { data: posses, error, refetch } = api.groups.getGroups.useQuery();

  if (error) {
    return (
      <div className="sign-form text-center">
        <p role="alert" className="text-xl">
          Couldn&apos;t load your posses.
        </p>
        <button
          type="button"
          className="pixel-button pixel-button-primary"
          onClick={() => refetch()}
        >
          Try again
        </button>
      </div>
    );
  }
  if (!posses) {
    return <p role="status" className="sign-form text-center text-xl">Loading…</p>;
  }
  if (posses.length === 0) {
    return (
      <div className="sign-form text-center">
        <p className="text-xl">You&apos;re not in a posse yet.</p>
        <Link href="/find" className="pixel-button pixel-button-primary">
          Find a posse
        </Link>
        <Link href="/create" className="pixel-button pixel-button-secondary">
          Create a posse
        </Link>
      </div>
    );
  }
  return (
    <ul className="posse-list">
      {posses.map((posse) => (
        <li key={posse.id} className="posse-row" data-neon={posse.neonColor}>
          <Link href={`/posses/${posse.id}`} className="posse-name posse-link">
            {posse.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
