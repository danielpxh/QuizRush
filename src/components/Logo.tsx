import './Logo.css';

interface LogoProps {
  /** Pixel size of the square mark. */
  size?: number;
  /** Show the "QuizRush" wordmark next to the mark. */
  withWordmark?: boolean;
}

/**
 * The QuizRush logo: a flat rounded-square card with a lightning bolt knocked
 * out of it (quiz card + speed), beside the wordmark. Hand-built SVG, no
 * gradients — fills come from the brand CSS variables so it adapts to theming.
 */
const Logo: React.FC<LogoProps> = ({ size = 40, withWordmark = true }) => {
  return (
    <span className="qr-logo">
      <svg
        className="qr-logo-mark"
        width={size}
        height={size}
        viewBox="0 0 48 48"
        role="img"
        aria-label="QuizRush"
      >
        {/* Card */}
        <rect x="3" y="3" width="42" height="42" rx="12" className="qr-logo-card" />
        {/* Bolt knocked out of the card */}
        <path
          className="qr-logo-bolt"
          d="M27 11 L16 27 h7 l-2 10 11-16 h-7 z"
        />
        {/* Small corner dot for an answer-choice feel */}
        <circle cx="34" cy="14" r="2.4" className="qr-logo-dot" />
      </svg>
      {withWordmark && (
        <span className="qr-logo-word">
          Quiz<span className="qr-logo-word-accent">Rush</span>
        </span>
      )}
    </span>
  );
};

export default Logo;
