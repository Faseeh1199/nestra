"use client";

import { useState } from "react";

const TOPICS: Record<string, string> = {
  general: "General question", report: "Report a listing", "accommodation-provider": "Apply: accommodation provider",
  "cleaning-provider": "Apply: cleaning service provider", inspector: "Apply: inspector",
};

export function SupportForm({ topic, listing, email }: { topic: string; listing?: string; email: string }) {
  const [t, setT] = useState(TOPICS[topic] ? topic : "general");
  const [msg, setMsg] = useState(listing ? `Listing ref: ${listing}\n\n` : "");
  const [sent, setSent] = useState(false);
  if (sent) return <div className="border border-line bg-white p-8"><p className="display text-3xl">Thanks — message ready</p><p className="mt-2 text-sm text-stone">{email ? "Your e-mail app should have opened with the message." : "Support e-mail isn't configured yet (NEXT_PUBLIC_SUPPORT_EMAIL), so the message wasn't sent anywhere."}</p></div>;
  return (
    <form className="space-y-4 border border-line bg-white p-6" onSubmit={(e) => {
      e.preventDefault();
      if (email) window.location.href = `mailto:${email}?subject=${encodeURIComponent("[NUSTStore] " + TOPICS[t])}&body=${encodeURIComponent(msg)}`;
      setSent(true);
    }}>
      <div><label className="label" htmlFor="topic">Topic</label>
        <select id="topic" className="field" value={t} onChange={(e) => setT(e.target.value)}>{Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      <div><label className="label" htmlFor="msg">Message</label><textarea id="msg" required minLength={10} rows={7} className="field" value={msg} onChange={(e) => setMsg(e.target.value)} /></div>
      <button className="h-12 w-full bg-forest text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory">Send</button>
    </form>
  );
}
