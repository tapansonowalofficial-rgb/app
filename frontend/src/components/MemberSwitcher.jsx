import React, { useState, useRef, useEffect } from "react";
import { useMember } from "@/context/MemberContext";
import { useAuth } from "@/context/AuthContext";
import { User, Users, ChevronDown, Check } from "lucide-react";

export default function MemberSwitcher() {
  const { user } = useAuth();
  const { active, setActive, members } = useMember();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const items = [
    { id: "self", name: user?.full_name || "Myself", relation: "You", Icon: User },
    ...members.map((m) => ({ id: m.id, name: m.full_name, relation: m.relation || "Family", Icon: Users })),
  ];
  const current = items.find((i) => i.id === active) || items[0];
  const Icon = current.Icon;

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} data-testid="member-switcher"
        aria-label="Switch active family member"
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 hover:border-emerald-400/30 transition">
        <span className="h-6 w-6 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center text-[#04111a] text-xs font-bold">
          {(current.name || "?").slice(0, 1).toUpperCase()}
        </span>
        <span className="text-xs font-medium hidden sm:inline">{current.name.split(" ")[0]}</span>
        <span className="hidden sm:inline text-[10px] uppercase tracking-widest text-white/40">· {current.relation}</span>
        <ChevronDown className="h-3.5 w-3.5 text-white/55" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 glass-strong rounded-xl p-2 z-50 fade-up" data-testid="member-dropdown">
          <div className="label-tag px-3 py-1.5">Active member</div>
          <ul className="space-y-1">
            {items.map((it) => (
              <li key={it.id}>
                <button onClick={() => { setActive(it.id); setOpen(false); }} data-testid={`member-option-${it.id}`}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                    active === it.id ? "bg-emerald-400/15 text-emerald-200" : "hover:bg-white/[0.05] text-white/85"
                  }`}>
                  <it.Icon className="h-4 w-4 text-white/65" />
                  <span className="flex-1 text-left truncate">{it.name}</span>
                  <span className="text-[10px] uppercase tracking-widest text-white/40">{it.relation}</span>
                  {active === it.id && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
