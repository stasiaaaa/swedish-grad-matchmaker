import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { PasswordField } from "./PasswordField";
import { SampleUploads } from "./SampleUploads";
import { LOOKING_FOR, PROGRAMMES, ROLE_TYPES } from "@/lib/domain";
import { COURSE_BY_CODE } from "@/lib/demo/catalog";
import { type Experience, skillSources } from "@/lib/demo/match";
import {
  demo,
  SAMPLE_CV_SKILLS,
  SAMPLE_LADOK,
  type Account,
  type Attachment,
} from "@/lib/demo/store";

import { splitList, readUpload } from "@/lib/demo/profile-fields";
const tabs = ["General", "Studies", "Experiences", "Documents"] as const;
export function StudentProfile({ account, close }: { account: Account; close: () => void }) {
  const me = account.profile;
  const [tab, setTab] = useState<(typeof tabs)[number]>("General");
  const [photo, setPhoto] = useState(me.photo ?? "");
  const [files, setFiles] = useState(account.attachments ?? []);
  const [experiences, setExperiences] = useState(me.experiences ?? []);
  const [courses, setCourses] = useState(me.courses);
  const [cvSkills, setCvSkills] = useState(me.cvSkills);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const val = (k: string) => String(f.get(k) ?? "").trim();
    setError("");
    setBusy(true);
    try {
      const program = val("programme"),
        name = val("name");
      if (!program || !name || !val("email"))
        throw new Error("Complete your name, email and programme before saving.");
      if (f.get("newPassword") !== f.get("repeatPassword"))
        throw new Error("New passwords must match.");
      const rows = experiences.map((e) => ({
        ...e,
        title: val(e.id + "title"),
        description: val(e.id + "description"),
        skills: splitList(val(e.id + "skills")),
      }));
      if (rows.some((r) => !r.title || !r.description || !r.skills.length))
        throw new Error("Give each experience a title, description and skills.");
      await demo.saveStudent(
        {
          ...me,
          name,
          photo,
          about: val("about"),
          locations: splitList(val("locations")),
          interests: splitList(val("interests")),
          strengths: splitList(val("strengths")),
          visible: f.has("visible"),
          university: val("university"),
          programme: program,
          year: Number(val("year")),
          specialisation: val("specialisation"),
          experiences: rows,
          courses,
          cvSkills,
        },
        val("email"),
        f.getAll("preference").map(String),
        files,
        String(f.get("currentPassword")),
        String(f.get("newPassword")),
      );
      toast.success("Profile saved.");
      close();
    } catch (err) {
      setError(
        err instanceof DOMException && err.name === "QuotaExceededError"
          ? "Browser storage is full. Remove a document and save again."
          : (err as Error).message,
      );
    } finally {
      setBusy(false);
    }
  }
  async function upload(file: File | undefined, kind: Attachment["kind"] | "Photo") {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      if (kind === "Photo" && !["image/jpeg", "image/png", "image/webp"].includes(file.type))
        throw new Error("Choose a JPEG, PNG or WebP photo.");
      const data = await readUpload(file, kind === "Photo" ? 256 * 1024 : 2 * 1024 * 1024);
      if (kind === "Photo") setPhoto(data);
      else
        setFiles((prev) => [
          ...prev.filter((f) => kind !== "CV" || f.kind !== "CV"),
          { id: crypto.randomUUID(), kind, name: file.name, data },
        ]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const sample = (old: string[], items: string[], set: (v: string[]) => void) => {
    const added = items.filter((x) => !old.includes(x));
    set([...old, ...added]);
    return added;
  };
  return (
    <Sheet
      open
      onOpenChange={(o) => {
        if (!o) close();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetTitle>Edit profile</SheetTitle>
        <SheetDescription>Manage the information in your student profile.</SheetDescription>
        <nav aria-label="Profile sections" className="my-4 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Button
              key={t}
              size="sm"
              variant={t === tab ? "default" : "outline"}
              aria-pressed={t === tab}
              onClick={() => setTab(t)}
            >
              {t}
            </Button>
          ))}
        </nav>
        <form onSubmit={submit} className="space-y-4">
          <section hidden={tab !== "General"} className="space-y-3">
            <label>
              Name
              <Input name="name" defaultValue={me.name} />
            </label>
            <label>
              Contact email
              <Input name="email" type="email" defaultValue={account.email} />
            </label>
            <label>
              Profile picture
              <Input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={busy}
                onChange={(e) => void upload(e.target.files?.[0], "Photo")}
              />
            </label>
            {photo && (
              <img className="size-16 rounded-full object-cover" src={photo} alt="Your profile" />
            )}
            <label>
              About you
              <Textarea name="about" defaultValue={me.about} />
            </label>
            <label>
              Preferred work locations (comma-separated)
              <Input name="locations" defaultValue={me.locations?.join(", ")} />
            </label>
            <label>
              Interest areas (comma-separated)
              <Input name="interests" list="areas" defaultValue={me.interests?.join(", ")} />
            </label>
            <datalist id="areas">
              {ROLE_TYPES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </datalist>
            <label>
              Strengths (comma-separated)
              <Input name="strengths" defaultValue={me.strengths?.join(", ")} />
            </label>
            <fieldset>
              <legend>Job preferences</legend>
              {LOOKING_FOR.map((p) => (
                <label key={p.key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="preference"
                    value={p.key}
                    defaultChecked={account.preferences.includes(p.key)}
                  />
                  {p.label}
                </label>
              ))}
            </fieldset>
            <label>
              <input type="checkbox" name="visible" defaultChecked={me.visible} /> Show my profile
              and contact email in company searches
            </label>
            <details>
              <summary>Account settings</summary>
              <PasswordField name="currentPassword" label="Current password" required={false} />
              <PasswordField name="newPassword" label="New password" signup required={false} />
              <PasswordField
                name="repeatPassword"
                label="Confirm new password"
                signup
                required={false}
              />
              <Button type="button" variant="destructive" onClick={() => setDeleting(true)}>
                Delete account
              </Button>
              {deleting && (
                <div>
                  <p>
                    This deletes your profile, documents and saved jobs from this browser. Enter
                    your current password above to confirm.
                  </p>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={async (e) => {
                      try {
                        const form = e.currentTarget.form!;
                        await demo.deleteStudent(String(new FormData(form).get("currentPassword")));
                        toast.success("Account deleted.");
                      } catch (err) {
                        setError((err as Error).message);
                      }
                    }}
                  >
                    Confirm deletion
                  </Button>
                </div>
              )}
            </details>
          </section>
          <section hidden={tab !== "Studies"} className="space-y-3">
            <label>
              University
              <Input name="university" defaultValue={me.university ?? "Linköpings universitet"} />
            </label>
            <label>
              Programme
              <Input name="programme" list="programmes" defaultValue={me.programme} />
            </label>
            <datalist id="programmes">
              {PROGRAMMES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </datalist>
            <label>
              Year
              <select name="year" defaultValue={me.year}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Master’s specialisation
              <Input name="specialisation" defaultValue={me.specialisation} />
            </label>
            <h3>CV and Ladok</h3>
            <SampleUploads
              onCv={() => sample(cvSkills, SAMPLE_CV_SKILLS, setCvSkills)}
              onLadok={() => sample(courses, SAMPLE_LADOK, setCourses)}
            />
            {courses.map((c) => (
              <p key={c}>
                <a href={COURSE_BY_CODE[c]?.url}>
                  {c} {COURSE_BY_CODE[c]?.name}
                </a>
              </p>
            ))}
            {skillSources({ ...me, cvSkills, courses }).map((x) => (
              <p key={x.skill}>
                {x.skill} · {x.sources.join(", ")}
              </p>
            ))}
          </section>
          <section hidden={tab !== "Experiences"} className="space-y-3">
            {experiences.map((e) => (
              <fieldset className="space-y-2 rounded-xl border p-3" key={e.id}>
                <legend>{e.kind}</legend>
                <label>
                  Title
                  <Input name={e.id + "title"} defaultValue={e.title} />
                </label>
                <label>
                  Description
                  <Textarea name={e.id + "description"} defaultValue={e.description} />
                </label>
                <label>
                  Skills (comma-separated)
                  <Input name={e.id + "skills"} defaultValue={e.skills.join(", ")} />
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setExperiences(experiences.filter((x) => x.id !== e.id))}
                >
                  Remove experience
                </Button>
              </fieldset>
            ))}
            {(["Project", "Engagement", "Summer job"] as Experience["kind"][]).map((kind) => (
              <Button
                type="button"
                key={kind}
                variant="outline"
                onClick={() =>
                  setExperiences([
                    ...experiences,
                    { id: crypto.randomUUID(), kind, title: "", description: "", skills: [] },
                  ])
                }
              >
                Add {kind.toLowerCase()}
              </Button>
            ))}
          </section>
          <section hidden={tab !== "Documents"} className="space-y-3">
            <p>Files stay in this browser. Maximum 2 MB per document.</p>
            {(["CV", "Certificate", "Document"] as const).map((kind) => (
              <label key={kind}>
                {kind}
                <Input
                  type="file"
                  accept=".pdf,.docx,.png,.jpg,.jpeg"
                  disabled={busy}
                  onChange={(e) => void upload(e.target.files?.[0], kind)}
                />
              </label>
            ))}
            {files.map((f) => (
              <div key={f.id} className="flex items-center justify-between">
                <a href={f.data} download={f.name}>
                  {f.kind} · {f.name}
                </a>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFiles(files.filter((x) => x.id !== f.id))}
                >
                  Remove
                </Button>
              </div>
            ))}
          </section>
          {error && <p role="alert">{error}</p>}
          <Button disabled={busy}>Save changes</Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
