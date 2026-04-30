"use client";

import { useState } from "react";

export function CopyButton({
  disabled = false,
  text,
  label = "Copy",
}: {
  disabled?: boolean;
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (disabled || !text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      aria-label={`Copy ${label.toLowerCase()}`}
      className="button button-secondary copy-button"
      disabled={disabled}
      onClick={handleCopy}
      type="button"
    >
      {copied ? "Copied" : label}
    </button>
  );
}
