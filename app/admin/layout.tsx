import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireUser("admin");

  if (!user) {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
