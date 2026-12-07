import { ExternalLink, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { DemoJob } from "@/lib/demo/match";
import { currentAccount, demo, externalUrl, type Stage, useDemo } from "@/lib/demo/store";
export function JobActions({
  job,
  stage,
  details = false,
}: {
  job: DemoJob;
  stage: Stage | undefined;
  details?: boolean;
}) {
  const a = currentAccount(useDemo());
  const url = externalUrl(job.sourceUrl ?? job.applicationDetails);
  const interested = a?.interested?.includes(job.id) ?? false;
  const apply = () => {
    demo.track(job, "Applied");
    demo.record(job.id, "clicks");
    toast.success(url ? "Application link opened." : "Application simulated");
  };
  return (
    <div className="my-3 flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        aria-pressed={!!stage}
        onClick={() => {
          if (stage) demo.untrack(job.id);
          else demo.track(job, "Saved");
          toast.success(stage ? "Removed from My jobs." : "Job saved.");
        }}
      >
        <Star className={stage ? "fill-current" : ""} />
        {stage ? "Unsave job" : "Save job"}
      </Button>
      {details && (
        <>
          {url ? (
            <Button size="sm" asChild>
              <a href={url} target="_blank" rel="noopener noreferrer" onClick={apply}>
                Apply <ExternalLink size={16} />
              </a>
            </Button>
          ) : (
            <Button size="sm" onClick={apply}>
              Apply
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            aria-pressed={interested}
            onClick={() => {
              demo.interest(job.id);
              toast.success(
                interested ? "Interest withdrawn." : "Interest shared with the company.",
              );
            }}
          >
            {interested ? "Withdraw interest" : "I'm interested"}
          </Button>
          <p className="w-full text-xs text-muted-foreground">
            Expressing interest shares your name and contact email with this company.
          </p>
        </>
      )}
    </div>
  );
}
