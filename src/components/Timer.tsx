import { IonProgressBar } from '@ionic/react';
import { useEffect, useRef, useState } from 'react';
import './Timer.css';

interface TimerProps {
  /** Total seconds for this question. 0 disables the timer. */
  seconds: number;
  /** Reset key — when it changes, the timer restarts. */
  resetKey: string | number;
  /** Pause the countdown (e.g. after an answer is chosen). */
  paused?: boolean;
  onExpire: () => void;
}

const Timer: React.FC<TimerProps> = ({ seconds, resetKey, paused, onExpire }) => {
  const [remaining, setRemaining] = useState(seconds);
  const expiredRef = useRef(false);
  const remainingRef = useRef(seconds);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setRemaining(seconds);
    remainingRef.current = seconds;
    expiredRef.current = false;
  }, [resetKey, seconds]);

  useEffect(() => {
    if (seconds <= 0 || paused) return;
    // Count down to a wall-clock deadline, so time spent on another tab or app
    // still counts even when the browser slows or suspends this interval.
    const deadline = Date.now() + remainingRef.current * 1000;
    const secondsLeft = () => Math.max(0, (deadline - Date.now()) / 1000);
    const interval = setInterval(() => {
      const next = secondsLeft();
      setRemaining(next);
      if (next <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        clearInterval(interval);
        onExpireRef.current();
      }
    }, 100);
    return () => {
      clearInterval(interval);
      remainingRef.current = secondsLeft();
    };
    // Restart the ticking loop on reset or pause change only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, paused, seconds]);

  if (seconds <= 0) return null;

  const fraction = remaining / seconds;
  const color = fraction > 0.5 ? 'success' : fraction > 0.25 ? 'warning' : 'danger';

  return (
    <div className="qr-timer">
      <IonProgressBar value={fraction} color={color} />
      <span className="qr-timer-label">{Math.ceil(remaining)}s</span>
    </div>
  );
};

export default Timer;
