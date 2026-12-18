"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { DeletePermissionState } from "@/lib/admin/delete-permission";

interface AdminDeletePermissionContextValue {
  permission: DeletePermissionState;
  now: number;
  setPermission: (permission: DeletePermissionState) => void;
}

const AdminDeletePermissionContext =
  createContext<AdminDeletePermissionContextValue | null>(null);

export function AdminDeletePermissionProvider({
  initialState,
  children,
}: {
  initialState: DeletePermissionState;
  children: ReactNode;
}) {
  const [permission, setPermission] =
    useState<DeletePermissionState>(initialState);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const expiresAt = permission.expiresAt;
    if (!permission.enabled || expiresAt === null) return;

    const updateTime = () => {
      const current = Date.now();
      setNow(current);
      if (current >= expiresAt) {
        setPermission({
          enabled: false,
          expiresAt,
          status: "expired",
        });
      }
    };

    updateTime();
    const interval = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(interval);
  }, [permission.enabled, permission.expiresAt]);

  return (
    <AdminDeletePermissionContext.Provider
      value={{ permission, now, setPermission }}
    >
      {children}
    </AdminDeletePermissionContext.Provider>
  );
}

export function useAdminDeletePermission() {
  const context = useContext(AdminDeletePermissionContext);
  if (!context) {
    throw new Error(
      "useAdminDeletePermission must be used within AdminDeletePermissionProvider.",
    );
  }
  return context;
}
