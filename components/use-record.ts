"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { blankDay } from "@/engine/types";
import { choosePlan, type DayPatch, loadRecord, type PlanChoice, saveDay } from "@/lib/actions";
import { type LocalDate, localDate } from "@/lib/dates";
import type { Record } from "@/lib/record";

const KEY = ["record"];

/**
 * The record, changed on screen the moment someone taps and put back if saving
 * fails. The logic is pure, so Joe's reading updates in the same instant.
 */
export function useRecord(initial: Record) {
  const cache = useQueryClient();
  const { data } = useQuery({
    queryKey: KEY,
    queryFn: async () => (await loadRecord()) ?? initial,
    initialData: initial,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const optimistic = (change: (r: Record) => Record) => async () => {
    await cache.cancelQueries({ queryKey: KEY });
    const before = cache.getQueryData<Record>(KEY) ?? initial;
    cache.setQueryData<Record>(KEY, change(before));
    return before;
  };
  const undo = (_error: unknown, _input: unknown, before: Record | undefined) =>
    cache.setQueryData(KEY, before);

  const day = useMutation({
    mutationFn: saveDay,
    onMutate: (patch: DayPatch) =>
      optimistic((r) => {
        const old = r.days.find((d) => d.day === patch.day) ?? blankDay(patch.day);
        const now = localDate(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
        const next = { ...old, ...patch, recalled: patch.day < now };
        if (next.medication !== "missed") next.reason = null;
        const rest = r.days.filter((d) => d.day !== patch.day);
        return { ...r, days: [...rest, next].sort((a, b) => a.day.localeCompare(b.day)) };
      })(),
    onError: undo,
  });

  const plan = useMutation({
    mutationFn: choosePlan,
    onMutate: (choice: PlanChoice) =>
      optimistic((r) => ({
        ...r,
        plans: [...r.plans.filter((p) => p.cueId !== choice.cueId), choice],
      }))(),
    onError: undo,
  });

  return {
    record: data,
    logDay: day.mutate,
    choose: plan.mutate,
    failed: day.isError || plan.isError,
  };
}

/** Today's date where the person is. Rolls over if the app is left open past midnight. */
export function useToday(initial: LocalDate): LocalDate {
  const [day, setDay] = useState(initial);
  useEffect(() => {
    const check = () =>
      setDay(localDate(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone));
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
