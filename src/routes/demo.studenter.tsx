import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { DetailPanel } from "@/components/app/DetailPanel";
import { COURSE_BY_CODE } from "@/lib/demo/catalog";
import { LOOKING_FOR, lookingForLabel } from "@/lib/domain";
import { matchJob, skillSources, type DemoStudent } from "@/lib/demo/match";
import { companyId, currentAccount, useDemo } from "@/lib/demo/store";
import { matchLabel, RequirementList } from "@/components/app/DemoMatch";

export const Route = createFileRoute("/demo/studenter")({
  validateSearch: z.object({ job: z.string().optional() }),
  component: Students,
});

function Students() {
  const { job: jobId } = Route.useSearch();
  const st = useDemo();
  const account = currentAccount(st);
  const job = st.jobs.find((j) => j.id === jobId && account && j.companyId === companyId(account));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [preference, setPreference] = useState("");
  const [programme, setProgramme] = useState(""),
    [university, setUniversity] = useState(""),
    [skill, setSkill] = useState("");
  const profiles = st.accounts
    .filter((a) => a.role === "student" && a.profile.visible)
    .map((a) => ({
      ...a.profile,
      email: a.email,
      preferences: a.preferences,
    }));
  const pool = [...st.students, ...profiles];
  const school = (s: DemoStudent) => s.university ?? "Linköpings universitet";
  const rows = pool
    .filter(
      (s) =>
        (!programme || s.programme === programme) &&
        (!university || school(s) === university) &&
        (!skill || skillSources(s).some((k) => k.skill === skill)),
    )
    .filter((s) => !preference || s.preferences?.includes(preference))
    .filter((s) =>
      [s.name, s.programme, ...skillSources(s).map((k) => k.skill)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .map((s) => ({ s, m: job ? matchJob(job, s) : null }));
  const sel = rows.find(({ s }) => s.id === selectedId)?.s;
  if (job) rows.sort((a, b) => b.m!.pct - a.m!.pct);
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link to="/demo/foretag" className="text-sm text-primary">
        ← Company dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold">
        Find students ({rows.length}){job && ` · matches for ${job.title}`}
      </h1>
      <label className="mt-4 block">
        Search by name, programme or skill
        <input
          className="mt-1 block w-full rounded-lg border p-2"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <label className="mt-3 block">
        Job preference
        <select
          className="mt-1 block rounded-lg border p-2"
          value={preference}
          onChange={(e) => setPreference(e.target.value)}
        >
          <option value="">All preferences</option>
          {LOOKING_FOR.map((type) => (
            <option key={type.key} value={type.key}>
              {type.label}
            </option>
          ))}
        </select>
      </label>
      <div className="my-4 flex flex-wrap gap-3">
        {[
          {
            label: "Education",
            value: programme,
            set: setProgramme,
            choices: pool.map((s) => s.programme),
          },
          { label: "University", value: university, set: setUniversity, choices: pool.map(school) },
          {
            label: "Skill",
            value: skill,
            set: setSkill,
            choices: pool.flatMap((s) => skillSources(s).map((k) => k.skill)),
          },
        ].map((f) => (
          <label key={f.label}>
            {f.label}
            <select value={f.value} onChange={(e) => f.set(e.target.value)}>
              <option value="">All</option>
              {[...new Set(f.choices)].sort().map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {!rows.length && (
        <p role="status" className="mt-4">
          No students match your search and job preference.
        </p>
      )}
      <div className={sel ? "grid gap-4 md:grid-cols-2" : ""}>
        <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.map(({ s, m }) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSelectedId(s.id)}
                className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-secondary"
              >
                <span>
                  <span className="font-semibold">{s.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {s.programme} · Year {s.year}
                  </span>
                  <span className="block text-sm">
                    {s.preferences?.map((key) => lookingForLabel[key]).join(" · ") ||
                      "No preferences selected"}
                  </span>
                </span>
                {m && (
                  <span className="text-sm font-semibold tabular-nums">
                    {matchLabel(m)}
                    <span className="block font-normal">
                      {m.reqs
                        .filter((r) => r.met)
                        .map((r) => r.skill)
                        .join(", ") || "No matching skills"}
                    </span>
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        {sel && (
          <DetailPanel title={sel.name} close={() => setSelectedId(null)}>
            {sel.photo ? (
              <img alt="" className="size-16 rounded-full object-cover" src={sel.photo} />
            ) : (
              <span className="inline-grid size-12 place-items-center rounded-full bg-primary-soft">
                {sel.name.slice(0, 1)}
              </span>
            )}
            <h2 className="text-xl font-bold">{sel.name}</h2>
            <p>{sel.about}</p>
            {sel.email && <p>{sel.email}</p>}
            <p>Interests · {sel.interests?.join(", ") || "Unspecified"}</p>
            <p>Preferred work locations · {sel.locations?.join(", ") || "Unspecified"}</p>
            {st.students.some((student) => student.id === sel.id) && (
              <p>Fictional contact · {sel.id}@students.example.org</p>
            )}
            <p className="text-sm text-muted-foreground">
              {sel.programme} · {school(sel)} · Year {sel.year}
            </p>
            {job && (
              <section>
                <h2 className="font-bold">{job.title}</h2>
                <RequirementList m={matchJob(job, sel)} />
              </section>
            )}
            <p className="mt-2 font-semibold">Skills</p>
            <div className="flex flex-wrap gap-1.5">
              {skillSources(sel).map((k) => (
                <details key={k.skill} className="rounded-lg border px-2 py-1 text-sm">
                  <summary>{k.skill}</summary>
                  <p>{k.sources.join(", ")}</p>
                </details>
              ))}
            </div>
            <p className="mt-2 font-semibold">Completed courses</p>
            <ul className="text-sm">
              {sel.courses.map((c) => (
                <li key={c}>
                  {c} {COURSE_BY_CODE[c]?.name}
                </li>
              ))}
            </ul>
          </DetailPanel>
        )}
      </div>
    </main>
  );
}
