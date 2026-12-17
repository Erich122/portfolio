import { useState, useRef, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Check } from "lucide-react";
import { fields, errorFor, limits, type Field } from "./contact";
import { email } from "./projects";
import { legalPages } from "./Legal";
import { pages } from "./hosting";
const initial = { name: "", email: "", message: "" };
export function Form() {
  const [values, set] = useState(initial),
    [seen, touch] = useState<Partial<Record<Field, boolean>>>({}),
    [status, change] = useState(""),
    [pending, busy] = useState(false);
  const success = useRef<HTMLHeadingElement>(null);
  const body =
    values.message.trim() +
    "\r\n\r\n" +
    values.name.trim() +
    "\r\n" +
    values.email.trim();
  const draft =
    "mailto:" +
    email +
    "?" +
    new URLSearchParams({ subject: "Portfolio inquiry", body })
      .toString()
      .replaceAll("+", "%20");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    touch({ name: true, email: true, message: true });
    const bad = fields.find((k) => errorFor(k, values[k]));
    if (bad) {
      document.getElementById(bad)?.focus();
      return;
    }
    if (pending) return;
    if (pages) {
      change("draft");
      requestAnimationFrame(() => success.current?.focus());
      return;
    }
    if (location.protocol === "file:") {
      change(
        "This offline preview cannot send messages. Use the email link instead.",
      );
      return;
    }
    busy(true);
    change("");
    try {
      const response = await fetch("./api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          website: new FormData(event.currentTarget).get("website"),
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (response.status === 429) {
        change("Too many messages. Please wait a minute and try again.");
        return;
      }
      if (response.status !== 201 || !(await response.json()).saved)
        throw Error();
      change("sent");
      set(initial);
      touch({});
      requestAnimationFrame(() => success.current?.focus());
    } catch {
      change(
        "Delivery could not be confirmed. Please try again or email me directly.",
      );
    } finally {
      busy(false);
    }
  }
  if (pages && (status === "draft" || status === "copied"))
    return (
      <motion.div
        className="panel p-6 grid gap-5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <h3 ref={success} tabIndex={-1}>
          Review your email
        </h3>
        <p>To {email}</p>
        <textarea
          aria-label="Email draft"
          readOnly
          rows={7}
          value={body}
          onFocus={(e) => e.target.select()}
        />
        <p role="status">
          {status === "copied" ? "Draft copied. " : ""}Send it in your email
          app. If the draft is cut short, copy and paste the full text above.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href={draft} className="primary">
            Open email app <ArrowUpRight size={16} />
          </a>
          <button
            className="chip"
            onClick={async (e) => {
              const box = e.currentTarget
                .closest(".panel")
                ?.querySelector("textarea");
              try {
                await navigator.clipboard.writeText(body);
                change("copied");
              } catch {
                box?.focus();
                box?.select();
              }
            }}
          >
            Copy draft
          </button>
          <button className="chip" onClick={() => change("")}>
            Edit
          </button>
        </div>
      </motion.div>
    );
  if (status === "sent")
    return (
      <motion.div
        className="panel p-8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        role="status"
      >
        <Check className="text-mint" />
        <h3 ref={success} tabIndex={-1}>
          Message received
        </h3>
        <p>Thank you. Your message is in my portfolio inbox.</p>
        <button className="chip mt-5" onClick={() => change("")}>
          Send another message
        </button>
      </motion.div>
    );
  return (
    <form className="panel p-5 md:p-8 grid gap-5" noValidate onSubmit={submit}>
      <input name="website" tabIndex={-1} autoComplete="off" hidden />
      {fields.map((k) => {
        const err = seen[k] ? errorFor(k, values[k]) : "";
        const attrs = {
          name: k,
          id: k,
          value: values[k],
          required: true,
          maxLength: limits[k],
          readOnly: pending,
          "aria-invalid": !!err,
          "aria-describedby": k + "-error",
          onBlur: () => touch((old) => ({ ...old, [k]: true })),
          onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => {
            set({ ...values, [k]: e.target.value });
            if (seen[k] || e.target.value.trim()) touch({ ...seen, [k]: true });
            change("");
          },
        };
        return (
          <div key={k}>
            <label className="block capitalize font-semibold mb-2" htmlFor={k}>
              {k}
            </label>
            {k === "message" ? (
              <textarea
                {...attrs}
                rows={5}
                placeholder="What are you working on?"
              />
            ) : (
              <input
                {...attrs}
                type={k === "email" ? "email" : "text"}
                autoComplete={k}
              />
            )}
            <span
              id={k + "-error"}
              className="text-sm text-rose-300"
              aria-live="polite"
            >
              {err}
            </span>
          </div>
        );
      })}
      {pages ? (
        <p className="text-sm">
          This prepares a draft on your device. You send it from your email app.
          You can also write directly to{" "}
          <a className="underline" href={"mailto:" + email}>
            {email}
          </a>
          .
        </p>
      ) : (
        <p className="text-xs">
          I use your name, email and message to reply. The encrypted inbox is
          checked hourly to remove messages older than 90 days. Rotating backups
          may retain them for another week. Please omit sensitive information.
          For removal requests,
          <a className="underline" href={"mailto:" + email}>
            {" "}
            email me
          </a>
          .
        </p>
      )}
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-mint">
        {legalPages.map((page) => (
          <a
            key={page.hash}
            className="underline underline-offset-4"
            href={page.hash}
            target="_blank"
            rel="noopener noreferrer"
          >
            {page.title}
            <span aria-hidden="true"> ↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ))}
      </div>
      {status && (
        <p role="alert">
          {status}{" "}
          <a className="underline" href={"mailto:" + email}>
            Email Erich
          </a>
        </p>
      )}
      <button className="primary justify-center" disabled={pending}>
        {pages ? "Prepare email" : pending ? "Sending…" : "Send message"}{" "}
        <ArrowUpRight size={18} />
      </button>
    </form>
  );
}
