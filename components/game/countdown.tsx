"use client";

import { useEffect, useState } from "react";

/** "Voting opens in 3 hours 12 minutes". `offset` corrects the device's clock. */
export default function Countdown({ to, offset, label }: { to: Date; offset: number; label: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);

  const minutes = Math.max(0, Math.ceil((to.getTime() - now - offset) / 60_000));
  const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  const parts = [
    minutes >= 60 && count(Math.floor(minutes / 60), "hour"),
    minutes % 60 > 0 && count(minutes % 60, "minute"),
  ].filter(Boolean);
  return <>{minutes === 0 ? `${label} any second now.` : `${label} in ${parts.join(" ")}.`}</>;
}
