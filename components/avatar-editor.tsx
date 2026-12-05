"use client";

import { useState, type PointerEvent } from "react";
import ErrorText from "@/components/error-text";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { uploadAvatar } from "@/utils/supabase/storage";
import { api } from "@/utils/trpc/api";

const SIZE = 16;

/** null is the eraser: it leaves the pixel transparent. */
const PALETTE: { name: string; color: string | null }[] = [
  { name: "Black", color: "#070b1a" },
  { name: "White", color: "#f4f6fb" },
  { name: "Light skin", color: "#ffd9b8" },
  { name: "Tan skin", color: "#d1935f" },
  { name: "Dark skin", color: "#55301c" },
  { name: "Brown", color: "#70421f" },
  { name: "Blond", color: "#e8c15a" },
  { name: "Red", color: "#c4502e" },
  { name: "Pink", color: "#f27fb2" },
  { name: "Carolina blue", color: "#4b9cd3" },
  { name: "Green", color: "#5fae4f" },
  { name: "Violet", color: "#8d6fe0" },
  { name: "Eraser", color: null },
];

const blank = () => Array<string | null>(SIZE * SIZE).fill(null);

type Props = { profileId: string; hasAvatar: boolean };

export default function AvatarEditor({ profileId, hasAvatar }: Props) {
  const supabase = createSupabaseComponentClient();
  const apiUtils = api.useUtils();
  const updateAvatar = api.profiles.updateAvatar.useMutation();
  const [pixels, setPixels] = useState(blank);
  const [color, setColor] = useState(PALETTE[0].color);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Paints the cell under the pointer while the mouse button or finger is down. */
  function paint(event: PointerEvent<HTMLDivElement>) {
    if (event.buttons !== 1) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * SIZE);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * SIZE);
    if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
    setPixels((old) => old.map((c, i) => (i === y * SIZE + x ? color : c)));
  }

  async function save() {
    setError(null);
    setPending(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = SIZE;
      canvas.height = SIZE;
      const ctx = canvas.getContext("2d")!;
      pixels.forEach((c, i) => {
        if (!c) return;
        ctx.fillStyle = c;
        ctx.fillRect(i % SIZE, Math.floor(i / SIZE), 1, 1);
      });
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob) throw new Error("Couldn't draw the image");
      const file = new File([blob], "avatar.png", { type: "image/png" });
      await setAvatar(await uploadAvatar(supabase, { id: profileId }, file));
    } catch {
      setError("Couldn't save your avatar. Try again.");
    }
    setPending(false);
  }

  /** Saves the avatar path; null goes back to the pixel person. */
  async function setAvatar(avatarPath: string | null) {
    await updateAvatar.mutateAsync({ avatarPath });
    await apiUtils.invalidate();
  }

  return (
    <section className="tab-panel" aria-labelledby="paint-avatar">
      <h2 id="paint-avatar" className="tab-heading">Paint your avatar</h2>
      <div
        onPointerDown={paint}
        onPointerMove={paint}
        className="grid aspect-square w-full cursor-crosshair touch-none grid-cols-16 border-4 border-carolina bg-night-deep"
      >
        {pixels.map((c, i) => (
          <div key={i} style={{ background: c ?? undefined }} />
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {PALETTE.map((swatch) => (
          <button
            key={swatch.name}
            type="button"
            aria-label={swatch.name}
            aria-pressed={swatch.color === color}
            onClick={() => setColor(swatch.color)}
            className="size-8 border-4 border-night focus-visible:outline-4 focus-visible:outline-white aria-pressed:border-marigold"
            style={{ background: swatch.color ?? undefined }}
          >
            {swatch.color === null && "✕"}
          </button>
        ))}
      </div>

      <ErrorText message={error} />
      <button
        type="button"
        disabled={pending}
        onClick={save}
        className="pixel-button pixel-button-primary"
      >
        Save avatar
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setPixels(blank())}
        className="pixel-button pixel-button-secondary"
      >
        Clear
      </button>
      {hasAvatar && (
        <button
          type="button"
          disabled={pending}
          onClick={() => setAvatar(null).catch(() => setError("Couldn't reset your avatar."))}
          className="pixel-button pixel-button-secondary"
        >
          Use my pixel person
        </button>
      )}
    </section>
  );
}
