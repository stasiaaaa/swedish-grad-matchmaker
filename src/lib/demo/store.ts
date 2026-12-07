import { useSyncExternalStore } from "react";
import type { LookingFor } from "@/lib/domain";
import { skillLabel, norm } from "./catalog";
import { COURSES, type Course } from "./catalog";
import type { DemoJob, DemoStudent } from "./match";

export const DEMO_COMPANY = {
  id: "ostgota-digital",
  name: "Östgöta Digital AB",
  city: "Linköping",
};

/** What the simulated uploads add (no real file is read). */
export const SAMPLE_CV_SKILLS = ["Python", "React", "JavaScript", "Git", "SQL"];
export const SAMPLE_LADOK = ["TDDE44", "TDDE01", "TDDC17", "TDDD97", "TDDD37", "TATA24"];

const FIRST = [
  "Elsa",
  "Oscar",
  "Maja",
  "Liam",
  "Alva",
  "Hugo",
  "Ella",
  "William",
  "Wilma",
  "Noah",
  "Astrid",
  "Lucas",
  "Saga",
  "Elias",
  "Ebba",
  "Axel",
  "Freja",
  "Leo",
  "Agnes",
  "Isak",
  "Selma",
  "Viktor",
  "Linnea",
  "Albin",
  "Tilda",
];
const LAST = [
  "Lind",
  "Berg",
  "Holm",
  "Ek",
  "Sjöberg",
  "Nyström",
  "Wikström",
  "Lundqvist",
  "Forsberg",
  "Dahl",
  "Strand",
  "Hedlund",
  "Åberg",
  "Blom",
  "Falk",
];
const PROGRAMMES = [
  "Computer Science and Engineering",
  "Software Engineering",
  "Applied Physics and Electrical Engineering",
  "Industrial Engineering and Management",
  "Media Technology",
  "Information Technology",
];
const CV_POOL = [
  "Python",
  "React",
  "JavaScript",
  "TypeScript",
  "Git",
  "Docker",
  "SQL",
  "C++",
  "Java",
  "MATLAB",
  "Machine learning",
  "Project management",
  "Agile development",
  "Software testing",
  "Web development",
];

function rng(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
}
const pick = <T>(r: () => number, arr: T[], n: number) =>
  [...arr].sort(() => r() - 0.5).slice(0, n);

/** Exactly 50 fictional LiU students; deterministic so every reload produces the same people. */
export function seedStudents(): DemoStudent[] {
  const r = rng(42);
  const choices: LookingFor[][] = [
    ["internship", "thesis"],
    ["student_job"],
    ["graduate", "full_time"],
    [],
    ["thesis"],
    ["internship"],
  ];
  return Array.from({ length: 50 }, (_, i) => {
    const id = `s${String(i + 1).padStart(2, "0")}`;
    if (i === 0)
      return {
        id,
        name: "Elsa Lind",
        preferences: choices[0]!,
        programme: PROGRAMMES[0]!,
        year: 4,
        cvSkills: ["React"],
        courses: ["TDDD97"],
      };
    const name = `${FIRST[i % FIRST.length]} ${LAST[Math.floor(r() * LAST.length)]}`;
    return {
      id,
      name,
      programme: PROGRAMMES[Math.floor(r() * PROGRAMMES.length)]!,
      preferences: choices[i % choices.length]!,
      year: 1 + Math.floor(r() * 5),
      cvSkills: pick(r, CV_POOL, 2 + Math.floor(r() * 5)),
      courses: pick(r, COURSES, 2 + Math.floor(r() * 8)).map((x: Course) => x.code),
    };
  });
}

