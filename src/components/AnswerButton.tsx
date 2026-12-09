import { IonIcon, IonRippleEffect } from '@ionic/react';
import { checkmarkCircle, closeCircle } from 'ionicons/icons';
import './AnswerButton.css';

type State = 'idle' | 'correct' | 'wrong' | 'muted';

interface AnswerButtonProps {
  label: string;
  index: number;
  disabled: boolean;
  state: State;
  onSelect: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

const AnswerButton: React.FC<AnswerButtonProps> = ({
  label,
  index,
  disabled,
  state,
  onSelect
}) => {
  return (
    <button
      type="button"
      className={`qr-answer ion-activatable qr-answer--${state}`}
      disabled={disabled}
      onClick={onSelect}
    >
      <span className="qr-answer-letter">{LETTERS[index] ?? '•'}</span>
      <span className="qr-answer-label">{label}</span>
      {state === 'correct' && (
        <IonIcon className="qr-answer-icon" icon={checkmarkCircle} />
      )}
      {state === 'wrong' && <IonIcon className="qr-answer-icon" icon={closeCircle} />}
      <IonRippleEffect />
    </button>
  );
};

export default AnswerButton;
