// "Sign out" in the sidebar (screens.md, "Sidebar"). Its three parts sit in different places, so the
// sidebar gets them from one hook: the item, the error, and the "Sign out?" card.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { api } from "../api/client";
import { refresh } from "../api/queries";
import { PAGE_PATHS } from "../constants/pagePaths";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { OverlayCard } from "./OverlayCard";
import { SIDEBAR_ITEM } from "./sidebarItem";

export function useSignOut() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const signOut = useMutation({
    mutationFn: () => api.signOut(),
    onSuccess: () => {
      // Forget the person's data, then go to S7 in the same tick, before any screen renders again:
      // S7 then asks the server afresh who is signed in.
      refresh.signedOut(qc);
      void navigate(PAGE_PATHS.signIn, { replace: true });
    },
  });
  const { pathname } = useLocation();

  // On a phone, Sign out sits in the bottom bar beside the other items, so it asks first
  // (screens.md, "Sidebar"). On a wide screen it signs out straight away.
  // The card belongs to the page it was opened on, so tapping another item meanwhile closes it.
  const [askedOn, setAskedOn] = useState<string>();
  const asking = askedOn === pathname;
  const signOutButton = useRef<HTMLButtonElement>(null);
  const press = () => {
    if (window.matchMedia?.("(max-width: 47.99rem)").matches) setAskedOn(pathname);
    else signOut.mutate();
  };
  const stopAsking = () => {
    setAskedOn(undefined);
    signOutButton.current?.focus();
  };

  return {
    button: (
      <button
        type="button"
        className={`${SIDEBAR_ITEM} ${asking ? "bg-rule-soft text-ink" : "bg-transparent text-ink-soft hover:text-ink"}`}
        onClick={press}
        disabled={signOut.isPending}
        ref={signOutButton}
      >
        <Icon name="signOut" />
        Sign out
      </button>
    ),
    error: signOut.isError && (
      <p role="alert" className="mx-2 my-1 text-sm text-red-pen">
        Could not sign out: {signOut.error.message}
      </p>
    ),
    card: asking && (
      <OverlayCard
        place="aboveBar"
        role="alertdialog"
        title="Sign out?"
        text="You can sign in again with Google at any time."
        onClose={stopAsking}
      >
        <div className="flex gap-2.5">
          <Button variant="quiet" className="flex-1" onClick={stopAsking}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={() => signOut.mutate()} disabled={signOut.isPending}>
            Sign out
          </Button>
        </div>
      </OverlayCard>
    ),
  };
}
