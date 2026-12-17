"use client";
import { useAuth } from "@clerk/nextjs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

/** A fresh cache per account, so signing out can never leave someone else's day on screen. */
export function Providers({ children }: { children: React.ReactNode }) {
  const { userId } = useAuth();
  return <Cache key={userId}>{children}</Cache>;
}

function Cache({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
