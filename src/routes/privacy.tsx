import { canonicalLink } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout, LEGAL_CONTACT_EMAIL } from "@/components/LegalLayout";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    links: [canonicalLink("/privacy")], meta: [
    { title: "Privacy Policy — Taylo" },
    { name: "description", content: "How Taylo collects, uses and protects your information." },
    { property: "og:title", content: "Privacy Policy — Taylo" },
    { property: "og:description", content: "How Taylo collects, uses and protects your information." },
    { property: "og:type", content: "website" },
  ] }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalLayout title="Privacy Policy" intro="Taylo helps African fashion designers run online stores and create AI photoshoots. This policy explains what we collect, why, and the choices you have.">
      <section>
        <h2>1. Who we are</h2>
        <p>Taylo ("we", "us") operates the Taylo website and apps, including designer dashboards, public storefronts and the Photo Studio. For privacy questions, contact <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>.</p>
      </section>
      <section>
        <h2>2. Information we collect</h2>
        <ul>
          <li><strong>Account information:</strong> your email address and authentication details when you sign up or log in.</li>
          <li><strong>Store content:</strong> store name, address-style details, products, prices, descriptions and the images you upload.</li>
          <li><strong>Photo Studio content:</strong> design images, prompts and the photos generated from them.</li>
          <li><strong>Order information:</strong> when a shopper places an order on a store, we process their name, contact details, delivery details and the items ordered, on behalf of the store.</li>
          <li><strong>Usage and device data:</strong> basic technical data such as browser type and pages visited, used to keep the service secure and working.</li>
        </ul>
      </section>
      <section>
        <h2>2a. Google Sign-In and Google user data</h2>
        <p>You can sign up or log in to Taylo with your Google account. When you do, Google shares only your <strong>name, email address and profile picture</strong> with us (the basic "openid", "email" and "profile" scopes). We do not request access to your Gmail, Google Drive, Calendar, Contacts or any other Google service.</p>
        <ul>
          <li><strong>How we use it:</strong> only to create and authenticate your Taylo account, show your name in the dashboard, and send service emails to your address.</li>
          <li><strong>Sharing:</strong> we do not sell, rent or share Google user data with third parties, apart from the service providers in section 6 that run authentication and storage on our behalf.</li>
          <li><strong>No advertising or AI training:</strong> we do not use Google user data for advertising, and we do not use it to train AI models.</li>
          <li><strong>Storage and deletion:</strong> this data is stored securely in our authentication database. You can delete your account and this data at any time by emailing <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>, or revoke Taylo's access in your <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">Google Account permissions</a>.</li>
        </ul>
        <p>Taylo's use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
      </section>
      <section>
        <h2>3. How we use information</h2>
        <ul>
          <li>To provide, maintain and improve Taylo, including hosting stores and generating photoshoots.</li>
          <li>To pass orders from shoppers to the store owner and keep both informed of order status.</li>
          <li>To send service emails such as welcome messages and order updates. We do not send marketing email without your consent.</li>
          <li>To manage AI credits, prevent abuse and keep the platform secure.</li>
          <li>To comply with legal obligations.</li>
        </ul>
      </section>
      <section>
        <h2>4. Store owners and shoppers</h2>
        <p>When a shopper places an order, the store owner receives that shopper's order details and is responsible for using them to fulfil the order. Taylo acts as a service provider for that data. Shoppers should contact the store directly about their order.</p>
      </section>
      <section>
        <h2>5. Photos and AI generation</h2>
        <p>Images you upload and photos we generate are stored privately in your account by default. A photo only becomes public if you choose to make it public (for example in the gallery or on your store). Private photos are only accessible to you.</p>
        <p>When you ask us to check a design photo or write a listing, it is analysed by Google's on-device AI in your browser where that is supported. Otherwise the photo is sent to Google Gemini through Firebase AI Logic. This check currently runs on Google&apos;s free tier, where Google may use submitted photos and responses to improve its products, and people may review them. Google reCAPTCHA is used to protect this feature from abuse.</p>
        <p>To generate photoshoots, your design image and prompt are sent to our AI providers (currently Google Gemini, or the Lovable AI Gateway). We do not use your content to advertise to you, and we ask providers to process it only to return a result.</p>
      </section>
      <section>
        <h2>6. Service providers</h2>
        <p>We share information only with providers that help us run Taylo, and only what they need:</p>
        <ul>
          <li>Backend hosting, database, authentication and file storage (Supabase / Lovable).</li>
          <li>AI image generation (Google Gemini, Lovable AI Gateway).</li>
          <li>Transactional email delivery (Resend).</li>
        </ul>
        <p>We do not sell your personal information.</p>
      </section>
      <section>
        <h2>7. Cookies and local storage</h2>
        <p>We use essential cookies and browser storage to keep you signed in and remember preferences such as light or dark theme. We do not use third-party advertising cookies.</p>
      </section>
      <section>
        <h2>8. Retention</h2>
        <p>We keep your information while your account is active. When you delete content or your account, we remove it from our systems within a reasonable period, except where we must keep records to meet legal obligations or resolve disputes.</p>
      </section>
      <section>
        <h2>9. Security</h2>
        <p>We use access controls, private storage and encrypted connections to protect your data. No online service is completely secure, so please use a strong, unique account password.</p>
      </section>
      <section>
        <h2>10. Your rights</h2>
        <p>Depending on where you live, including under the Nigeria Data Protection Act 2023, you may have the right to access, correct, delete or export your personal data, and to object to or restrict certain processing. To exercise these rights, email <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>.</p>
      </section>
      <section>
        <h2>11. Children</h2>
        <p>Taylo is not intended for anyone under 16, and we do not knowingly collect their information.</p>
      </section>
      <section>
        <h2>12. International transfers</h2>
        <p>Our providers may process data outside Nigeria. Where that happens, we rely on providers that apply appropriate safeguards.</p>
      </section>
      <section>
        <h2>13. Changes</h2>
        <p>We may update this policy. If we make material changes, we will update the date above and, where appropriate, notify you.</p>
      </section>
    </LegalLayout>
  );
}
