"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { blankDay, type Day, type Flag } from "@/engine/types";
import { choosePlan, type DayPatch, loadRecord, type PlanChoice, saveDay } from "@/lib/actions";
import { type LocalDate, localDate } from "@/lib/dates";
import type { Record } from "@/lib/record";

const KEY = ["record"];

/**
 * The record, changed on screen the moment someone taps. The logic is pure, so
 * Joe's reading updates in the same instant. If a save fails we ask the database
 * what's true, rather than guess. A red flag stays on screen even if saving it failed.
 */
export function useRecord(initial: Record) {
  const cache = useQueryClient();
  const [failed, setFailed] = useState(false);
  const [unsavedFlags, setUnsavedFlags] = useState<{ [day: LocalDate]: Flag[] }>({});
  const { data } = useQuery({
    queryKey: KEY,
    queryFn: async () => (await loadRecord()) ?? initial,
    initialData: initial,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const show = async (change: (r: Record) => Record) => {
    if (cache.isMutating() === 1) setFailed(false);
    await cache.cancelQueries({ queryKey: KEY });
    cache.setQueryData<Record>(KEY, (r) => change(r ?? initial));
  };
  // Wait for the last save to finish, so a refetch can't hide one still on its way.
  const settle = () => {
    if (cache.isMutating() === 1) cache.invalidateQueries({ queryKey: KEY });
  };

  const day = useMutation({
    mutationFn: saveDay,
    retry: 1,
    onMutate: (patch: DayPatch) => show((r) => ({ ...r, days: changeDay(r.days, patch) })),
    onError: (_, patch) => {
      setFailed(true);
      const { flags } = patch;
      if (flags?.length) setUnsavedFlags((u) => ({ ...u, [patch.day]: flags }));
    },
    onSuccess: (_, patch) => {
      if (patch.flags) setUnsavedFlags(({ [patch.day]: _saved, ...rest }) => rest);
    },
    onSettled: settle,
  });

  const plan = useMutation({
    mutationFn: choosePlan,
    onMutate: (choice: PlanChoice) =>
      show((r) => ({
        ...r,
        plans: [...r.plans.filter((p) => p.cueId !== choice.cueId), choice],
      })),
    onError: () => setFailed(true),
    onSettled: settle,
  });

  const days = Object.entries(unsavedFlags).reduce(
    (all, [d, flags]) => changeDay(all, { day: d, flags }),
    data.days,
  );
  return { record: { ...data, days }, logDay: day.mutate, choose: plan.mutate, failed };
}

/** The same rules the server applies when it saves a day. */
export function changeDay(days: Day[], patch: DayPatch): Day[] {
  const next = { ...(days.find((d) => d.day === patch.day) ?? blankDay(patch.day)), ...patch };
  if (next.medication !== "missed") next.reason = null;
  if (patch.medication !== undefined || patch.gut !== undefined) {
    next.recalled = patch.day < localDate(new Date(), zone());
  }
  return [...days.filter((d) => d.day !== patch.day), next].sort((a, b) =>
    a.day.localeCompare(b.day),
  );
}

const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Today's date where the person is. Rolls over if the app is left open past midnight. */
export function useToday(initial: LocalDate): LocalDate {
  const [day, setDay] = useState(initial);
  useEffect(() => {
    const check = () => setDay(localDate(new Date(), zone()));
    check();
    const timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return day;
}