export function seedJobs(): DemoJob[] {
  const t = Date.UTC(2026, 10, 1);
  return [
    {
      id: "j1",
      area: "Software Engineering",
      jobType: "graduate",
      company: DEMO_COMPANY.name,
      companyId: DEMO_COMPANY.id,
      title: "Frontend engineering trainee",
      city: "Linköping",
      description: "Build web applications for clients in Östergötland.",
      requirements: ["React", "JavaScript", "Web development", "Software testing"],
      boosted: false,
      createdAt: t,
    },
    {
      id: "j2",
      area: "Software Engineering",
      jobType: "student_job",
      company: DEMO_COMPANY.name,
      companyId: DEMO_COMPANY.id,
      title: "Summer backend developer",
      city: "Norrköping",
      description: "Develop APIs and databases in an agile team.",
      requirements: ["SQL", "Databases", "Agile development"],
      boosted: false,
      createdAt: t + 1,
    },
    {
      id: "j3",
      area: "Embedded and Systems",
      jobType: "full_time",
      company: "Valla Systems AB",
      companyId: "valla",
      title: "Embedded systems engineer",
      city: "Linköping",
      description: "Develop flight control software for drones.",
      requirements: ["C++", "Control engineering", "Git", "Python"],
      boosted: true,
      createdAt: t + 2,
    },
    {
      id: "j4",
      area: "AI/ML and Data",
      jobType: "thesis",
      company: "Mjärdevi Analytics AB",
      companyId: "mjardevi",
      title: "Data science thesis",
      city: "Linköping",
      description: "Research forecasting models for energy data.",
      requirements: ["Python", "Machine learning", "Statistics", "Big data"],
      boosted: false,
      createdAt: t + 3,
    },
    {
      id: "example-5",
      area: "Embedded and Systems",
      companyId: "valla",
      company: "Valla Systems AB",
      title: "Embedded software internship",
      jobType: "internship",
      requirements: ["C++", "Software testing"],
      description: "Test embedded software on real-time controllers.",
      city: "Linköping",
      boosted: false,
      createdAt: 1793577600000,
    },
    {
      id: "example-6",
      area: "AI/ML and Data",
      companyId: "mjardevi",
      company: "Mjärdevi Analytics AB",
      title: "Data engineering internship",
      jobType: "internship",
      requirements: ["Python", "SQL"],
      description: "Design data pipelines for energy analysts.",
      city: "Linköping",
      boosted: false,
      createdAt: 1793577600001,
    },
    {
      id: "example-7",
      area: "Software Engineering",
      companyId: "ostgota-digital",
      company: "Östgöta Digital AB",
      title: "Product design internship",
      jobType: "internship",
      requirements: ["Prototyping", "Accessibility"],
      description: "Prototype accessible services with a product team.",
      city: "Linköping",
      boosted: false,
      createdAt: 1793577600002,
    },
    {
      id: "example-8",
      area: "Embedded and Systems",
      companyId: "valla",
      company: "Valla Systems AB",
      title: "Automation internship",
      jobType: "internship",
      requirements: ["MATLAB", "Control engineering"],
      description: "Evaluate control models in a simulation lab.",
      city: "Linköping",
      boosted: false,
      createdAt: 1793577600003,
    },
    {
      id: "example-9",
      area: "AI/ML and Data",
      companyId: "mjardevi",
      company: "Mjärdevi Analytics AB",
      title: "Machine learning internship",
      jobType: "internship",
      requirements: ["Machine learning", "Python", "Git"],
      description: "Compare forecasting models for city transport.",
      city: "Linköping",
      boosted: false,
      createdAt: 1793577600004,
    },
    {
      id: "example-10",
      area: "Software Engineering",
      companyId: "ostgota-digital",
      company: "Östgöta Digital AB",
      title: "Accessible interfaces thesis",
      jobType: "thesis",
      requirements: ["React", "Accessibility", "Statistics"],
      description: "Evaluate accessible interfaces in a user study.",
      city: "Linköping",
      boosted: false,
      createdAt: 1793577600005,
    },
    {
      id: "example-11",
      area: "Embedded and Systems",
      companyId: "valla",
      company: "Valla Systems AB",
      title: "Robotics simulation thesis",
      jobType: "thesis",
      requirements: ["C++", "MATLAB", "Linear algebra"],
      description: "Investigate numerical methods for mobile robots.",
      city: "Linköping",
      boosted: false,
      createdAt: 1793577600006,
    },
  ];
}

