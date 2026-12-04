"use client";

import { keepPreviousData } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import type { z } from "zod";
import ErrorText from "@/components/error-text";
import type { FoundGroup } from "@/server/models/responses";
import { api } from "@/utils/trpc/api";

/** Wait for a pause in typing before searching. */
const TYPING_PAUSE = 250;
const MAX_POSSE_MEMBERS = 100;

export default function FindPosse() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), TYPING_PAUSE);
    return () => clearTimeout(timer);
  }, [text]);

  const search = api.groups.searchGroups.useQuery(
    { query },
    { placeholderData: keepPreviousData },
  );
  const found = search.data;

  let status = "";
  if (!found && !search.error) status = "Loading…";
  else if (found?.length === 0) {
    status = query ? `No posses match “${query}”.` : "There are no posses yet.";
  }

  return (
    <>
      <form
        role="search"
        className="sign-form"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(text.trim());
        }}
      >
        <label className="block text-lg">
          Search by name
          <input
            type="search"
            className="pixel-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={50}
            autoComplete="off"
          />
        </label>
      </form>
      {search.error ? (
        <div className="sign-form">
          <ErrorText message="Couldn't search. Check your connection and try again." />
          <button
            type="button"
            className="pixel-button pixel-button-primary"
            onClick={() => search.refetch()}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <p role="status" className="posse-status">
            {status}
          </p>
          <ul className="posse-list">
            {found?.map((posse) => <FoundPosse key={posse.id} posse={posse} />)}
          </ul>
        </>
      )}
    </>
  );
}

function FoundPosse({ posse }: { posse: z.infer<typeof FoundGroup> }) {
  const utils = api.useUtils();
  const codeId = useId();
  const [asking, setAsking] = useState(false);
  const [code, setCode] = useState("");
  const [missing, setMissing] = useState(false);
  const join = api.groups.joinPosse.useMutation({
    onSuccess: () =>
      Promise.all([utils.groups.searchGroups.invalidate(), utils.groups.getGroups.invalidate()]),
  });
  const joined = posse.isMember || join.isSuccess;

  function onJoin() {
    if (posse.isPublic) join.mutate({ groupId: posse.id });
    else setAsking(true);
  }

  function onSubmitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMissing(!code.trim());
    if (code.trim() && !join.isPending) join.mutate({ groupId: posse.id, code });
  }

  return (
    <li className="posse-row" data-neon={posse.neonColor}>
      <div className="posse-info">
        <span className="posse-name">{posse.name}</span>
        <span>
          {posse.isPublic ? "Public" : "Private"}, <span className="numeric">{posse.memberCount}</span>{" "}
          {posse.memberCount === 1 ? "member" : "members"}
        </span>
      </div>
      {joined ? (
        <p role="status" className="posse-joined">
          You&apos;re in. <Link href="/posses">See your posses</Link>
        </p>
      ) : posse.memberCount >= MAX_POSSE_MEMBERS ? (
        <p role="status" className="posse-joined">
          Full (<span className="numeric">100</span> members)
        </p>
      ) : (
        !asking && (
          <button
            type="button"
            className="posse-join pixel-button pixel-button-primary"
            aria-label={`Join ${posse.name}`}
            disabled={join.isPending}
            onClick={onJoin}
          >
            Join
          </button>
        )
      )}
      {!joined && asking && (
        <form className="posse-code" onSubmit={onSubmitCode} noValidate>
          <label htmlFor={codeId} className="text-lg">
            Join code
          </label>
          <input
            id={codeId}
            className="pixel-input uppercase"
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              setMissing(false);
              if (join.error) join.reset();
            }}
            maxLength={20}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
          />
          <ErrorText message={missing ? "Enter the join code" : join.error?.message} />
          <div className="posse-code-buttons">
            <button
              type="submit"
              className="pixel-button pixel-button-primary"
              disabled={join.isPending}
            >
              Join
            </button>
            <button
              type="button"
              className="pixel-button pixel-button-secondary"
              onClick={() => {
                setAsking(false);
                setCode("");
                setMissing(false);
                join.reset();
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {!asking && <ErrorText message={join.error?.message} />}
    </li>
  );
}
