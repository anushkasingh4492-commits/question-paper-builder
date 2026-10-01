import { getQuestions } from "@/lib/loader";

export type SubscriptionCatalog = Record<
  string,
  Record<string, string[]>
>;

function displayBoard(value: string) {
  const normalized = value.trim().toLowerCase();

  if (normalized === "cbse") return "CBSE";
  if (
    normalized === "msbs hse" ||
    normalized === "msbshse" ||
    normalized.includes("maharashtra")
  ) {
    return "Maharashtra Board";
  }

  return value.trim();
}

function displayClass(value: unknown) {
  const text = String(value ?? "").trim();
  if (!text) return "";

  const roman: Record<string, string> = {
    "1": "1",
    "2": "2",
    "3": "3",
    "4": "4",
    "5": "5",
    "6": "6",
    "7": "7",
    "8": "8",
    "9": "9",
    "10": "10",
    "11": "11",
    "12": "12",
  };

  return roman[text] || text.replace(/^class\s*/i, "");
}

export function getSubscriptionCatalog(): SubscriptionCatalog {
  const catalog: SubscriptionCatalog = {};

  for (const question of getQuestions() as any[]) {
    const board = displayBoard(
      String(question?.curriculum ?? question?.board ?? "")
    );
    const className = displayClass(question?.class);
    const subject = String(question?.subject ?? "").trim();

    if (!board || !className || !subject) continue;

    catalog[board] ??= {};
    catalog[board][className] ??= [];

    if (!catalog[board][className].includes(subject)) {
      catalog[board][className].push(subject);
    }
  }

  for (const board of Object.keys(catalog)) {
    for (const className of Object.keys(catalog[board])) {
      catalog[board][className].sort((a, b) => a.localeCompare(b));
    }
  }

  return catalog;
}

export function subscriptionKey(
  board: string,
  className: string,
  subject: string
) {
  return `${board}::${className}::${subject}`;
}
