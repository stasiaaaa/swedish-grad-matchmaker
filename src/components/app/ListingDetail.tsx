import { useEffect, useRef } from "react";
import { eligibleBoost, matchJob, type DemoJob } from "@/lib/demo/match";
import { currentAccount, demo, useDemo, type Account } from "@/lib/demo/store";
import { workModeLabel, lookingForLabel } from "@/lib/domain";
import { MatchBadge, RequirementList } from "@/components/app/DemoMatch";
import { JobActions } from "@/components/app/JobActions";
export function ListingDetail({
  job,
  account,
  active = true,
}: {
  job: DemoJob;
  account: Account;
  active?: boolean;
}) {
  const last = useRef("");
  useEffect(() => {
    if (active && last.current !== job.id) {
      last.current = job.id;
      demo.record(job.id, "views");
    }
  }, [job.id, active]);
  const m = matchJob(job, account.profile);
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">{job.title}</h2>
      <p>
        {job.company} · {job.city}
        {eligibleBoost(job, m) && " · Boosted"}
      </p>
      <p>
        {[job.area, workModeLabel[job.workMode ?? ""], lookingForLabel[job.jobType ?? ""]]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p>
        Missing skills ·{" "}
        {m.reqs
          .filter((r) => !r.met)
          .map((r) => r.skill)
          .join(", ") || "None listed"}
      </p>
      <MatchBadge m={m} />
      <p className="whitespace-pre-line">{job.description}</p>
      {job.applicationDetails && <p>{job.applicationDetails}</p>}
      {active ? (
        <JobActions
          details
          job={job}
          stage={account.tracked.find((x) => x.job.id === job.id)?.stage}
        />
      ) : (
        <p>This listing is closed.</p>
      )}
      <h3 className="font-bold">Skill requirements and relevant LiU courses</h3>
      <RequirementList m={m} />
    </div>
  );
}
