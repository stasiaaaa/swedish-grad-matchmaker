import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useMemo, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LOOKING_FOR } from "@/lib/domain";
import { CITY_VIEWS } from "@/lib/map-data";
import { sortFeed } from "@/lib/demo/match";
import { demo, currentAccount, stages, type Stage, useDemo, invitations } from "@/lib/demo/store";
import { useListings } from "@/lib/demo/listings";
import { CompanyLogo } from "@/components/app/CompanyLogo";
import { MatchBadge } from "@/components/app/DemoMatch";
import { JobActions } from "@/components/app/JobActions";
import { StudentProfile } from "@/components/app/StudentProfile";
import { DetailPanel } from "@/components/app/DetailPanel";
import { ListingDetail } from "@/components/app/ListingDetail";
import type { OfficePin } from "@/components/app/OfficeMap";
const OfficeMap = lazy(() => import("@/components/app/OfficeMap"));
export const Route = createFileRoute("/demo/student")({
  validateSearch: z.object({
    view: z.enum(["profile", "tracked", "companies"]).optional(),
    job: z.string().optional(),
  }),
  component: StudentView,
});
const cities = [...Object.values(CITY_VIEWS), { label: "Norrköping", center: [58.59, 16.18] }];
const stageColors = ["bg-secondary", "bg-blue-100", "bg-amber-100", "bg-green-100", "bg-rose-100"];
function StudentView() {
  const state = useDemo(),
    a = currentAccount(state),
    jobs = useListings();
  const { view, job: id } = Route.useSearch(),
    navigate = Route.useNavigate();
  const [query, setQuery] = useState(""),
    [type, setType] = useState(""),
    [area, setArea] = useState(""),
    [interest, setInterest] = useState(""),
    [map, setMap] = useState(false);
  const feed = useMemo(
    () =>
      a
        ? sortFeed(jobs, a.profile).filter(
            ({ job }) =>
              (!type || (job.jobType ?? "full_time") === type) &&
              (!area || job.area === area) &&
              [job.title, job.city, job.company, ...job.requirements]
                .join(" ")
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
          )
        : [],
    [a, jobs, type, area, query],
  );
  const companies = new Map(jobs.map((j) => [j.companyId, j.company]));
  for (const c of invitations(state)) companies.set(c.id, c.name);
  const pins: OfficePin[] = [];
  if (map && !view)
    for (const [companyId, company] of companies) {
      const listings = feed.map((row) => row.job).filter((j) => j.companyId === companyId);
      const offices = state.accounts.find((o) => o.id === companyId)?.companyProfile?.offices ?? [];
      for (const office of offices) {
        const linked = listings.filter((j) => j.city.toLowerCase() === office.city.toLowerCase());
        if (linked.length || (!area && !query && !type))
          pins.push({ ...office, company, jobs: linked });
      }
      for (const j of listings) {
        if (offices.some((o) => o.city.toLowerCase() === j.city.toLowerCase())) continue;
        const coords =
          j.coordinates ??
          cities.find((c) => c.label.toLowerCase() === j.city.toLowerCase())?.center;
        if (!coords) continue;
        const pin = pins.find(
          (p) => p.company === company && p.lat === coords[0] && p.lng === coords[1],
        );
        if (pin) pin.jobs.push(j);
        else pins.push({ company, city: j.city, lat: coords[0]!, lng: coords[1]!, jobs: [j] });
      }
    }
  if (!a || a.role !== "student") return null;
  const close = () => void navigate({ search: view === "companies" ? { view } : {} }),
    select = (job: string) =>
      void navigate({ search: { ...(view === "companies" && { view }), job } });
  const selected = jobs.find((j) => j.id === id);
  if (view === "tracked")
    return (
      <main className="workspace">
        <h1>My jobs</h1>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {stages.map((s, i) => (
            <section key={s} className="rounded-xl border bg-card p-3">
              <h2 className={"rounded-lg p-2 font-bold " + stageColors[i]}>{s}</h2>
              {a.tracked
                .filter((x) => x.stage === s)
                .map(({ job }) => (
                  <div key={job.id} className="my-3 space-y-2">
                    <Link className="font-semibold" to="/demo/jobb/$id" params={{ id: job.id }}>
                      {jobs.find((j) => j.id === job.id)?.title ?? job.title}
                    </Link>
                    <p>{job.company}</p>
                    <select
                      aria-label={"Stage for " + job.title}
                      value={s}
                      onChange={(e) => demo.setStage(job.id, e.target.value as Stage)}
                    >
                      {stages.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </div>
                ))}
              {!a.tracked.some((x) => x.stage === s) && (
                <p className="p-2 text-sm text-muted-foreground">No jobs</p>
              )}
            </section>
          ))}
        </div>
      </main>
    );
  const directory = view === "companies";
  const interestsFor = (companyId: string) => [
    ...new Set([
      ...(state.accounts.find((o) => o.id === companyId)?.companyProfile?.interests ?? []),
      ...jobs.filter((j) => j.companyId === companyId).flatMap((j) => (j.area ? [j.area] : [])),
    ]),
  ];
  const dir = [...companies].filter(
    ([key]) =>
      !interest || interestsFor(key).some((i) => i.toLowerCase() === interest.toLowerCase()),
  );
  return (
    <main className="workspace space-y-4">
      <h1>{directory ? "Find companies" : "Find jobs"}</h1>
      {view === "profile" && <StudentProfile account={a} close={close} />}
      {directory ? (
        <label>
          Interest area
          <select value={interest} onChange={(e) => setInterest(e.target.value)}>
            <option value="">All interests</option>
            {[
              ...new Set([
                ...(a.profile.interests ?? []),
                ...[...companies.keys()].flatMap(interestsFor),
              ]),
            ]
              .sort()
              .map((v) => (
                <option key={v}>{v}</option>
              ))}
          </select>
        </label>
      ) : (
        <>
          <Input
            type="search"
            aria-label="Search jobs"
            placeholder="Search by title, company or skill"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {[{ key: "", label: "All jobs" }, ...LOOKING_FOR].map((t) => (
              <Button
                size="sm"
                key={t.key}
                variant={t.key === type ? "default" : "outline"}
                aria-pressed={t.key === type}
                onClick={() => setType(t.key)}
              >
                {t.key === "internship"
                  ? "Internships"
                  : t.key === "thesis"
                    ? "Master’s thesis"
                    : t.label}
              </Button>
            ))}
          </div>
          <div className="flex items-end gap-3">
            <label>
              Job area
              <select value={area} onChange={(e) => setArea(e.target.value)}>
                <option value="">All areas</option>
                {[...new Set(jobs.flatMap((j) => (j.area ? [j.area] : [])))].sort().map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <Button variant="outline" aria-pressed={map} onClick={() => setMap(!map)}>
              {map ? "Hide map" : "Office map"}
            </Button>
          </div>
          {map && (
            <>
              <p className="text-sm">
                Select a pin to explore offices and local listings. Locations without exact
                coordinates use the city centre.
              </p>
              <Suspense fallback={<p>Loading map…</p>}>
                <OfficeMap pins={pins} select={select} />
              </Suspense>
            </>
          )}
        </>
      )}
      <div className={selected ? "grid gap-4 md:grid-cols-2" : "space-y-3"}>
        <div className="space-y-3">
          {directory
            ? dir.map(([key, name]) => (
                <details key={key} className="rounded-xl border bg-card p-4">
                  <summary className="font-bold">{name}</summary>
                  <p>{interestsFor(key).join(" · ")}</p>
                  {jobs
                    .filter((j) => j.companyId === key)
                    .map((j) => (
                      <Link
                        className="block py-1 text-primary"
                        key={j.id}
                        to="/demo/student"
                        search={{ view: "companies", job: j.id }}
                      >
                        {j.title}
                      </Link>
                    ))}
                  {!jobs.some((j) => j.companyId === key) && <p>No active listings.</p>}
                </details>
              ))
            : feed.map(({ job, m, boosted }) => (
                <article
                  key={job.id}
                  className={
                    "rounded-2xl border bg-card p-4 hover:shadow-card " +
                    (boosted ? "border-highlight" : "")
                  }
                >
                  <Link className="block" to="/demo/student" search={{ job: job.id }}>
                    <div className="flex items-center gap-3">
                      {state.accounts.find((o) => o.id === job.companyId)?.companyProfile?.logo ? (
                        <img
                          className="size-11 rounded-xl object-contain"
                          src={
                            state.accounts.find((o) => o.id === job.companyId)?.companyProfile?.logo
                          }
                          alt=""
                        />
                      ) : (
                        <CompanyLogo name={job.company} />
                      )}
                      <div>
                        <strong>{job.title}</strong>
                        <p>
                          {job.company} · {job.city}
                        </p>
                      </div>
                    </div>
                    <p className="my-2 text-sm">
                      Missing skills ·{" "}
                      {m.reqs
                        .filter((r) => !r.met)
                        .map((r) => r.skill)
                        .join(", ") || "None listed"}
                    </p>
                    <MatchBadge m={m} />
                    {boosted && <strong className="ml-2">Boosted</strong>}
                  </Link>
                  <JobActions job={job} stage={a.tracked.find((x) => x.job.id === job.id)?.stage} />
                </article>
              ))}
          {!(directory ? dir : feed).length && <p>No matches.</p>}
        </div>
        {selected && (
          <DetailPanel title={selected.title} close={close}>
            <ListingDetail job={selected} account={a} />
          </DetailPanel>
        )}
      </div>
    </main>
  );
}
