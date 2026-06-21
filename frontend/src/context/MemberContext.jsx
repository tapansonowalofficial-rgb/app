import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const MemberContext = createContext({ active: "self", setActive: () => {}, members: [], activeLabel: "Myself" });

export function MemberProvider({ children }) {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [active, setActiveState] = useState(() => localStorage.getItem("hid_active_member") || "self");

  useEffect(() => {
    if (!user || user.role === "doctor") return;
    api.get("/family/members").then((r) => setMembers(r.data)).catch(() => setMembers([]));
  }, [user]);

  const setActive = (v) => {
    setActiveState(v);
    if (v === "self") localStorage.removeItem("hid_active_member");
    else localStorage.setItem("hid_active_member", v);
  };

  const activeLabel = active === "self"
    ? (user?.full_name?.split(" ")[0] || "Myself")
    : (members.find((m) => m.id === active)?.full_name?.split(" ")[0] || "Member");

  const value = useMemo(
    () => ({ active, setActive, members, activeLabel }),
    [active, members, activeLabel]
  );

  return (
    <MemberContext.Provider value={value}>
      {children}
    </MemberContext.Provider>
  );
}

export const useMember = () => useContext(MemberContext);

/** Convert active member id to query param for backend filtering. */
export function memberParam(active) {
  if (!active || active === "self") return undefined;
  return active;
}