export const PUBLICATION_PRICE = 100;
export const BOOST_PRICE = 50;
export const FREE_LISTINGS = 3;
export const MAX_LISTINGS = 10;
export type Role = "company" | "student";
export const stages = ["Saved", "Applied", "Interview", "Offer", "Rejected"] as const;
export type Stage = (typeof stages)[number];
type TrackedJob = { job: DemoJob; stage: Stage };
export type Office = { city: string; lat: number; lng: number };
export type CompanyProfile = {
  skills: string[];
  types: string[];
  interests: string[];
  offices: Office[];
  logo?: string;
};
export type Attachment = {
  id: string;
  name: string;
  kind: "CV" | "Certificate" | "Document";
  data: string;
};
export type Account = {
  companyIds?: string[];
  activeCompany?: string;
  organisation?: string;
  inviteCode?: string;
  companyProfile?: CompanyProfile;
  subscribed?: boolean;
  attachments?: Attachment[];
  interested?: string[];
  activity?: Record<string, { views: number; clicks: number }>;
  id: string;
  role: Role;
  email: string;
  name: string;
  salt: string;
  verifier: string;
  profile: DemoStudent;
  preferences: string[];
  cart: string[];
  publications: (DemoJob & { restoreDraftOnCancel?: boolean })[];
  tracked: TrackedJob[];
};
type State = {
  accounts: Account[];
  session: string | null;
  students: DemoStudent[];
  jobs: DemoJob[];
};
const KEY = "launchpad_accounts_v2";
const initial: State = { accounts: [], session: null, students: seedStudents(), jobs: seedJobs() };
let cachedRaw: string | null | undefined;
let cached: State = initial;

function load(): State {
  if (typeof window === "undefined") return initial;
  const raw = localStorage.getItem(KEY);
  if (raw === cachedRaw) return cached;
  if (raw) {
    cached = JSON.parse(raw);
  } else {
    let legacy: { jobs?: DemoJob[] } | null = null;
    try {
      legacy = JSON.parse(localStorage.getItem("launchpad_demo_v1") || "null");
    } catch {
      /* An incomplete v1 snapshot has no listings to import. */
    }
    const jobs = new Map(initial.jobs.map((j) => [j.id, j]));
    for (const job of Array.isArray(legacy?.jobs) ? legacy.jobs : []) {
      const seed = jobs.get(job.id);
      jobs.set(job.id, {
        ...job,
        ...(seed && { title: seed.title, description: seed.description }),
        requirements: job.requirements.map(skillLabel),
        boosted: job.boosted,
      });
    }
    cached = { ...initial, jobs: [...jobs.values()] };
  }
  const jobs = new Map(cached.jobs.map((j) => [j.id, j]));
  for (const seed of initial.jobs) {
    const existing = jobs.get(seed.id);
    if (!existing) jobs.set(seed.id, seed);
    else if (existing.companyId === seed.companyId && (!existing.jobType || !existing.area))
      jobs.set(seed.id, {
        ...existing,
        area: existing.area ?? seed.area ?? "",
        jobType: existing.jobType ?? seed.jobType ?? "full_time",
      });
  }
  cached = {
    ...cached,
    jobs: [...jobs.values()],
    students: cached.students.map((student) =>
      student.preferences
        ? student
        : {
            ...student,
            preferences: initial.students.find((seed) => seed.id === student.id)?.preferences ?? [],
          },
    ),
    accounts: cached.accounts.map((a) => ({ ...a, publications: a.publications ?? [] })),
  };
  cachedRaw = raw;
  return cached;
}
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}
function save(s: State) {
  const raw = JSON.stringify(s);
  localStorage.setItem(KEY, raw);
  cachedRaw = raw;
  cached = s;
  notify();
}
export function currentAccount(s = load()) {
  return s.accounts.find((a) => a.id === s.session);
}
export function useDemo() {
  return useSyncExternalStore(subscribe, load, () => initial);
}
export const homeFor = (role: Role) => (role === "company" ? "/demo/foretag" : "/demo/student");
function requireAccount(role: Role) {
  const a = currentAccount();
  if (!a || a.role !== role) throw new Error("Please log in with the appropriate profile.");
  return a;
}
function update(a: Account, changes: Partial<Account>, jobs = load().jobs) {
  const s = load();
  save({
    ...s,
    jobs,
    accounts: s.accounts.map((account) =>
      account.id === a.id ? { ...account, ...changes } : account,
    ),
  });
}
async function verify(password: string, salt: string) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", bytes.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: bytes.encode(salt), iterations: 210000 },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits), (n) => n.toString(16).padStart(2, "0")).join("");
}
export const companyId = (a: Account) => a.activeCompany ?? a.id;
export const memberships = (a: Account) => a.companyIds ?? [a.id];
export function companyOwner(a: Account, s = load()) {
  const owner = s.accounts.find((o) => o.role === "company" && o.id === companyId(a));
  if (!owner || !memberships(a).includes(owner.id)) throw new Error("Company membership required.");
  return owner;
}
export function invitations(s: State) {
  return s.accounts
    .filter((a) => a.role === "company" && memberships(a).includes(a.id))
    .map((a) => ({ id: a.id, name: a.organisation ?? a.name }));
}
export const jobStatus = (j: DemoJob, now = Date.now()) =>
  j.status === "scheduled" && (j.publishAt ?? Infinity) <= now
    ? "published"
    : (j.status ?? "published");
