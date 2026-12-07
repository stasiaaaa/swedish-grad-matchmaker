import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LOOKING_FOR } from "@/lib/domain";
import {
  companyOwner,
  demo,
  invitations,
  memberships,
  useDemo,
  FREE_LISTINGS,
  BOOST_PRICE,
  PUBLICATION_PRICE,
  type Account,
  type Office,
} from "@/lib/demo/store";
import { readUpload, splitList } from "@/lib/demo/profile-fields";
import { type DemoJob, skillSources } from "@/lib/demo/match";

export function CompanySettings({ account }: { account: Account }) {
  const state = useDemo(),
    owner = companyOwner(account, state),
    p = owner.companyProfile;
  const [offices, setOffices] = useState<Office[]>(p?.offices ?? []),
    [code, setCode] = useState(false),
    [logo, setLogo] = useState(p?.logo ?? ""),
    [busy, setBusy] = useState(false);
  const choices = invitations(state),
    mine = memberships(account);
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      demo.companyProfile({
        logo,
        skills: splitList(String(f.get("skills"))),
        interests: splitList(String(f.get("interests"))),
        types: f.getAll("type").map(String),
        offices: offices.map((_, i) => ({
          city: String(f.get("city" + i)).trim(),
          lat: Number(f.get("lat" + i)),
          lng: Number(f.get("lng" + i)),
        })),
      });
      toast.success("Company profile saved.");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }
  return (
    <div className="space-y-5">
      <h1>My company</h1>
      <h2 className="text-xl font-bold">{owner.organisation ?? owner.name}</h2>
      <form onSubmit={save} className="workspace-card">
        <label>
          Company logo
          <Input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBusy(true);
              try {
                if (!["image/png", "image/jpeg", "image/webp"].includes(f.type))
                  throw new Error("Choose a PNG, JPEG or WebP logo.");
                setLogo(await readUpload(f, 256 * 1024));
              } catch (err) {
                toast.error((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        {logo && <img src={logo} className="size-12 object-contain" alt="Company logo" />}
        <label>
          Skills we look for (comma-separated)
          <Input name="skills" defaultValue={p?.skills.join(", ")} />
        </label>
        <label>
          Interest areas (comma-separated)
          <Input name="interests" defaultValue={p?.interests.join(", ")} />
        </label>
        <fieldset>
          <legend>Jobs we offer</legend>
          {LOOKING_FOR.map((t) => (
            <label key={t.key} className="mr-3 inline-flex gap-1">
              <input
                name="type"
                value={t.key}
                type="checkbox"
                defaultChecked={p?.types.includes(t.key)}
              />
              {t.label}
            </label>
          ))}
        </fieldset>
        <h3>Office locations</h3>
        {offices.map((o, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-3">
            <label>
              Office city
              <Input
                name={"city" + i}
                required
                value={o.city}
                onChange={(e) =>
                  setOffices(offices.map((v, k) => (k === i ? { ...v, city: e.target.value } : v)))
                }
              />
            </label>
            {(["lat", "lng"] as const).map((k) => (
              <label key={k}>
                {k === "lat" ? "Latitude" : "Longitude"}
                <Input
                  type="number"
                  step="any"
                  min={k === "lat" ? -90 : -180}
                  max={k === "lat" ? 90 : 180}
                  name={k + i}
                  required
                  value={Number.isFinite(o[k]) ? o[k] : ""}
                  onChange={(e) =>
                    setOffices(
                      offices.map((v, n) => (n === i ? { ...v, [k]: e.target.valueAsNumber } : v)),
                    )
                  }
                />
              </label>
            ))}
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOffices(offices.filter((_, k) => k !== i))}
            >
              Remove office
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => setOffices([...offices, { city: "", lat: NaN, lng: NaN }])}
        >
          Add office
        </Button>
        <Button disabled={busy}>Save company profile</Button>
      </form>
      <section className="workspace-card">
        <h2>Accounts with profile and listing access</h2>
        {state.accounts
          .filter((a) => a.role === "company" && memberships(a).includes(owner.id))
          .map((a) => (
            <p key={a.id}>
              {a.name} · {a.email}
            </p>
          ))}
        <Button
          variant="outline"
          onClick={() => {
            demo.inviteCode();
            setCode(!code);
          }}
        >
          {code ? "Hide invitation code" : "Show invitation code"}
        </Button>
        {code && (
          <p>
            Share with a colleague joining this browser workspace. <code>{owner.inviteCode}</code>
          </p>
        )}
      </section>
      {mine.length > 1 && (
        <label>
          Switch company
          <select value={owner.id} onChange={(e) => demo.switchCompany(e.target.value)}>
            {choices
              .filter((c) => mine.includes(c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </label>
      )}
      {choices.some((c) => !mine.includes(c.id)) && (
        <form
          className="workspace-card"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              demo.joinCompany(String(f.get("company")), String(f.get("code")));
              toast.success("Company joined.");
            } catch (err) {
              toast.error((err as Error).message);
            }
          }}
        >
          <h2>Join another company</h2>
          <label>
            Company
            <select name="company" required>
              {choices
                .filter((c) => !mine.includes(c.id))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Invitation code
            <Input name="code" required />
          </label>
          <Button>Join company</Button>
        </form>
      )}
    </div>
  );
}
export function CompanyInfo() {
  const s = useDemo(),
    students = s.students.length + s.accounts.filter((a) => a.role === "student").length;
  return (
    <section className="workspace-card">
      <h1>Information</h1>
      <h2>Publishing</h2>
      <p>
        Your first {FREE_LISTINGS} active listings are free. Each additional listing costs SEK{" "}
        {PUBLICATION_PRICE}.
      </p>
      <h2>Boost</h2>
      <p>
        A boost costs SEK {BOOST_PRICE}. After checkout, the listing appears ahead of standard
        listings for students who meet more than a quarter of its requirements.
      </p>
      <h2>LaunchPad users in this browser</h2>
      <p>
        {students} students · {s.students.length + s.accounts.length} total users, including
        fictional demo profiles.
      </p>
    </section>
  );
}
function Distribution({ title, values }: { title: string; values: string[] }) {
  const counts = new Map<string, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return (
    <section className="workspace-card">
      <h2>{title}</h2>
      {!counts.size && <p>No data yet.</p>}
      {[...counts]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([v, n]) => (
          <div key={v}>
            <span>
              {v} · {n}
            </span>
            <progress
              aria-label={v}
              className="block w-full accent-primary"
              value={n}
              max={Math.max(...counts.values())}
            />
          </div>
        ))}
    </section>
  );
}
export function CompanyStats({ account, jobs }: { account: Account; jobs: DemoJob[] }) {
  const state = useDemo(),
    owner = companyOwner(account, state);
  const [checkout, setCheckout] = useState(false);
  if (!owner.subscribed)
    return (
      <section className="workspace-card">
        <h1>Stats</h1>
        <h2>Subscription required</h2>
        <p>
          An active company subscription unlocks listing performance and student interest reports.
        </p>
        {checkout ? (
          <>
            <p>
              Confirm a simulated subscription purchase for {owner.organisation ?? owner.name}. No
              payment details are required.
            </p>
            <Button
              onClick={() => {
                demo.enableSubscription();
                toast.success("Demo subscription active.");
              }}
            >
              Finalize demo purchase
            </Button>
            <Button variant="ghost" onClick={() => setCheckout(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <Button onClick={() => setCheckout(true)}>Subscribe to stats</Button>
        )}
      </section>
    );
  const students = state.accounts.filter((a) => a.role === "student"),
    ids = new Set(jobs.map((j) => j.id));
  const engaged = students.filter((s) => s.interested?.some((id) => ids.has(id)));
  const rows = jobs
    .map((j) => ({
      job: j,
      saves: students.filter((a) => a.tracked.some((x) => x.job.id === j.id)).length,
      interest: students.filter((a) => a.interested?.includes(j.id)).length,
      views: students.reduce((n, a) => n + (a.activity?.[j.id]?.views ?? 0), 0),
      readers: students.filter((a) => (a.activity?.[j.id]?.views ?? 0) > 0).length,
      clicks: students.reduce((n, a) => n + (a.activity?.[j.id]?.clicks ?? 0), 0),
    }))
    .sort((a, b) => b.interest - a.interest || b.saves - a.saves);
  return (
    <div className="space-y-4">
      <h1>Stats</h1>
      <section className="workspace-card">
        <h2>Listing performance</h2>
        <p>
          {rows.reduce((n, r) => n + r.views, 0)} detail views ·{" "}
          {rows.reduce((n, r) => n + r.clicks, 0)} apply clicks · {engaged.length} interested
          students
        </p>
        <div className="overflow-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                {["Listing", "Views", "Unique readers", "Apply clicks", "Saves", "Interested"].map(
                  (t) => (
                    <th key={t}>{t}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.job.id}>
                  <th>{r.job.title}</th>
                  <td>{r.views}</td>
                  <td>{r.readers}</td>
                  <td>{r.clicks}</td>
                  <td>{r.saves}</td>
                  <td>{r.interest}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="grid gap-3 md:grid-cols-3">
        <Distribution
          title="Skills of interested students"
          values={engaged.flatMap((a) => skillSources(a.profile).map((k) => k.skill))}
        />
        <Distribution title="Study programmes" values={engaged.map((a) => a.profile.programme)} />
        <Distribution
          title="Interest areas"
          values={engaged.flatMap((a) => a.profile.interests ?? [])}
        />
      </div>
    </div>
  );
}
