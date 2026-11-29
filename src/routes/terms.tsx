import { canonicalLink } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLayout, LEGAL_CONTACT_EMAIL } from "@/components/LegalLayout";

export const Route = createFileRoute("/terms")({
  head: () => ({
    links: [canonicalLink("/terms")], meta: [
    { title: "Terms of Service — Taylo" },
    { name: "description", content: "The terms that apply when you use Taylo." },
    { property: "og:title", content: "Terms of Service — Taylo" },
    { property: "og:description", content: "The terms that apply when you use Taylo." },
    { property: "og:type", content: "website" },
  ] }),
  component: Terms,
});

function Terms() {
  return (
    <LegalLayout title="Terms of Service" intro="These terms apply when you use Taylo to build a store, create AI photoshoots or shop from a Taylo store. By using Taylo you agree to them.">
      <section>
        <h2>1. Your account</h2>
        <p>You must be at least 16 and able to enter a binding agreement. Keep your login details secure and give accurate information. You are responsible for activity under your account.</p>
      </section>
      <section>
        <h2>2. The service</h2>
        <p>Taylo lets designers create an online storefront, list products, receive orders and generate AI fashion photoshoots. We may change, suspend or discontinue features, and will try to give notice of significant changes.</p>
      </section>
      <section>
        <h2>3. Your content</h2>
        <p>You keep ownership of the designs, images and text you upload. You give Taylo a limited licence to host, process and display that content solely to operate the service, including displaying public items on your store and, if you choose, in the public gallery.</p>
        <p>You confirm that you own or have the rights to everything you upload and that it does not infringe anyone else's rights.</p>
      </section>
      <section>
        <h2>4. Photo Studio and credits</h2>
        <ul>
          <li>Photo Studio uses credits. Each generation spends one credit, and credits are refunded if a generation fails entirely.</li>
          <li>AI output can be imperfect or unexpected. Review results before you rely on or publish them.</li>
          <li>Subject to these terms, you may use photos you generate for your business, including on your store and in marketing.</li>
          <li>Photos are private by default. Making a photo public is an action you take explicitly, and public photos may be seen by anyone.</li>
          <li>Credits have no cash value and are non-transferable unless we say otherwise.</li>
        </ul>
      </section>
      <section>
        <h2>5. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Sell or promote illegal, counterfeit, hateful or deceptive goods or content.</li>
          <li>Upload or generate sexual content involving minors, non-consensual imagery, or content that depicts real people without permission.</li>
          <li>Infringe intellectual property or privacy rights.</li>
          <li>Attempt to disrupt, reverse engineer, scrape or gain unauthorised access to Taylo.</li>
          <li>Use the service to send spam or commit fraud.</li>
        </ul>
        <p>We may remove content or suspend accounts that break these rules.</p>
      </section>
      <section>
        <h2>6. Stores, orders and shoppers</h2>
        <p>Each store is run by an independent designer. When a shopper places an order, the contract for the goods is between the shopper and that store. The store is responsible for product descriptions, pricing, delivery, returns and customer service. Taylo provides the platform and is not the seller of the goods.</p>
      </section>
      <section>
        <h2>7. Fees</h2>
        <p>Some features are free and others may be paid. We will show prices before you pay and may change them for future purchases with notice. Unless required by law or stated otherwise, fees already paid are non-refundable.</p>
      </section>
      <section>
        <h2>8. Our rights</h2>
        <p>Taylo, its branding, software and design belong to us or our licensors. These terms do not give you any right to use them except to use the service as intended.</p>
      </section>
      <section>
        <h2>9. Availability and disclaimers</h2>
        <p>We work to keep Taylo reliable, but the service is provided "as is" and "as available" without warranties of any kind to the extent permitted by law. We do not guarantee uninterrupted access or that AI output will meet your needs.</p>
      </section>
      <section>
        <h2>10. Limitation of liability</h2>
        <p>To the extent permitted by law, Taylo is not liable for indirect or consequential losses, lost profits or lost data, and our total liability for any claim is limited to the amount you paid us in the 12 months before the claim arose. Nothing here limits liability that cannot be limited by law.</p>
      </section>
      <section>
        <h2>11. Termination</h2>
        <p>You can stop using Taylo and delete your account at any time. We may suspend or end your access if you break these terms or to protect the service or other users.</p>
      </section>
      <section>
        <h2>12. Governing law</h2>
        <p>These terms are governed by the laws of the Federal Republic of Nigeria. Courts in Lagos have jurisdiction, unless mandatory local law says otherwise.</p>
      </section>
      <section>
        <h2>13. Changes and contact</h2>
        <p>We may update these terms and will change the date above when we do. Continued use after an update means you accept it. Our handling of personal data is described in the <Link to="/privacy">Privacy Policy</Link>. Questions? Email <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>.</p>
      </section>
    </LegalLayout>
  );
}
