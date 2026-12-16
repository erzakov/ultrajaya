import type { User } from "@/shared/contracts/auth";
import { canDuty, canViewCycle } from "@/lib/auth/permissions";
import type { CycleKey } from "@/shared/cycles";

export function canReadCycleReports(user: User, cycle: CycleKey) {
  return (
    user.role === "FINANCE_STAFF" ||
    canViewCycle(user, cycle) ||
    (cycle === "penggajian" && canDuty(user, cycle, "payroll:totals"))
  );
}

export function canReadCycleJournals(user: User, cycle: CycleKey) {
  return (
    user.role === "FINANCE_STAFF" ||
    canDuty(user, cycle, "journals:read")
  );
}

export function canReadPayrollSummary(user: User) {
  return (
    user.role === "FINANCE_STAFF" ||
    canDuty(user, "penggajian", "payroll:totals")
  );
}
