"use client";

import { useId } from "react";
import type { GameSkin } from "@/games/types";

type Props = {
  skins: readonly GameSkin[];
  value: string;
  onChange: (skinId: string) => void;
  /** Enfoca la opción activa al montarse. */
  autoFocus?: boolean;
  disabled?: boolean;
};

export default function SkinPicker({
  skins,
  value,
  onChange,
  autoFocus = false,
  disabled = false,
}: Props) {
  // Next puede conservar otro reproductor oculto: un nombre fijo mezclaría los grupos.
  const id = useId();

  return (
    <div
      className="crt-skins"
      role="radiogroup"
      aria-labelledby={`${id}-label`}
    >
      <span id={`${id}-label`} className="crt-skins-label">
        SKIN
      </span>
      {skins.map((skin) => (
        <label key={skin.id}>
          <input
            type="radio"
            className="sr-only"
            name={`${id}-skin`}
            value={skin.id}
            checked={skin.id === value}
            onChange={() => onChange(skin.id)}
            disabled={disabled}
            autoFocus={autoFocus && skin.id === value}
          />
          <span>{skin.name}</span>
        </label>
      ))}
    </div>
  );
}
