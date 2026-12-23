"use client";

import { useState, type FormEvent } from "react";
import { SITE } from "@/lib/site";

const TOPICS = [
  "Booking an artist",
  "My artist profile",
  "A problem with a booking",
  "Privacy or account deletion",
  "Partnership or press",
  "Something else",
];

const field =
  "mt-1.5 w-full rounded-2xl border border-[var(--field-border)] bg-[var(--field)] px-4 py-3.5 text-base text-ink placeholder:text-muted";

/**
 * There is no mail server behind the site, so the form writes the message and
 * opens it in the visitor's own email app or WhatsApp, ready to send.
 */
export function ContactForm() {
  const [opened, setOpened] = useState<"email" | "whatsapp" | null>(null);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const via = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    const d = new FormData(e.currentTarget);
    const get = (k: string) => String(d.get(k) ?? "").trim();
    const body = `${get("message")}\n\n${get("name")}\n${get("reach")}`;
    if (via === "whatsapp") {
      window.open(
        `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`${get("topic")}\n\n${body}`)}`,
        "_blank",
        "noopener"
      );
      setOpened("whatsapp");
    } else {
      window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(get("topic"))}&body=${encodeURIComponent(body)}`;
      setOpened("email");
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-bold text-ink">
          Your name
          <input name="name" required autoComplete="name" className={field} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Email or phone
          <input name="reach" required autoComplete="email" className={field} />
        </label>
      </div>
      <label className="block text-sm font-bold text-ink">
        What is it about?
        <select name="topic" className={field}>
          {TOPICS.map((t) => (
            <option key={t} className="text-[#1C1418]">
              {t}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-bold text-ink">
        Message
        <textarea
          name="message"
          required
          rows={6}
          placeholder="For a booking, include the city, date and artist name."
          className={field}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        {SITE.email && (
          <button
            type="submit"
            value="email"
            className="cursor-pointer rounded-full bg-[#E11D48] px-7 py-4 text-base font-bold text-white transition-colors hover:bg-[#BE123C]"
          >
            Write the email
          </button>
        )}
        {SITE.whatsapp && (
          <button
            type="submit"
            value="whatsapp"
            className="cursor-pointer rounded-full border border-[var(--field-border)] px-7 py-4 text-base font-bold text-ink transition-colors hover:border-[#E11D48] hover:text-accent"
          >
            Send on WhatsApp
          </button>
        )}
      </div>
      <p role="status" className="text-sm leading-relaxed text-muted">
        {opened === "email"
          ? `Your email app should have opened with the message. Press send there. If nothing opened, write to ${SITE.email}.`
          : opened === "whatsapp"
            ? "WhatsApp opened in a new tab with your message. Press send there."
            : "This opens your own email app or WhatsApp with the message filled in."}
      </p>
    </form>
  );
}
