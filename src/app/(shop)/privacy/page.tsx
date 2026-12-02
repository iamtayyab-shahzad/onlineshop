import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { getStoreSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What personal information Online Karyana collects, why, and how you can delete it.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Privacy policy" backHref="/" />
      <p className="mb-4 text-sm text-muted-foreground">Last updated: 2 December 2026</p>
      <div className="flex flex-col gap-5 text-base leading-relaxed [&_h2]:mb-1 [&_h2]:text-xl [&_h2]:font-bold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        <p>
          Online Karyana is a grocery delivery shop that delivers only in Musa Khel and the wandas around it (see “Where we deliver” below). This page explains what information the Online Karyana website and
          Android app (“the app”) collect, why we need it, and how you can have it deleted.
        </p>

        <section>
          <h2>Where we deliver</h2>
          <p>
            For now we deliver only to customers in <strong>Musa Khel and the surrounding wandas</strong>. Orders for
            addresses outside this area cannot be delivered. We hope, in shā’ Allāh, to extend our service to more areas
            in the future, and we will update this page when we do.
          </p>
        </section>

        <section>
          <h2>What we collect</h2>
          <ul>
            <li>
              <strong>Your name and mobile number</strong> – to create your account, sign you in and contact you about
              your order.
            </li>
            <li>
              <strong>Delivery addresses</strong> – the address, area and landmark you type in.
            </li>
            <li>
              <strong>Map location (optional)</strong> – only if you tap “Use my location” or move the pin. We use it to
              help our rider find your door. It is never collected in the background.
            </li>
            <li>
              <strong>Your orders</strong> – the items, amounts, payment method and delivery status.
            </li>
            <li>
              <strong>Voice messages and photos (optional)</strong> – if you order by voice or by photo of your list, we
              store the recording or pictures so we can prepare your order. The microphone and camera are used only when
              you press the button for it.
            </li>
            <li>
              <strong>Payment screenshots (optional)</strong> – if you pay by JazzCash, Easypaisa or bank transfer and send
              a screenshot or transaction number, so we can confirm your payment.
            </li>
          </ul>
          <p className="mt-2">
            We do not collect your contacts, your files, your advertising ID, or your location in the background. We do
            not show advertisements and we do not sell your information.
          </p>
        </section>

        <section>
          <h2>How we use it</h2>
          <ul>
            <li>To take, prepare and deliver your order.</li>
            <li>
              To send you messages on WhatsApp about your order, and the one-time code that checks your number. We do not
              send advertising.
            </li>
            <li>To confirm payments and keep the shop’s records.</li>
            <li>To fix problems and keep the shop secure.</li>
          </ul>
        </section>

        <section>
          <h2>Who can see it</h2>
          <p>
            Only the shop owner and the staff who prepare and deliver orders see your name, number, address and orders. To
            run the service we use trusted providers who store or carry the data for us: Supabase (database and file
            storage), Vercel (website hosting) and WhatsApp (order messages). Maps are shown using OpenStreetMap, and
            our staff can open a delivery location in Google Maps. We share information with the authorities only if the
            law requires it.
          </p>
        </section>

        <section>
          <h2>How long we keep it</h2>
          <p>
            We keep your account information while your account is open. If you delete your account, we remove your name,
            number, addresses, locations, monthly list, voice messages, photos and payment screenshots. Your past orders
            stay in the shop’s accounting records, but without your name, number, address or location.
          </p>
        </section>

        <section>
          <h2>Deleting your account</h2>
          <p>
            You can delete your account and data yourself at any time, inside the app: <strong>Account → Delete my
            account</strong>, or on the website at{" "}
            <Link href="/delete-account" className="font-semibold text-primary underline">
              onlinekaryana.store/delete-account
            </Link>
            . If you cannot sign in, contact us (below) and we will delete it for you.
          </p>
        </section>

        <section>
          <h2>Security</h2>
          <p>
            Information is sent over an encrypted connection (HTTPS). Each customer can see only their own orders and
            addresses. Your photos and voice messages are stored privately and are not public.
          </p>
        </section>

        <section>
          <h2>Children</h2>
          <p>The app is for adults. We do not knowingly collect information from children.</p>
        </section>

        <section>
          <h2>Changes to this policy</h2>
          <p>If we change this policy, we will put the new version on this page and update the date above.</p>
        </section>

        <section>
          <h2>Contact us</h2>
          <Suspense fallback={<p>Online Karyana</p>}>
            <Contact />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

async function Contact() {
  const s = await getStoreSettings();
  return (
    <p>
      Online Karyana
      {s.support_phone && (
        <>
          <br />
          Phone: <a href={`tel:${s.support_phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-primary underline">{s.support_phone}</a>
        </>
      )}
      {s.support_whatsapp && (
        <>
          <br />
          WhatsApp: {s.support_whatsapp}
        </>
      )}
      <br />
      Website: onlinekaryana.store
    </p>
  );
}
