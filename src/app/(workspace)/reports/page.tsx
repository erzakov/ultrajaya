import { requireUser } from "@/lib/auth/session";
import { ReportsPage } from "@/features/reports/overview/page";

export default async function Page() {
  const user = await requireUser("/reports");
  return <ReportsPage user={user} />;
}
