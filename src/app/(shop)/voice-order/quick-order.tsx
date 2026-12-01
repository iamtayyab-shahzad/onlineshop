import { requireUser } from "@/lib/auth";
import { getMyAddresses } from "@/lib/account";
import { QuickOrderForm } from "./quick-order-form";

/** The voice / photo order form for the signed-in customer, with their saved addresses. */
export async function QuickOrder({ mode }: { mode: "voice" | "photo" }) {
  const user = await requireUser(mode === "voice" ? "/voice-order" : "/photo-order");
  const addresses = await getMyAddresses(user.id);
  return (
    <QuickOrderForm
      mode={mode}
      userId={user.id}
      addresses={addresses.map((a) => ({
        id: a.id,
        label: a.label,
        area: a.area,
        address_line: a.address_line,
        is_default: a.is_default,
      }))}
    />
  );
}
