const messages = [
  "Made for NUST. Built around student living.",
  "Inspected listings carry a verified report — look for the green badge",
  "Swap, rent or give away — keep things in use on campus",
  "Contact details stay private until a request is accepted",
];

export function AnnouncementBar() {
  const loop = [...messages, ...messages];
  return (
    <div className="overflow-hidden bg-forest text-ivory">
      <div className="flex w-max animate-marquee py-2.5 motion-reduce:animate-none">
        {loop.map((m, i) => (
          <span key={i} className="flex items-center px-10 text-[11px] font-medium uppercase tracking-[0.2em]">
            {m}<span className="ml-20 text-ivory/40">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
