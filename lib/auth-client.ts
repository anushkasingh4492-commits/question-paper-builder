import type { SessionUser } from "@/lib/types/auth";

export async function getCurrentUser(): Promise<SessionUser | null> {
  const response = await fetch("/api/me", {
    credentials: "include",
  });

  if (!response.ok) return null;

  const data = await response.json();
  return data.user || null;
}

export function currentUser(): Promise<SessionUser | null> {
  return getCurrentUser();
}

export function requireUser(role?: "admin"): Promise<SessionUser | null> {
  return getCurrentUser().then((user) => {
    if (!user || (role && user.role !== role)) {
      return null;
    }
    return user;
  });
}

export function isAdmin(user?: SessionUser | null): boolean {
  return user?.role === "admin";
}

export function hasSubscription(
  user: SessionUser | null,
  boards?: string[],
  classes?: string[],
  subjects?: string[]
): boolean {
  if (!user?.subscriptions) return false;

  const { boards: userBoards, classes: userClasses, subjects: userSubjects } =
    user.subscriptions;

  if (boards && boards.length > 0) {
    const hasBoard = userBoards.some((b) => boards.includes(b));
    if (!hasBoard) return false;
  }
  if (classes && classes.length > 0) {
    const hasClass = userClasses.some((c) => classes.includes(c));
    if (!hasClass) return false;
  }
  if (subjects && subjects.length > 0) {
    const hasSubject = userSubjects.some((s) => subjects.includes(s));
    if (!hasSubject) return false;
  }

  return true;
}