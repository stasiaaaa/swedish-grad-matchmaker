import { createFileRoute, Link } from "@tanstack/react-router";
import { currentAccount, useDemo } from "@/lib/demo/store";
import { useListings } from "@/lib/demo/listings";
import { ListingDetail } from "@/components/app/ListingDetail";
export const Route = createFileRoute("/demo/jobb/$id")({ component: JobView });
function JobView() {
  const { id } = Route.useParams();
  const a = currentAccount(useDemo());
  const jobs = useListings();
  if (a?.role !== "student") return null;
  const active = jobs.find((j) => j.id === id);
  const job = active ?? a.tracked.find((x) => x.job.id === id)?.job;
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <Link to="/demo/student">← Back to jobs</Link>
      {job ? (
        <ListingDetail job={job} account={a} active={!!active} />
      ) : (
        <p>Listing unavailable.</p>
      )}
    </main>
  );
}
