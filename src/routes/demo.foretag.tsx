import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { z } from "zod";
import { CATALOG_SKILLS, norm } from "@/lib/demo/catalog";
import type { DemoJob } from "@/lib/demo/match";
import { LOOKING_FOR, ROLE_TYPES, WORK_MODES, workModeLabel, lookingForLabel } from "@/lib/domain";
import {
  FREE_LISTINGS,
  MAX_LISTINGS,
  BOOST_PRICE,
  PUBLICATION_PRICE,
  companyOwner,
  currentAccount,
  demo,
  useDemo,
  externalUrl,
  jobStatus,
} from "@/lib/demo/store";
import { CompanySettings, CompanyInfo, CompanyStats } from "@/components/app/CompanyWorkspace";
export const Route = createFileRoute("/demo/foretag")({
  validateSearch: z.object({
    cart: z.boolean().optional(),
    view: z.enum(["company", "stats", "info"]).optional(),
  }),
  component: CompanyView,
});
function CompanyView() {
  const state = useDemo(),
    a = currentAccount(state),
    navigate = Route.useNavigate(),
    { view, cart } = Route.useSearch();
  const [editing, setEditing] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000 * 15);
    return () => clearInterval(timer);
  }, []);
  if (a?.role !== "company") return null;
  const owner = companyOwner(a, state),
    name = owner.organisation ?? owner.name;
  const jobs = state.jobs
    .filter((j) => j.companyId === owner.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  const pending = a.publications.filter((j) => j.companyId === owner.id);
  const boosts = jobs.filter(
    (j) => !j.boosted && a.cart.includes(j.id) && jobStatus(j) === "published",
  );
  const total = pending.length * PUBLICATION_PRICE + boosts.length * BOOST_PRICE;
  const used = jobs.filter((j) => ["published", "scheduled"].includes(jobStatus(j))).length;
  const students = state.accounts.filter((a) => a.role === "student");
  const listing = jobs.find((j) => j.id === editing);
  return (
    <main className="workspace space-y-4">
      {view === "company" ? (
        <CompanySettings key={owner.id} account={a} />
      ) : view === "info" ? (
        <CompanyInfo />
      ) : view === "stats" ? (
        <CompanyStats account={a} jobs={jobs} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1>{name}</h1>
              <p>My jobs</p>
            </div>
            <Button onClick={() => setEditing("new")}>
              <Plus />
              Create job listing
            </Button>
          </div>
          {editing && (
            <JobForm
              key={editing}
              listing={listing}
              paid={
                used >= FREE_LISTINGS &&
                (!listing || ["draft", "archived"].includes(jobStatus(listing)))
              }
              onDone={() => setEditing(null)}
            />
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {(["published", "scheduled", "draft", "archived"] as const).map((status) => {
              const group = jobs.filter((j) => jobStatus(j, now) === status);
              return (
                <section className="workspace-card" key={status}>
                  <h2 className="capitalize">
                    {status} ({group.length})
                  </h2>
                  {!group.length && <p>No {status} listings.</p>}
                  {group.map((j) => {
                    const interested = students.filter((s) => s.interested?.includes(j.id));
                    return (
                      <article key={j.id} className="space-y-2 border-t py-3">
                        <h3 className="font-bold">{j.title}</h3>
                        <p>
                          {j.city} · {workModeLabel[j.workMode ?? ""]}
                        </p>
                        <p>
                          Publisher ·{" "}
                          {j.publisher ??
                            state.accounts.find((ac) => ac.id === j.companyId)?.name ??
                            j.company}
                        </p>
                        <p>
                          {students.filter((s) => s.tracked.some((x) => x.job.id === j.id)).length}{" "}
                          saved
                        </p>
                        {status === "scheduled" && (
                          <p>Publishes {new Date(j.publishAt!).toLocaleString()}</p>
                        )}
                        <details>
                          <summary>Interested students ({interested.length})</summary>
                          {interested.map((s) => (
                            <p key={s.id}>
                              {s.name} · {s.email}
                            </p>
                          ))}
                        </details>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={() => setEditing(j.id)}>
                            Edit listing
                          </Button>
                          {status !== "archived" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                demo.archive(j.id);
                                toast.success("Listing archived.");
                              }}
                            >
                              Archive
                            </Button>
                          )}
                          <Button size="sm" variant="outline" asChild>
                            <Link to="/demo/studenter" search={{ job: j.id }}>
                              Find matching students
                            </Link>
                          </Button>
                          {status === "published" && (
                            <Button
                              size="sm"
                              disabled={j.boosted}
                              onClick={() => {
                                demo.cart(j.id, true);
                                void navigate({ search: { cart: true } });
                              }}
                            >
                              {j.boosted ? "Boost active" : "Add boost to cart"}
                            </Button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </section>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground">
            {used} active or scheduled · {MAX_LISTINGS} available slots per company
          </p>
        </>
      )}
      <Sheet
        open={!!cart}
        onOpenChange={(o) => {
          if (!o) void navigate({ search: view ? { view } : {} });
        }}
      >
        <SheetContent className="space-y-4 overflow-auto">
          <SheetTitle>Cart</SheetTitle>
          <SheetDescription>
            Simulated checkout for {name}. Select Pay to finalize your purchase.
          </SheetDescription>
          {pending.map((j) => (
            <div key={j.id}>
              Publication · {j.title} · SEK {PUBLICATION_PRICE}{" "}
              <Button size="sm" variant="ghost" onClick={() => demo.removePublication(j.id)}>
                Remove
              </Button>
            </div>
          ))}
          {boosts.map((j) => (
            <div key={j.id}>
              Boost · {j.title} · SEK {BOOST_PRICE}{" "}
              <Button size="sm" variant="ghost" onClick={() => demo.cart(j.id, false)}>
                Remove
              </Button>
            </div>
          ))}
          {!total && <p>Your cart is empty.</p>}
          <p>Total · SEK {total}</p>
          <Button
            disabled={!total}
            onClick={() => {
              try {
                demo.pay();
                toast.success("Payment complete.");
                void navigate({ search: {} });
              } catch (err) {
                toast.error((err as Error).message);
              }
            }}
          >
            Pay
          </Button>
        </SheetContent>
      </Sheet>
    </main>
  );
}
function JobForm({
  onDone,
  paid,
  listing,
}: {
  onDone: () => void;
  paid: boolean;
  listing?: DemoJob | undefined;
}) {
  const [title, setTitle] = useState(listing?.title ?? "");
  const [city, setCity] = useState(listing?.city ?? "Linköping");
  const [applicationDetails, setApplicationDetails] = useState(
    listing?.sourceUrl ?? externalUrl(listing?.applicationDetails) ?? "",
  );
  const [jobType, setJobType] = useState(listing?.jobType ?? "full_time");
  const [desc, setDesc] = useState(listing?.description ?? "");
  const [reqs, setReqs] = useState<string[]>(listing?.requirements ?? []);
  const [area, setArea] = useState(listing?.area ?? ROLE_TYPES[0]);
  const [mode, setMode] = useState(listing?.workMode ?? "onsite");
  const [when, setWhen] = useState(() => {
    if (!listing?.publishAt || jobStatus(listing) !== "scheduled") return "";
    const d = new Date(listing.publishAt);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [preview, setPreview] = useState(false);
  const [tag, setTag] = useState("");
  const add = (s: string) => {
    const v = s.trim();
    if (v && !reqs.some((r) => norm(r) === norm(v))) setReqs([...reqs, v]);
    setTag("");
  };
  const requirements =
    tag.trim() && !reqs.some((r) => norm(r) === norm(tag)) ? [...reqs, tag.trim()] : reqs;
  const suggestions = CATALOG_SKILLS.filter(
    (s) => !reqs.some((r) => norm(r) === norm(s)) && (!tag || norm(s).includes(norm(tag))),
  ).slice(0, 12);
  const persist = (draft: boolean) => {
    if (!title.trim()) {
      toast.error("Enter a job title.");
      return;
    }
    if (!draft && (!city.trim() || !externalUrl(applicationDetails) || !requirements.length)) {
      toast.error("Enter a city, external listing URL and at least one required skill.");
      return;
    }
    if (!draft && when && Date.parse(when) <= Date.now()) {
      toast.error("Choose a future publication time.");
      return;
    }
    try {
      const result = demo.publish(
        {
          title: title.trim(),
          city: city.trim(),
          description: desc,
          jobType,
          area,
          workMode: mode,
          sourceUrl: applicationDetails.trim() || undefined,
          requirements,
          ...(when && { publishAt: Date.parse(when) }),
        },
        listing?.id,
        draft,
      );
      toast.success(
        result === "reserved"
          ? "Listing reserved. Pay in your cart to publish."
          : result === "draft"
            ? "Draft saved."
            : result === "scheduled"
              ? "Publication scheduled."
              : "Listing published.",
      );
      onDone();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  if (preview)
    return (
      <section className="workspace-card">
        <h2>Listing preview</h2>
        <h3 className="text-xl font-bold">{title}</h3>
        <p>
          {city} · {workModeLabel[mode]} · {area} · {lookingForLabel[jobType]}
        </p>
        <p className="whitespace-pre-line">{desc}</p>
        <p>Required skills · {requirements.join(", ")}</p>
        <p>Apply at {applicationDetails}</p>
        {when && <p>Publishes {new Date(when).toLocaleString()}</p>}
        <div className="flex gap-2">
          <Button onClick={() => persist(false)}>
            {paid ? "Add publication to cart" : when ? "Schedule publication" : "Publish listing"}
          </Button>
          <Button variant="outline" onClick={() => setPreview(false)}>
            Back to editing
          </Button>
        </div>
      </section>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!requirements.length || !externalUrl(applicationDetails)) {
          toast.error("Enter an HTTP or HTTPS link and at least one skill.");
          return;
        }
        setPreview(true);
      }}
      className="mt-6 grid gap-6 rounded-2xl border border-border bg-card p-5 "
    >
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="t">Job title</Label>
          <Input id="t" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="c">City</Label>
          <Input id="c" value={city} onChange={(e) => setCity(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="apply">External job listing URL</Label>
          <Input
            id="apply"
            type="url"
            placeholder="https://company.example/jobs/role"
            value={applicationDetails}
            onChange={(e) => setApplicationDetails(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job-type">Job type</Label>
          <select
            id="job-type"
            className="block w-full rounded-lg border p-2"
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
          >
            {LOOKING_FOR.map((type) => (
              <option key={type.key} value={type.key}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
        <label>
          Job area
          <select value={area} onChange={(e) => setArea(e.target.value)}>
            {ROLE_TYPES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label>
          Workplace
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            {WORK_MODES.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Schedule publication (optional, local time)
          <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        <div className="space-y-1.5">
          <Label htmlFor="d">Description</Label>
          <Textarea id="d" value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="r">Skill requirements</Label>
          <div className="flex flex-wrap gap-1.5">
            {reqs.map((r) => (
              <span
                key={r}
                className="flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold"
              >
                {r}
                <button
                  type="button"
                  aria-label={`Remove ${r}`}
                  onClick={() => setReqs(reqs.filter((x) => x !== r))}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
          <Input
            id="r"
            placeholder="Enter a skill and press Enter"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(tag);
              }
            }}
          />
          <Button type="button" variant="outline" disabled={!tag.trim()} onClick={() => add(tag)}>
            Add skill
          </Button>
          <div className="flex flex-wrap gap-1">
            {suggestions.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => add(s)}
                className="rounded-full border border-border px-2 py-0.5 text-xs hover:border-primary"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="submit">Preview listing</Button>
          {(!listing || listing.status === "draft") && (
            <Button type="button" variant="outline" onClick={() => persist(true)}>
              Save draft
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
