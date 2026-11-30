import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { DemoJob } from "@/lib/demo/match";
import { demo, type Stage } from "@/lib/demo/store";

export function JobActions({ job, stage }: { job: DemoJob; stage: Stage | undefined }) {
  const [message, setMessage] = useState("");
  function track(action: "Saved" | "Applied") {
    demo.track(job, action);
    setMessage(action === "Applied" ? "Application simulated" : "Job saved");
  }
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Button size="sm" onClick={() => track("Applied")}>
        Apply
      </Button>
      <Button size="sm" variant="outline" disabled={!!stage} onClick={() => track("Saved")}>
        Save job
      </Button>
      <span role="status" className="text-sm text-muted-foreground">
        {message || stage}
      </span>
    </div>
  );
}
