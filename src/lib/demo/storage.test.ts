import { expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";

it("imports v1 listings once and restores account data from disk with a fresh store", async () => {
  const fixture = {
    id: "old",
    companyId: "old-company",
    company: "Old Company",
    title: "Legacy listing",
    city: "Linköping",
    description: "",
    boosted: true,
    createdAt: 0,
    requirements: ["Databaser"],
  };
  const storage = new Map([
    [
      "launchpad_demo_v1",
      JSON.stringify({ version: 1, jobs: [fixture, { ...fixture, id: "j3", boosted: false }] }),
    ],
  ]);
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  });
  vi.stubGlobal("crypto", webcrypto);
  try {
    const { demo, seedJobs } = await import("./store");
    await demo.register("First", "first@example.org", "single-browser-password", "student");
    demo.upload("courses");
    const job = seedJobs()[0]!;
    demo.track(job, "Applied");
    demo.setStage(job.id, "Rejected");
    demo.logout();
    const raw = storage.get("launchpad_accounts_v2")!;
    expect(raw).not.toContain("single-browser-password");
    const saved = JSON.parse(raw);
    expect(saved.jobs).toHaveLength(12);
    expect(saved.jobs.find((j: { id: string }) => j.id === "old")).toMatchObject({
      boosted: true,
      requirements: ["Databases"],
    });
    expect(saved.jobs.find((j: { id: string }) => j.id === "j3")).toMatchObject({ boosted: false });
    vi.resetModules();
    const restored = await import("./store");
    expect(restored.currentAccount()).toBeUndefined();
    await restored.demo.login("FIRST@example.org", "single-browser-password");
    expect(restored.currentAccount()?.profile.courses).toContain("TDDE01");
    expect(restored.currentAccount()?.tracked).toEqual([{ job, stage: "Rejected" }]);
    restored.demo.setStage(job.id, "Applied");
    vi.resetModules();
    const reloaded = await import("./store");
    expect(reloaded.currentAccount()?.tracked).toEqual([{ job, stage: "Applied" }]);
    expect(JSON.parse(storage.get("launchpad_accounts_v2")!).jobs).toHaveLength(12);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("reserves paid slots per company and commits checkout only once", async () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  });
  vi.stubGlobal("crypto", webcrypto);
  try {
    vi.resetModules();
    const { demo, currentAccount, seedJobs } = await import("./store");
    const key = "launchpad_accounts_v2";
    const sample = seedJobs()[0]!;
    // An existing v2 account snapshot has neither the new listings nor publication reservations.
    storage.set(
      key,
      JSON.stringify({
        accounts: [],
        session: null,
        students: [],
        jobs: [{ ...sample, title: "Original title" }],
      }),
    );
    const company = await demo.register("Publisher", "publisher@example.org", "p", "company");
    const data = () => JSON.parse(storage.get(key)!) as { jobs: (typeof sample)[] };
    const mine = () => data().jobs.filter((j) => j.companyId === company.id);
    expect(data().jobs.find((j) => j.id === sample.id)?.title).toBe("Original title");
    expect(data().jobs.filter((j) => j.jobType === "internship")).toHaveLength(5);
    const publish = (n: number) =>
      demo.publish({
        title: "Listing " + n,
        description: "",
        city: "Town",
        requirements: ["Custom skill"],
      });
    for (let n = 1; n <= 3; n++) expect(publish(n)).toBe("published");
    for (let n = 4; n <= 10; n++) expect(publish(n)).toBe("reserved");
    expect(mine()).toHaveLength(3);
    expect(() => publish(11)).toThrow(/10/);
    demo.removePublication(currentAccount()!.publications[0]!.id);
    expect(publish(4)).toBe("reserved");
    demo.cart(mine()[0]!.id, true);
    expect(currentAccount()?.cart).toHaveLength(1);
    expect(currentAccount()?.publications).toHaveLength(7);
    const snapshot = storage.get(key)!;
    const overbooked = data();
    overbooked.jobs.push({ ...mine()[0]!, id: "extra" });
    storage.set(key, JSON.stringify(overbooked));
    expect(() => demo.pay()).toThrow(/10/);
    expect(currentAccount()?.cart).toHaveLength(1);
    storage.set(key, snapshot);
    demo.pay();
    demo.pay();
    expect(mine()).toHaveLength(10);
    expect(mine()[0]?.boosted).toBe(true);
    expect(() => publish(11)).toThrow(/10/);
    demo.logout();
    await demo.register("Second", "second@example.org", "p", "company");
    expect(publish(1)).toBe("published");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("scopes shared listing management, checkout and subscription access to a selected company", async () => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
  });
  vi.stubGlobal("crypto", webcrypto);
  try {
    vi.resetModules();
    const { demo, currentAccount, companyOwner, jobStatus, externalUrl } = await import("./store");
    const office = await demo.register("Owner", "owner@example.org", "owner-pass", "company");
    const input = {
      title: "Engineering thesis",
      city: "Linköping",
      description: "A thesis project",
      requirements: ["Python"],
    };
    expect(demo.publish(input, undefined, true)).toBe("draft");
    const jobs = () =>
      JSON.parse(values.get("launchpad_accounts_v2")!).jobs as import("./match").DemoJob[];
    const job = jobs().find((j) => j.companyId === office.id)!;
    expect(jobStatus(job)).toBe("draft");
    demo.logout();
    const other = await demo.register("Other", "other@example.org", "other-pass", "company");
    expect(() => demo.archive(job.id)).toThrow("Listing unavailable");
    expect(() => demo.publish(input, job.id)).toThrow("Listing unavailable");
    expect(() => demo.switchCompany(office.id)).toThrow();
    expect(() => demo.joinCompany(office.id, "incorrect")).toThrow();
    await expect(
      demo.register("Visitor", "visitor@example.org", "p", "company", {
        id: office.id,
        name: "",
        code: "bad",
      }),
    ).rejects.toThrow();
    demo.joinCompany(office.id, office.inviteCode!);
    expect(companyOwner(currentAccount()!).id).toBe(office.id);
    const when = Date.now() + 60000;
    expect(demo.publish({ ...input, publishAt: when }, job.id)).toBe("scheduled");
    const scheduled = jobs().find((j) => j.id === job.id)!;
    expect(jobStatus(scheduled, when - 1)).toBe("scheduled");
    expect(jobStatus(scheduled, when)).toBe("published");
    expect(scheduled.publisher).toBe("Owner");
    demo.enableSubscription();
    demo.switchCompany(other.id);
    expect(companyOwner(currentAccount()!).subscribed).toBeFalsy();
    demo.logout();
    await demo.login(other.email, "other-pass");
    expect(currentAccount()).toBeUndefined();
    await demo.login(other.email, "other-pass", office.id);
    expect(companyOwner(currentAccount()!).subscribed).toBe(true);
    demo.archive(job.id);
    expect(jobStatus(jobs().find((j) => j.id === job.id)!)).toBe("archived");
    expect(externalUrl("javascript:alert(1)")).toBeUndefined();
    expect(externalUrl("https://example.org/jobs")).toBe("https://example.org/jobs");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("requires the current password for account changes and erases saved student data on deletion", async () => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
  });
  vi.stubGlobal("crypto", webcrypto);
  try {
    vi.resetModules();
    const { demo, currentAccount } = await import("./store");
    const a = await demo.register("Student", "student@example.org", "old", "student");
    expect(a.profile.visible).toBeFalsy();
    const profile = {
      ...a.profile,
      visible: true,
      experiences: [
        {
          id: "one",
          kind: "Project" as const,
          title: "Sensor logger",
          description: "Built a logger",
          skills: ["Rust"],
        },
      ],
    };
    await expect(
      demo.saveStudent(profile, "contact@example.org", [], [], "bad", "new"),
    ).rejects.toThrow();
    await demo.saveStudent(profile, "contact@example.org", [], [], "old", "new");
    const { matchJob, skillSources } = await import("./match");
    expect(matchJob({ requirements: ["Rust"] }, currentAccount()!.profile).pct).toBe(100);
    expect(skillSources(profile)[0]?.sources).toContain("Project · Sensor logger");
    demo.interest("j1");
    expect(currentAccount()?.interested).toEqual(["j1"]);
    demo.logout();
    await expect(demo.login("contact@example.org", "old")).rejects.toThrow();
    await demo.login("contact@example.org", "new");
    await expect(demo.deleteStudent("old")).rejects.toThrow();
    await demo.deleteStudent("new");
    expect(currentAccount()).toBeUndefined();
    expect(values.get("launchpad_accounts_v2")).not.toContain("contact@example.org");
  } finally {
    vi.unstubAllGlobals();
  }
});
