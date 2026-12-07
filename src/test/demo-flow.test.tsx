import { act, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { createRouter, createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";
import { webcrypto } from "node:crypto";
import { expect, it, vi } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { currentAccount } from "@/lib/demo/store";

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({ user: null, loading: false }),
}));
vi.mock("@/lib/queries", async (original) => ({
  ...(await original<object>()),
  jobsQuery: () => ({
    queryKey: ["jobs"],
    queryFn: async () => [
      {
        id: "public",
        title: "Public internship",
        required_skills: ["React"],
        company: { name: "Example" },
        source_url: "https://example.org/jobs/1",
      },
      { id: "empty", title: "Open application", required_skills: [], company: { name: "Example" } },
    ],
  }),
}));

it("registers both roles from home and restores their listings, purchases, preferences and applications", async () => {
  vi.stubGlobal("crypto", webcrypto);
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  });
  // jsdom renders the application body without loading the document's external stylesheets.
  Object.assign(routeTree.options, {
    shellComponent: ({ children }: React.PropsWithChildren) => <>{children}</>,
  });
  function mount(path = "/") {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: [path] }),
      defaultPendingMinMs: 0,
    });
    return { router, ...render(<RouterProvider router={router} />) };
  }
  let app = mount();
  const link = async (name: string | RegExp) =>
    fireEvent.click((await screen.findAllByRole("link", { name })).at(-1)!);
  const button = async (name: string) =>
    fireEvent.click(await screen.findByRole("button", { name }));
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
  const logout = async () => {
    await button("Log out");
    await screen.findByRole("heading", { name: "Log in" });
  };
  async function register(name: string, company = false) {
    await link("Create profile");
    await screen.findByRole("heading", { name: "Create profile" });
    if (company) fireEvent.click(screen.getByLabelText("Company"));
    fill("First name", name);
    fill("Last name", "Tester");
    if (company) {
      fill("Company workspace", "new");
      fill("Company name", name);
    }
    fill(company ? "Email" : "Student email", name + "@example.org");
    fill("Password", "x");
    fill("Confirm password", "x");
    await button("Create profile");
    await screen.findByRole("heading", { name: company ? name : "Find jobs" });
  }
  async function login(name: string) {
    fill("Email", name + "@example.org");
    fill("Password", "x");
    await button("Log in");
    await screen.findByRole("heading", { name: name === "Studio" ? name : "Find jobs" });
  }
  await register("Studio", true);
  await button("Create job listing");
  fill("Job title", "Graduate developer");
  fill("External job listing URL", "https://example.org/graduate");
  fill("Job type", "graduate");
  for (const skill of ["React", "Machine learning", "Docker", "Java"]) {
    fill("Skill requirements", skill);
    await button("Add skill");
  }
  expect(screen.queryByRole("link", { name: /TDDE01/ })).toBeNull();
  await button("Preview listing");
  await button("Publish listing");
  await link("Find matching students");
  await screen.findByRole("heading", { name: /Find students \(50\)/ });
  const ranked = within(screen.getByRole("main"))
    .getAllByRole("listitem")
    .map((row) =>
      Number(
        within(row)
          .getByText(/% match/)
          .textContent?.match(/(\d+)% match/)?.[1],
      ),
    );
  expect(ranked).toHaveLength(50);
  expect(ranked).toEqual([...ranked].sort((a, b) => b - a));
  const studentRows = () => within(screen.getByRole("main")).getAllByRole("listitem");
  const internships = studentRows()
    .filter((row) => within(row).queryByText(/Internship/))
    .map((row) => row.textContent);
  expect(internships.length).toBeGreaterThan(0);
  expect(internships.length).toBeLessThan(50);
  fill("Job preference", "internship");
  expect(studentRows().map((row) => row.textContent)).toEqual(internships);
  fill("Search by name, programme or skill", "Elsa Lind");
  fireEvent.click(screen.getAllByRole("button", { name: /Elsa Lind/ })[0]!);
  expect(within(screen.getByRole("complementary")).getByText("Met through CV")).toBeVisible();
  expect(within(screen.getByRole("complementary")).getAllByText("Missing").length).toBeGreaterThan(
    0,
  );
  expect(screen.getByText(/@students.example.org/)).toBeVisible();
  fireEvent.keyDown(screen.getByRole("complementary"), { key: "Escape" });
  fill("Job preference", "student_job");
  expect(screen.getByText("No students match your search and job preference.")).toBeVisible();
  fill("Search by name, programme or skill", "");
  fill("Job preference", "");
  expect(studentRows()).toHaveLength(50);
  await link("My jobs");
  await button("Add boost to cart");
  await screen.findByRole("heading", { name: "Cart" });
  await button("Remove");
  expect(screen.getByRole("button", { name: "Pay" })).toBeDisabled();
  await button("Close");
  await button("Add boost to cart");
  await act(() => app.router.navigate({ to: "/jobs" }));
  expect(app.router.state.location.pathname).toBe("/demo/foretag");
  for (const to of ["/onboarding", "/demo/student", "/my-jobs"] as const) {
    await act(() => app.router.navigate({ to }));
    expect(app.router.state.location.pathname).toBe("/demo/foretag");
  }
  await logout();
  await register("StudentOne");
  await link("Edit profile");
  await screen.findByRole("heading", { name: "Edit profile" });
  fireEvent.click(screen.getByLabelText("Show my profile and contact email in company searches"));
  fireEvent.click(screen.getByLabelText("Internship"));
  await button("Studies");
  await button("Upload CV");
  await button("Upload CV");
  expect(screen.getByRole("status")).toHaveTextContent("Already imported");
  await button("Save changes");
  const card = () => screen.findByRole("link", { name: /Graduate developer/ });
  expect(await card()).toHaveTextContent("25% match · 1 of 4");
  expect(await card()).not.toHaveTextContent("Boosted");
  await logout();
  await register("StudentTwo");
  await link("Edit profile");
  fireEvent.click(
    await screen.findByLabelText("Show my profile and contact email in company searches"),
  );
  await button("Studies");
  await button("Upload CV");
  await button("Upload Ladok transcript");
  await button("Save changes");
  expect(await card()).toHaveTextContent("50% match · 2 of 4");
  expect(await card()).not.toHaveTextContent("Boosted");
  await logout();
  await login("Studio");
  await link("Find students");
  await screen.findByRole("heading", { name: "Find students (52)" });
  fill("Search by name, programme or skill", "Student");
  fill("Job preference", "internship");
  expect(studentRows()).toHaveLength(1);
  expect(studentRows()[0]).toHaveTextContent("StudentOne");
  fill("Job preference", "");
  expect(studentRows()).toHaveLength(2);
  await link("Cart (1)");
  await button("Pay");
  await link("My jobs");
  expect(await screen.findByRole("button", { name: "Boost active" })).toBeDisabled();
  await logout();
  await login("StudentOne");
  expect(await card()).toHaveTextContent("25% match");
  expect(await card()).not.toHaveTextContent("Boosted");
  expect(currentAccount()?.preferences).toContain("internship");
  await logout();
  await login("StudentTwo");
  expect(await card()).toHaveTextContent("Boosted");
  expect(await card()).toHaveTextContent("50% match");
  expect(screen.getAllByRole("link").indexOf(await card())).toBeLessThan(
    screen.getAllByRole("link").indexOf(screen.getByRole("link", { name: /Public internship/ })),
  );
  expect(screen.getByRole("link", { name: /Open application/ })).toHaveTextContent(
    "No requirements listed",
  );
  await button("Internships");
  expect(screen.getAllByRole("article").length).toBeGreaterThanOrEqual(5);
  expect(screen.queryByRole("link", { name: /Graduate developer/ })).toBeNull();
  await button("Master’s thesis");
  expect(screen.getAllByRole("article")).toHaveLength(3);
  await button("All jobs");
  fireEvent.click(
    within((await card()).closest("article")!).getByRole("button", { name: "Save job" }),
  );
  expect(currentAccount()?.tracked[0]?.stage).toBe("Saved");
  fireEvent.click(await card());
  await screen.findByRole("heading", { name: "Graduate developer" });
  expect(within(screen.getByRole("complementary")).getByText(/50% match/)).toBeVisible();
  expect(screen.getAllByText("Missing").length).toBe(2);
  expect(screen.getByRole("link", { name: /TDDE01/ }).closest("li")).toHaveTextContent("Completed");
  expect(screen.getByRole("link", { name: /TDDE15/ }).closest("li")).toHaveTextContent(
    "Not completed",
  );
  await button("I\x27m interested");
  expect(currentAccount()?.interested).toContain(currentAccount()?.tracked[0]?.job.id);
  const applyLink = screen.getByRole("link", { name: "Apply" });
  expect(applyLink).toHaveAttribute("href", "https://example.org/graduate");
  fireEvent.click(applyLink);
  fireEvent.click(applyLink);
  expect(screen.getByRole("heading", { name: "Graduate developer" })).toBeVisible();
  await link("My jobs");
  await screen.findByRole("heading", { name: "My jobs" });
  expect(
    within(screen.getByRole("heading", { name: "Applied" }).parentElement!).getAllByRole("link"),
  ).toHaveLength(1);
  const trackedId = currentAccount()!.tracked[0]!.job.id;
  fill("Stage for Graduate developer", "Rejected");
  app.unmount();
  app = mount("/demo/student?view=tracked");
  const rejected = await screen.findByRole("heading", { name: "Rejected" });
  expect(within(rejected.parentElement!).getByRole("combobox")).toHaveValue("Rejected");
  fill("Stage for Graduate developer", "Applied");
  expect(currentAccount()?.tracked).toMatchObject([{ job: { id: trackedId }, stage: "Applied" }]);
  fill("Stage for Graduate developer", "Interview");
  await link("Graduate developer");
  await link("Apply");
  await logout();
  app.unmount();
  app = mount();
  await link("Log in");
  await screen.findByRole("heading", { name: "Log in" });
  fill("Email", "StudentTwo@example.org");
  fill("Password", "wrong");
  await button("Log in");
  expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
  await login("StudentTwo");
  await link("My jobs");
  await waitFor(() =>
    expect(screen.getByLabelText("Stage for Graduate developer")).toHaveValue("Interview"),
  );
  await logout();
  await login("Studio");
  expect(screen.getByRole("button", { name: "Boost active" })).toBeDisabled();
  await logout();
  await register("AnotherCompany", true);
  await link("Stats");
  await screen.findByRole("heading", { name: "Subscription required" });
  expect(screen.queryByRole("table")).toBeNull();
  await button("Subscribe to stats");
  await button("Finalize demo purchase");
  await screen.findByRole("heading", { name: "Listing performance" });
  await link("My jobs");
  expect(screen.queryByText("Graduate developer")).toBeNull();
  for (let n = 1; n <= 4; n++) {
    await button("Create job listing");
    fill("Job title", "Opening " + n);
    fill("External job listing URL", "https://example.org/opening/" + n);
    fill("Skill requirements", "A custom skill");
    await button("Preview listing");
    await button(n <= 3 ? "Publish listing" : "Add publication to cart");
  }
  expect(screen.queryByText("Opening 4")).toBeNull();
  fireEvent.click(screen.getAllByRole("button", { name: "Add boost to cart" })[0]!);
  await screen.findByRole("dialog");
  await screen.findByRole("heading", { name: "Cart" });
  expect(screen.getByText(/Publication · Opening 4 · SEK 100/)).toBeVisible();
  expect(screen.getByText(/Boost · Opening 3 · SEK 50/)).toBeVisible();
  expect(screen.getByText("Total · SEK 150")).toBeVisible();
  await button("Pay");
  await link("My jobs");
  expect(await screen.findByText("Opening 4")).toBeVisible();
  app.unmount();
  vi.unstubAllGlobals();
}, 60000);
