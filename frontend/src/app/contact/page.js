import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';
import ContactClient from './ContactClient';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Contact Us | Qorvexa Internships',
    description:
      'Contact Qorvexa Internships for questions about virtual internships, UPI payment verification, or certificates.',
    path: '/contact',
  });
}

export default function ContactPage() {
  return (
    <div className="max-w-xl space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Contact' }]} />
        <h1 className="text-2xl font-bold mb-1">Contact Us</h1>
        <p className="text-sm text-slate-600">
          Have a question about an internship, payment verification, or certificate? Send us a
          message.
        </p>
      </div>
      <ContactClient />
    </div>
  );
}
