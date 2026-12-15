import { IonRouterLink } from '@ionic/react';
import Logo from './Logo';

interface BrandLinkProps {
  /** Page label shown after the wordmark (e.g. "Settings"). Omit for logo-only. */
  page?: string;
  /** Pixel size of the logo mark. */
  logoSize?: number;
}

/**
 * The header brand (logo + optional page title) as a link to the app root —
 * tapping QuizRush anywhere in the chrome takes the user home ("/" renders
 * the Home tab directly, so there is no redirect hop).
 */
const BrandLink: React.FC<BrandLinkProps> = ({ page, logoSize = 30 }) => (
  <IonRouterLink
    href="/"
    className="qr-tab-brand qr-tab-brand--link"
    aria-label="QuizRush — go to Home"
  >
    <Logo size={logoSize} />
    {page ? <span className="qr-tab-page">{page}</span> : null}
  </IonRouterLink>
);

export default BrandLink;
