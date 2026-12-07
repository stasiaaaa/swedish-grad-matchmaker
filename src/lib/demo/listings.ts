import { useQuery } from "@tanstack/react-query";
import { jobsQuery, type JobRow } from "@/lib/queries";
import { type DemoJob } from "./match";
import { useEffect, useState } from "react";
import { jobStatus, useDemo } from "./store";

export function publicListing(row: JobRow): DemoJob {
  return {
    id: row.id,
    jobType: row.looking_for,
    companyId: row.company_id,
    company: row.company?.name ?? "",
    title: row.title,
    city: row.location_label || row.company?.city || "",
    description: row.description || row.summary || "",
    area: row.role_type || "",
    workMode: row.work_mode || "",
    ...(row.lat != null &&
      row.lng != null && { coordinates: [row.lat, row.lng] as [number, number] }),
    requirements: row.required_skills ?? [],
    boosted: false,
    createdAt: Date.parse(row.posted_at || row.last_seen_at),
    sourceUrl: row.source_url || undefined,
  };
}
export function useListings() {
  const state = useDemo();
  const imported = useQuery({ ...jobsQuery(), retry: false, staleTime: 60000 });
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const next = Math.min(
      ...state.jobs
        .filter((j) => j.status === "scheduled" && (j.publishAt ?? 0) > now)
        .map((j) => j.publishAt!),
    );
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.min(2147483647, Math.max(1, next - Date.now())),
    );
    return () => clearTimeout(timer);
  }, [state.jobs, now]);
  return [
    ...state.jobs.filter((j) => jobStatus(j, Math.max(now, Date.now())) === "published"),
    ...(imported.data || []).map(publicListing),
  ];
}
