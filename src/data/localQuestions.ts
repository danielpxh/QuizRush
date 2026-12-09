import type { Difficulty } from '../types/quiz';

/** Raw question shape shared by the local bank and the API layer. */
export interface RawQuestion {
  category: string;
  type: 'multiple' | 'boolean';
  difficulty: Difficulty;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
}

/**
 * Offline fallback bank. Used when the Open Trivia DB API is unreachable
 * (e.g. no network, rate limited) so the app always works.
 */
export const LOCAL_QUESTIONS: RawQuestion[] = [
  {
    category: 'General Knowledge',
    type: 'multiple',
    difficulty: 'easy',
    question: 'What is the largest planet in our Solar System?',
    correct_answer: 'Jupiter',
    incorrect_answers: ['Saturn', 'Neptune', 'Earth']
  },
  {
    category: 'General Knowledge',
    type: 'boolean',
    difficulty: 'easy',
    question: 'The Great Wall of China is visible from space with the naked eye.',
    correct_answer: 'False',
    incorrect_answers: ['True']
  },
  {
    category: 'Science & Nature',
    type: 'multiple',
    difficulty: 'easy',
    question: 'What gas do plants absorb from the atmosphere?',
    correct_answer: 'Carbon Dioxide',
    incorrect_answers: ['Oxygen', 'Nitrogen', 'Hydrogen']
  },
  {
    category: 'Science & Nature',
    type: 'multiple',
    difficulty: 'medium',
    question: 'What is the chemical symbol for gold?',
    correct_answer: 'Au',
    incorrect_answers: ['Ag', 'Gd', 'Go']
  },
  {
    category: 'Geography',
    type: 'multiple',
    difficulty: 'easy',
    question: 'What is the capital city of Australia?',
    correct_answer: 'Canberra',
    incorrect_answers: ['Sydney', 'Melbourne', 'Perth']
  },
  {
    category: 'Geography',
    type: 'multiple',
    difficulty: 'medium',
    question: 'Which river is the longest in the world?',
    correct_answer: 'The Nile',
    incorrect_answers: ['The Amazon', 'The Yangtze', 'The Mississippi']
  },
  {
    category: 'History',
    type: 'multiple',
    difficulty: 'medium',
    question: 'In which year did World War II end?',
    correct_answer: '1945',
    incorrect_answers: ['1939', '1918', '1950']
  },
  {
    category: 'History',
    type: 'boolean',
    difficulty: 'easy',
    question: 'The Roman Empire fell in the year 476 AD.',
    correct_answer: 'True',
    incorrect_answers: ['False']
  },
  {
    category: 'Entertainment: Film',
    type: 'multiple',
    difficulty: 'easy',
    question: 'Who directed the movie "Jurassic Park" (1993)?',
    correct_answer: 'Steven Spielberg',
    incorrect_answers: ['James Cameron', 'George Lucas', 'Ridley Scott']
  },
  {
    category: 'Entertainment: Music',
    type: 'multiple',
    difficulty: 'medium',
    question: 'Which band released the album "The Dark Side of the Moon"?',
    correct_answer: 'Pink Floyd',
    incorrect_answers: ['The Beatles', 'Led Zeppelin', 'Queen']
  },
  {
    category: 'Sports',
    type: 'multiple',
    difficulty: 'easy',
    question: 'How many players are on a standard soccer team on the field?',
    correct_answer: '11',
    incorrect_answers: ['9', '10', '12']
  },
  {
    category: 'Science: Computers',
    type: 'multiple',
    difficulty: 'medium',
    question: 'What does "CPU" stand for?',
    correct_answer: 'Central Processing Unit',
    incorrect_answers: ['Computer Personal Unit', 'Central Process Utility', 'Core Processing Unit']
  },
  {
    category: 'Science: Computers',
    type: 'boolean',
    difficulty: 'easy',
    question: 'HTML is a programming language.',
    correct_answer: 'False',
    incorrect_answers: ['True']
  },
  {
    category: 'Science & Nature',
    type: 'multiple',
    difficulty: 'hard',
    question: 'What is the powerhouse of the cell?',
    correct_answer: 'Mitochondria',
    incorrect_answers: ['Ribosome', 'Nucleus', 'Golgi apparatus']
  },
  {
    category: 'General Knowledge',
    type: 'multiple',
    difficulty: 'medium',
    question: 'How many sides does a hexagon have?',
    correct_answer: '6',
    incorrect_answers: ['5', '7', '8']
  }
];
