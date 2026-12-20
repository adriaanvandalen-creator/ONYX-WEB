"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/toggle";
import { PERMISSIONS, PERMISSION_KEYS } from "@/lib/permissions";
import { useSave } from "./forms";

const ROLES = [["ADMIN", "Admin"], ["MODERATOR", "Moderator"], ["SUPPORT", "Support"]] as const;

export function PermissionMatrix({ initial, locked }: { initial: Record<string, boolean>; locked: boolean }) {
  const [v, setV] = useState(initial);
  const { save } = useSave();
  const change = async (role: string, key: string, allowed: boolean) => {
    const id = `${role}.${key}`;
    setV((p) => ({ ...p, [id]: allowed }));
    if ((await save("/api/dashboard/permissions", { method: "PUT", body: { role, key, allowed }, done: "Permission saved" })) === false) setV((p) => ({ ...p, [id]: !allowed }));
  };
  return (
    <div className="relative overflow-x-auto border bg-black">
      <table className="w-full min-w-[560px] text-left">
        <thead><tr className="text-sm text-muted"><th scope="col" className="px-5 py-3 font-medium">Can</th>{ROLES.map(([k, l]) => <th key={k} scope="col" className="w-28 px-3 py-3 text-center font-medium">{l}</th>)}</tr></thead>
        <tbody>{PERMISSION_KEYS.map((key) => <tr key={key} className="border-t"><th scope="row" className="px-5 py-3 font-normal">{PERMISSIONS[key]}</th>{ROLES.map(([role, label]) => <td key={role} className="px-3 py-3 text-center"><Switch aria-label={`${label}: ${PERMISSIONS[key]}`} checked={v[`${role}.${key}`]} disabled={locked} onCheckedChange={(c) => change(role, key, c)} className="inline-block align-middle" /></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
