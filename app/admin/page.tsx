import Link from "next/link";
import DashboardLayout from "@/components/DashboardLayout";

export default function AdminPage() {
  const cards = [
    {
      title: "Upload Dataset",
      description: "Upload JSON question banks",
      href: "/admin/uploads",
    },
    {
      title: "Dataset Manager",
      description: "Manage uploaded datasets",
      href: "/admin/datasets",
    },
    {
      title: "Users",
      description: "Manage users and access",
      href: "/admin/users",
    },
    {
      title: "All Papers",
      description: "View papers created by all users",
      href: "/admin/papers",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold">
            Admin Panel
          </h1>

          <p className="text-gray-500 mt-2">
            Manage datasets, users and papers.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="border rounded-xl p-6 hover:bg-[#7a233b]/10 transition"
              aria-label={card.title}
            >
              <h2 className="text-xl font-semibold">
                {card.title}
              </h2>

              <p className="text-gray-500 mt-2">
                {card.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}