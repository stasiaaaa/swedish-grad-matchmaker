import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { NotificationBell } from "./NotificationBell";
import { myProfileQuery } from "@/lib/account";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CircleUserRound, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { companyId, currentAccount, demo, homeFor, useDemo } from "@/lib/demo/store";

export function SiteHeader() {
  const state = useDemo();
  const account = currentAccount(state);
  const navigate = useNavigate();
  const { user } = useAuth();
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link
          to={account ? homeFor(account.role) : "/"}
          className="flex items-center gap-2 font-display text-xl font-bold"
        >
          <Rocket className="text-primary" />
          LaunchPad
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium">
          {!account && user ? (
            <LegacyNavigation userId={user.id} />
          ) : account?.role === "company" ? (
            <>
              <Link activeOptions={{ exact: true }} to="/demo/foretag">
                My jobs
              </Link>
              <Link to="/demo/studenter">Find students</Link>
              <Link to="/demo/foretag" search={{ view: "company" }}>
                My company
              </Link>
              <Link to="/demo/foretag" search={{ view: "stats" }}>
                Stats
              </Link>
              <Link to="/demo/foretag" search={{ view: "info" }}>
                Information
              </Link>
              <Link to="/demo/foretag" search={{ cart: true }}>
                Cart (
                {state.jobs.filter(
                  (j) =>
                    j.companyId === companyId(account) && !j.boosted && account.cart.includes(j.id),
                ).length +
                  account.publications.filter((j) => j.companyId === companyId(account)).length}
                )
              </Link>
            </>
          ) : account ? (
            <>
              <Link activeOptions={{ exact: true }} to="/demo/student">
                Find jobs
              </Link>
              <Link to="/demo/student" search={{ view: "companies" }}>
                Find companies
              </Link>
              <Link to="/demo/student" search={{ view: "tracked" }}>
                My jobs
              </Link>
              <Link
                aria-label="Edit profile"
                title="Edit profile"
                className="grid size-9 place-items-center overflow-hidden rounded-full bg-primary-soft"
                to="/demo/student"
                search={{ view: "profile" }}
              >
                {account.profile.photo ? (
                  <img alt="" className="size-full object-cover" src={account.profile.photo} />
                ) : (
                  <CircleUserRound />
                )}
              </Link>
            </>
          ) : (
            <>
              <Link to="/jobs">Find jobs</Link>
              <Link to="/watching">Watching</Link>
              <Link to="/auth" search={{ mode: "signup" }}>
                Create profile
              </Link>
              <Link to="/auth" search={{ mode: "signin" }}>
                Log in
              </Link>
            </>
          )}
          {account && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                demo.logout();
                void navigate({ to: "/auth", replace: true });
              }}
            >
              Log out
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
function LegacyNavigation({ userId }: { userId: string }) {
  const { data: profile } = useQuery(myProfileQuery(userId));
  const qc = useQueryClient();
  const navigate = useNavigate();
  return (
    <>
      <Link to="/jobs">Find jobs</Link>
      <Link to="/watching">Watching</Link>
      <Link to="/onboarding">Edit profile</Link>
      <Link to="/my-jobs">My jobs</Link>
      {profile?.roles.includes("admin") && <Link to="/admin">Admin</Link>}
      <NotificationBell userId={userId} />
      <Button
        variant="outline"
        size="sm"
        onClick={async () => {
          await qc.cancelQueries();
          await supabase.auth.signOut();
          qc.clear();
          await navigate({ to: "/auth", replace: true });
        }}
      >
        Log out
      </Button>
    </>
  );
}
