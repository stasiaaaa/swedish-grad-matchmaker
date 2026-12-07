import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordField } from "@/components/app/PasswordField";
import { demo, invitations, memberships, useDemo, type Role } from "@/lib/demo/store";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({
    mode: z.enum(["signin", "signup"]).optional(),
    redirect: z.string().optional(),
  }),
  component: AuthPage,
});
function AuthPage() {
  const signup = Route.useSearch().mode === "signup";
  const [role, setRole] = useState<Role>("student");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const companies = invitations(useDemo());
  const [company, setCompany] = useState("");
  const [choices, setChoices] = useState<string[]>([]);
  const title = signup ? "Create profile" : "Log in";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email")),
      password = String(data.get("password"));
    setBusy(true);
    setError("");
    try {
      if (signup) {
        if (password !== data.get("confirm")) throw new Error("Passwords must match.");
        const name = [data.get("first"), data.get("last")].join(" ").trim();
        await demo.register(
          name,
          email,
          password,
          role,
          role === "company"
            ? {
                name: String(data.get("organisation") ?? ""),
                ...(company !== "new" && { id: company, code: String(data.get("code")) }),
              }
            : undefined,
        );
      } else {
        const a = await demo.login(
          email,
          password,
          String(data.get("workspace") ?? "") || undefined,
        );
        if (a.role === "company") setChoices(memberships(a));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open your profile.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">Your LaunchPad profile is saved in this browser.</p>
      <form
        key={title}
        className="my-5 grid gap-4 rounded-2xl border bg-card p-6"
        onSubmit={submit}
      >
        {signup && (
          <>
            <fieldset>
              <legend>Profile type</legend>
              {(["student", "company"] as const).map((r) => (
                <label key={r} className="mr-4 inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="role"
                    checked={role === r}
                    onChange={() => setRole(r)}
                  />
                  {r === "company" ? "Company" : "Student"}
                </label>
              ))}
            </fieldset>
            <label>
              First name
              <Input name="first" autoComplete="given-name" required />
            </label>
            <label>
              Last name
              <Input name="last" autoComplete="family-name" required />
            </label>
            {role === "company" && (
              <>
                <label>
                  Company workspace
                  <select value={company} onChange={(e) => setCompany(e.target.value)} required>
                    <option value="">Select a company</option>
                    <option value="new">Create a new company</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                {company === "new" && (
                  <label>
                    Company name
                    <Input name="organisation" required />
                  </label>
                )}
                {company && company !== "new" && (
                  <label>
                    Invitation code
                    <Input name="code" required />
                  </label>
                )}
              </>
            )}
          </>
        )}
        <label>
          {signup && role === "student" ? "Student email" : "Email"}
          <Input
            name="email"
            onChange={() => setChoices([])}
            type="email"
            autoComplete="username"
            required
          />
        </label>
        {signup && role === "student" && (
          <p className="text-sm text-muted-foreground">
            Companies can contact you at this address when you share your profile or express
            interest in a job.
          </p>
        )}
        <PasswordField name="password" label="Password" signup={signup} />
        {signup && <PasswordField name="confirm" label="Confirm password" signup />}
        {!signup && choices.length > 1 && (
          <label>
            Log in as
            <select name="workspace" required defaultValue="">
              <option value="">Choose a company</option>
              {companies
                .filter((c) => choices.includes(c.id))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <Button disabled={busy}>{busy ? "Please wait…" : title}</Button>
      </form>
      {signup && "Already have an account? "}
      <Link
        className="text-primary"
        to="/auth"
        onClick={() => {
          setError("");
          setChoices([]);
        }}
        search={{ mode: signup ? "signin" : "signup" }}
      >
        {signup ? "Sign in here" : "Create profile"}
      </Link>
    </main>
  );
}
