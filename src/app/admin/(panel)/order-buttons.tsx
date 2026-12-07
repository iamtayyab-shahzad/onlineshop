import Link from "next/link";
import { Ban, Check, HandCoins, Pencil, Send } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { btnCls } from "@/components/admin/admin-ui";
import { deliverOrder, setOrderStatus } from "@/app/admin/_actions/orders";
import { sendOrderToShop } from "@/app/admin/_actions/notifications";

/**
 * Buttons for an open order:
 * Complete (delivered + paid), Delivered not paid, Send to shop (WhatsApp), Edit, Cancel.
 */
export function OrderActionButtons({
  id,
  number,
  editHref,
  shopStatus,
}: {
  id: string;
  number: number;
  /** Shows the Edit button when given. */
  editHref?: string;
  /** Status of the shop's WhatsApp message (undefined hides the "Send to shop" button). */
  shopStatus?: string | null;
}) {
  const shopSent = shopStatus === "sent";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-start gap-2">
        <ActionForm action={deliverOrder} submit={<><Check aria-hidden /> Complete (paid)</>} variant="success" inline>
          <input type="hidden" name="order_id" value={id} />
          <input type="hidden" name="paid" value="1" />
        </ActionForm>
        <ActionForm
          action={deliverOrder}
          submit={<><HandCoins aria-hidden /> Delivered, not paid</>}
          variant="warn"
          inline
          confirm={`Order #${number} was delivered but the customer has not paid yet? It will show in Payments → Not paid yet.`}
        >
          <input type="hidden" name="order_id" value={id} />
          <input type="hidden" name="paid" value="0" />
        </ActionForm>
      </div>
      <div className="flex flex-wrap items-start gap-2">
        {shopStatus !== undefined && (
          <ActionForm
            action={sendOrderToShop}
            submit={<><Send aria-hidden /> {shopSent ? "Send to shop again" : "Send order to shop"}</>}
            variant={shopSent ? "outline" : "whatsapp"}
            inline
            confirm={shopSent ? `Order #${number} was already sent to the shop. Send it again?` : undefined}
          >
            <input type="hidden" name="order_id" value={id} />
          </ActionForm>
        )}
        {editHref && (
          <Link href={editHref} className={btnCls("outline")}>
            <Pencil aria-hidden /> Edit
          </Link>
        )}
        <ActionForm
          action={setOrderStatus}
          submit={<><Ban aria-hidden /> Cancel</>}
          variant="danger"
          inline
          confirm={`Cancel order #${number}? Its amount will be taken off the totals.`}
        >
          <input type="hidden" name="order_id" value={id} />
          <input type="hidden" name="status" value="cancelled" />
        </ActionForm>
      </div>
      {shopSent && <p className="text-xs font-medium text-emerald-700">✓ Sent to the shop on WhatsApp</p>}
    </div>
  );
}
