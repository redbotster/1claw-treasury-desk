import { Badge } from "@/components/ui";
import type { TransactionView } from "@/lib/types";

export function TxStatus({ status }: { status: TransactionView["status"] }) {
  const map = {
    confirmed: ["ok", "confirmed"],
    pending: ["warn", "pending"],
    simulated: ["accent", "simulated"],
    blocked: ["danger", "blocked"],
    awaiting_approval: ["warn", "needs approval"],
  } as const;

  const [tone, label] = map[status];
  return <Badge tone={tone}>{label}</Badge>;
}
