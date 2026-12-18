import { LegalPage } from '@/components/LegalPage';
import { legalMeta } from '@/lib/seo';

export const meta = () => legalMeta('en');

export default function LegalEnRoute() {
  return <LegalPage locale='en' />;
}
