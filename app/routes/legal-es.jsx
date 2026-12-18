import { LegalPage } from '@/components/LegalPage';
import { legalMeta } from '@/lib/seo';

export const meta = () => legalMeta('es');

export default function LegalEsRoute() {
  return <LegalPage locale='es' />;
}
