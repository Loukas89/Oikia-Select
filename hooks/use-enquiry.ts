"use client";

import { useRef, useState, type FormEvent } from "react";

export function useEnquiry(propertySlug?: string) {
  const requestId = useRef<string | null>(null);
  const submitting = useRef(false);
  const [status, setStatus] = useState<"idle" | "pending" | "sent" | "error">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    submitting.current = true;
    setStatus("pending");
    requestId.current ??= crypto.randomUUID();

    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, propertySlug, requestId: requestId.current }),
      });
      setStatus(response.status === 201 ? "sent" : "error");
    } catch {
      setStatus("error");
    } finally {
      submitting.current = false;
    }
  }

  function reset() {
    requestId.current = null;
    setStatus("idle");
  }

  return { status, submit, reset };
}