export function externalUrl(value?: string) {
  try {
    const url = new URL(value ?? "");
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
type ListingInput = Pick<
  DemoJob,
  | "title"
  | "city"
  | "description"
  | "requirements"
  | "area"
  | "workMode"
  | "sourceUrl"
  | "jobType"
  | "applicationDetails"
  | "publishAt"
>;
function reservedFor(id: string) {
  return load()
    .accounts.flatMap((a) => a.publications)
    .filter((j) => j.companyId === id).length;
}
function usesSlot(j: DemoJob) {
  return j.status !== "draft" && j.status !== "archived";
}
export const demo = {
  async register(
    name: string,
    email: string,
    password: string,
    role: Role,
    company?: { id?: string; name: string; code?: string },
  ) {
    const username = email.trim().toLowerCase();
    if (!name.trim() || !username || !password)
      throw new Error("Enter a name, email and password.");
    const id = crypto.randomUUID(),
      salt = crypto.randomUUID();
    const verifier = await verify(password, salt);
    const s = load();
    if (s.accounts.some((a) => a.email === username))
      throw new Error("A profile with this email already exists.");
    const owner = company?.id
      ? s.accounts.find(
          (a) => a.id === company.id && a.role === "company" && memberships(a).includes(a.id),
        )
      : undefined;
    if (company?.id && (!owner?.inviteCode || owner.inviteCode !== company.code?.trim()))
      throw new Error("Ask a company member for the current invitation code.");
    const account: Account = {
      ...(role === "company" && {
        companyIds: [owner?.id ?? id],
        activeCompany: owner?.id ?? id,
        ...(!owner && {
          organisation: company?.name.trim() || name.trim(),
          inviteCode: crypto.randomUUID(),
        }),
      }),
      id,
      email: username,
      name: name.trim(),
      role,
      salt,
      verifier,
      profile: {
        id,
        name: name.trim(),
        programme: PROGRAMMES[0]!,
        year: 1,
        email: username,
        university: "Linköpings universitet",
        cvSkills: [],
        courses: [],
      },
      preferences: [],
      tracked: [],
      cart: [],
      publications: [],
    };
    save({ ...s, accounts: [...s.accounts, account], session: id });
    return account;
  },
  async login(email: string, password: string, selected?: string) {
    const a = load().accounts.find((account) => account.email === email.trim().toLowerCase());
    if (!a || (await verify(password, a.salt)) !== a.verifier)
      throw new Error("Incorrect email or password.");
    if (a.role === "company" && memberships(a).length > 1 && !selected) return a;
    if (selected && !memberships(a).includes(selected))
      throw new Error("Company membership required.");
    const state = load();
    save({
      ...state,
      session: a.id,
      accounts: state.accounts.map((o) =>
        o.id === a.id && selected ? { ...o, activeCompany: selected } : o,
      ),
    });
    return a;
  },
  logout() {
    save({ ...load(), session: null });
  },
  joinCompany(id: string, code: string) {
    const a = requireAccount("company");
    const owner = load().accounts.find(
      (o) => o.id === id && o.role === "company" && memberships(o).includes(o.id),
    );
    if (!owner?.inviteCode || owner.inviteCode !== code.trim())
      throw new Error("Invalid company invitation.");
    update(a, { companyIds: [...new Set([...memberships(a), id])], activeCompany: id });
  },
  switchCompany(id: string) {
    const a = requireAccount("company");
    if (!memberships(a).includes(id)) throw new Error("Company membership required.");
    update(a, { activeCompany: id });
  },
  companyProfile(profile: CompanyProfile) {
    update(companyOwner(requireAccount("company")), { companyProfile: profile });
  },
  enableSubscription() {
    update(companyOwner(requireAccount("company")), { subscribed: true });
  },
  inviteCode() {
    const owner = companyOwner(requireAccount("company"));
    if (!owner.inviteCode) update(owner, { inviteCode: crypto.randomUUID() });
  },
  async saveStudent(
    profile: DemoStudent,
    email: string,
    preferences: string[],
    attachments: Attachment[],
    currentPassword: string,
    newPassword: string,
  ) {
    const a = requireAccount("student");
    const username = email.trim().toLowerCase();
    if (!username || !profile.name.trim()) throw new Error("Enter your name and email.");
    let credentials = {};
    if (newPassword || username !== a.email) {
      if ((await verify(currentPassword, a.salt)) !== a.verifier)
        throw new Error("Enter your current password.");
      if (newPassword) {
        const salt = crypto.randomUUID();
        credentials = { salt, verifier: await verify(newPassword, salt) };
      }
    }
    if (requireAccount("student").id !== a.id) throw new Error("Your session changed.");
    if (load().accounts.some((o) => o.id !== a.id && o.email === username))
      throw new Error("Email already in use.");
    update(a, {
      name: profile.name.trim(),
      email: username,
      preferences,
      attachments,
      profile: { ...profile, id: a.id, email: username, preferences },
      ...credentials,
    });
  },
  async deleteStudent(password: string) {
    const a = requireAccount("student");
    if ((await verify(password, a.salt)) !== a.verifier || requireAccount("student").id !== a.id)
      throw new Error("Enter your current password.");
    const state = load();
    save({ ...state, session: null, accounts: state.accounts.filter((o) => o.id !== a.id) });
  },
  interest(id: string) {
    const a = requireAccount("student");
    const list = a.interested ?? [];
    update(a, { interested: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
  },
  record(id: string, field: "views" | "clicks") {
    const a = requireAccount("student");
    const counts = a.activity?.[id] ?? { views: 0, clicks: 0 };
    update(a, { activity: { ...a.activity, [id]: { ...counts, [field]: counts[field] + 1 } } });
  },
  untrack(id: string) {
    const a = requireAccount("student");
    update(a, { tracked: a.tracked.filter((x) => x.job.id !== id) });
  },
  profile(changes: Partial<Pick<DemoStudent, "programme" | "year">>) {
    const a = requireAccount("student");
    update(a, { profile: { ...a.profile, ...changes } });
  },
  preferences(preferences: string[]) {
    update(requireAccount("student"), { preferences });
  },
  upload(field: "cvSkills" | "courses") {
    const a = requireAccount("student");
    const sample = field === "courses" ? SAMPLE_LADOK : SAMPLE_CV_SKILLS;
    const existing = a.profile[field];
    const added = sample.filter((item) => !existing.some((x) => norm(x) === norm(item)));
    update(a, { profile: { ...a.profile, [field]: [...existing, ...added] } });
    return added;
  },
  publish(job: ListingInput, existingId?: string, draft = false) {
    const a = requireAccount("company"),
      owner = companyOwner(a);
    const jobs = load().jobs;
    const existing = existingId
      ? jobs.find((j) => j.id === existingId && j.companyId === owner.id)
      : undefined;
    if (existingId && !existing) throw new Error("Listing unavailable.");
    if (job.sourceUrl && !externalUrl(job.sourceUrl))
      throw new Error("Enter an HTTP or HTTPS listing URL.");
    if (job.publishAt !== undefined && !Number.isFinite(job.publishAt))
      throw new Error("Invalid publication time.");
    const published = jobs.filter((j) => j.companyId === owner.id && usesSlot(j)).length;
    const needsSlot = !draft && (!existing || !usesSlot(existing));
    if (needsSlot && published + reservedFor(owner.id) >= MAX_LISTINGS)
      throw new Error("All 10 listing slots are used or reserved.");
    const listing: DemoJob = {
      ...job,
      id: existing?.id ?? crypto.randomUUID(),
      company: owner.organisation ?? owner.name,
      companyId: owner.id,
      publisher: existing?.publisher ?? a.name,
      boosted: existing?.boosted ?? false,
      createdAt: existing?.createdAt ?? Date.now(),
      status: draft
        ? "draft"
        : job.publishAt && job.publishAt > Date.now()
          ? "scheduled"
          : "published",
    };
    const other = jobs.filter((j) => j.id !== listing.id);
    if (needsSlot && published >= FREE_LISTINGS) {
      update(
        a,
        { publications: [...a.publications, { ...listing, restoreDraftOnCancel: !!existing }] },
        other,
      );
      return "reserved";
    }
    update(a, {}, [...other, listing]);
    return draft ? "draft" : listing.status === "scheduled" ? "scheduled" : "published";
  },
  archive(id: string) {
    const owner = companyOwner(requireAccount("company"));
    const s = load();
    if (!s.jobs.some((j) => j.id === id && j.companyId === owner.id))
      throw new Error("Listing unavailable.");
    save({
      ...s,
      jobs: s.jobs.map((j) => (j.id === id ? { ...j, status: "archived" } : j)),
      accounts: s.accounts.map((a) => ({ ...a, cart: a.cart.filter((x) => x !== id) })),
    });
  },
  removePublication(id: string) {
    const a = requireAccount("company");
    const listing = a.publications.find((j) => j.id === id && j.companyId === companyId(a));
    if (!listing) return;
    update(
      a,
      { publications: a.publications.filter((j) => j.id !== id) },
      listing.restoreDraftOnCancel
        ? [...load().jobs, { ...listing, status: "draft" }]
        : load().jobs,
    );
  },
  cart(id: string, add: boolean) {
    const a = requireAccount("company");
    if (
      !load().jobs.some(
        (j) =>
          j.id === id && j.companyId === companyId(a) && jobStatus(j) === "published" && !j.boosted,
      )
    )
      return;
    const cart = a.cart.filter((x) => x !== id);
    update(a, { cart: add ? [...cart, id] : cart });
  },
  pay() {
    const a = requireAccount("company");
    const jobs = load().jobs;
    const pending = a.publications.filter(
      (j) => j.companyId === companyId(a) && !jobs.some((old) => old.id === j.id),
    );
    if (
      pending.length &&
      jobs.filter((j) => j.companyId === companyId(a) && usesSlot(j)).length + pending.length >
        MAX_LISTINGS
    )
      throw new Error("Checkout exceeds the 10-listing limit. Remove a publication and try again.");
    update(
      a,
      {
        cart: a.cart.filter((id) => !jobs.some((j) => j.id === id && j.companyId === companyId(a))),
        publications: a.publications.filter((j) => j.companyId !== companyId(a)),
      },
      jobs
        .map((j) =>
          j.companyId === companyId(a) && jobStatus(j) === "published" && a.cart.includes(j.id)
            ? { ...j, boosted: true }
            : j,
        )
        .concat(pending),
    );
  },
  setStage(id: string, stage: Stage) {
    const a = requireAccount("student");
    update(a, {
      tracked: a.tracked.map((entry) => (entry.job.id === id ? { ...entry, stage } : entry)),
    });
  },
  track(job: DemoJob, stage: "Saved" | "Applied") {
    const a = requireAccount("student");
    const existing = a.tracked.find((x) => x.job.id === job.id);
    if (existing && (stage === "Saved" || (stage === "Applied" && existing.stage !== "Saved")))
      return;
    update(a, { tracked: [...a.tracked.filter((x) => x.job.id !== job.id), { job, stage }] });
  },
};
