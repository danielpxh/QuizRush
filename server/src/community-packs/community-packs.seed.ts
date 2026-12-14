/**
 * Curated starter packs for the Community tab. Seeded once when the table is
 * empty. Questions are classic pub-quiz staples (fact-checked general
 * knowledge); the wider question pool remains sourced from Open Trivia DB
 * (CC BY-SA 4.0, https://opentdb.com).
 */

export interface SeedQuestion {
  id: string;
  type: 'multiple' | 'boolean';
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  correctAnswer: string;
  incorrectAnswers: string[];
}

export interface SeedPack {
  name: string;
  description: string;
  tags: string;
  questions: SeedQuestion[];
}

function q(
  id: string,
  difficulty: SeedQuestion['difficulty'],
  question: string,
  correctAnswer: string,
  incorrectAnswers: string[],
): SeedQuestion {
  return {
    id,
    type: 'multiple',
    difficulty,
    question,
    correctAnswer,
    incorrectAnswers,
  };
}

function tf(
  id: string,
  difficulty: SeedQuestion['difficulty'],
  question: string,
  correctAnswer: boolean,
): SeedQuestion {
  return {
    id,
    type: 'boolean',
    difficulty,
    question,
    correctAnswer: correctAnswer ? 'True' : 'False',
    incorrectAnswers: [correctAnswer ? 'False' : 'True'],
  };
}

export const SEED_PACKS: SeedPack[] = [
  {
    name: 'Science & Nature Basics',
    description: 'Ten crowd-pleasing science questions, from chemistry to astronomy.',
    tags: 'science,nature,general',
    questions: [
      q('sci-1', 'easy', 'What is the chemical symbol for gold?', 'Au', ['Ag', 'Gd', 'Go']),
      q('sci-2', 'easy', 'How many planets are in our solar system?', '8', ['7', '9', '10']),
      q('sci-3', 'easy', 'What gas do plants primarily absorb for photosynthesis?', 'Carbon dioxide', ['Oxygen', 'Nitrogen', 'Hydrogen']),
      q('sci-4', 'medium', 'What is the hardest naturally occurring substance on Earth?', 'Diamond', ['Quartz', 'Steel', 'Granite']),
      q('sci-5', 'medium', 'Approximately how fast does light travel in a vacuum?', '300,000 km/s', ['150,000 km/s', '500,000 km/s', '1,000,000 km/s']),
      q('sci-6', 'medium', 'What part of the human brain controls balance and coordination?', 'Cerebellum', ['Cerebrum', 'Medulla', 'Hypothalamus']),
      q('sci-7', 'hard', 'Which subatomic particle carries a negative charge?', 'Electron', ['Proton', 'Neutron', 'Positron']),
      q('sci-8', 'hard', 'What is the most abundant gas in Earth&#39;s atmosphere?', 'Nitrogen', ['Oxygen', 'Carbon dioxide', 'Argon']),
      tf('sci-9', 'easy', 'Sound travels faster in water than in air.', true),
      tf('sci-10', 'medium', 'A proton has the same mass as an electron.', false),
    ],
  },
  {
    name: 'World Geography Tour',
    description: 'Capitals, rivers, mountains and flags — a trip around the globe.',
    tags: 'geography,travel,general',
    questions: [
      q('geo-1', 'easy', 'What is the capital of Australia?', 'Canberra', ['Sydney', 'Melbourne', 'Perth']),
      q('geo-2', 'easy', 'Which is the longest river in the world?', 'The Nile', ['The Amazon', 'The Yangtze', 'The Mississippi']),
      q('geo-3', 'easy', 'Which country has the most people?', 'India', ['China', 'United States', 'Indonesia']),
      q('geo-4', 'medium', 'Mount Kilimanjaro is located in which country?', 'Tanzania', ['Kenya', 'Uganda', 'Ethiopia']),
      q('geo-5', 'medium', 'Which sea is the saltiest of these?', 'The Dead Sea', ['The Red Sea', 'The Baltic Sea', 'The Black Sea']),
      q('geo-6', 'medium', 'In which country would you find the city of Marrakesh?', 'Morocco', ['Egypt', 'Tunisia', 'Algeria']),
      q('geo-7', 'hard', 'Which two countries share the longest international border?', 'Canada and the United States', ['Russia and China', 'Argentina and Chile', 'Mongolia and China']),
      q('geo-8', 'hard', 'What is the smallest country in the world by area?', 'Vatican City', ['Monaco', 'Nauru', 'San Marino']),
      tf('geo-9', 'easy', 'Africa is crossed by the equator.', true),
      tf('geo-10', 'medium', 'Brazil borders every South American country except Chile and Ecuador.', true),
    ],
  },
  {
    name: 'Movies & TV Night',
    description: 'Blockbusters, classics and small-screen favourites.',
    tags: 'movies,tv,entertainment',
    questions: [
      q('mov-1', 'easy', 'Which movie features a character named Jack Dawson?', 'Titanic', ['Inception', 'Gladiator', 'The Departed']),
      q('mov-2', 'easy', 'Who directed the movie "Jurassic Park"?', 'Steven Spielberg', ['James Cameron', 'Ridley Scott', 'George Lucas']),
      q('mov-3', 'easy', 'In "The Matrix", which colour pill does Neo take?', 'Red', ['Blue', 'Green', 'Yellow']),
      q('mov-4', 'medium', 'Which animated studio produced "Toy Story"?', 'Pixar', ['DreamWorks', 'Illumination', 'Studio Ghibli']),
      q('mov-5', 'medium', 'What is the name of the fictional kingdom in "Frozen"?', 'Arendelle', ['Agrabah', 'Corona', 'DunBroch']),
      q('mov-6', 'medium', 'Which TV series is set in the fictional town of Hawkins, Indiana?', 'Stranger Things', ['Riverdale', 'Twin Peaks', 'Dark']),
      q('mov-7', 'hard', 'Which film won the first Academy Award for Best Picture?', 'Wings', ['Sunrise', 'The Jazz Singer', 'Metropolis']),
      q('mov-8', 'hard', 'Who played the Joker in "The Dark Knight"?', 'Heath Ledger', ['Joaquin Phoenix', 'Jack Nicholson', 'Jared Leto']),
      tf('mov-9', 'easy', '"The Lion King" was originally titled "King of the Jungle".', true),
      tf('mov-10', 'medium', 'Alfred Hitchcock directed "Psycho".', true),
    ],
  },
  {
    name: 'History Highlights',
    description: 'Empires, revolutions and turning points from the last two millennia.',
    tags: 'history,general',
    questions: [
      q('his-1', 'easy', 'In which year did World War II end?', '1945', ['1939', '1944', '1946']),
      q('his-2', 'easy', 'Who was the first President of the United States?', 'George Washington', ['Thomas Jefferson', 'John Adams', 'Abraham Lincoln']),
      q('his-3', 'easy', 'The Great Pyramid of Giza is in which country?', 'Egypt', ['Sudan', 'Iraq', 'Mexico']),
      q('his-4', 'medium', 'Who was the Roman emperor when Mount Vesuvius destroyed Pompeii?', 'Titus', ['Nero', 'Augustus', 'Trajan']),
      q('his-5', 'medium', 'Which wall fell in 1989, marking the end of the Cold War era?', 'The Berlin Wall', ['The Great Wall', 'Hadrian&#39;s Wall', 'The Western Wall']),
      q('his-6', 'medium', 'The Hundred Years&#39; War was fought between which two countries?', 'England and France', ['Spain and Portugal', 'France and Germany', 'England and Scotland']),
      q('his-7', 'hard', 'Who was the last Tsar of Russia?', 'Nicholas II', ['Alexander III', 'Peter III', 'Ivan VI']),
      q('his-8', 'hard', 'Which ancient civilization built Machu Picchu?', 'The Inca', ['The Maya', 'The Aztec', 'The Olmec']),
      tf('his-9', 'easy', 'The French Revolution began in 1789.', true),
      tf('his-10', 'medium', 'Cleopatra was Egyptian by birth and ethnicity.', false),
    ],
  },
  {
    name: 'Video Game Vault',
    description: 'From arcade classics to modern blockbusters.',
    tags: 'games,entertainment',
    questions: [
      q('gam-1', 'easy', 'What is the name of the plumber hero of Nintendo&#39;s flagship platformer series?', 'Mario', ['Luigi', 'Sonic', 'Link']),
      q('gam-2', 'easy', 'In which game do players build with blocks named "creepers" as enemies?', 'Minecraft', ['Roblox', 'Terraria', 'Fortnite']),
      q('gam-3', 'easy', 'Which company created the PlayStation console?', 'Sony', ['Microsoft', 'Sega', 'Nintendo']),
      q('gam-4', 'medium', 'What is the best-selling video game of all time?', 'Minecraft', ['Tetris', 'GTA V', 'Wii Sports']),
      q('gam-5', 'medium', 'In "The Legend of Zelda", what is the hero&#39;s name?', 'Link', ['Zelda', 'Ganon', 'Navi']),
      q('gam-6', 'medium', 'Which game popularized the "battle royale" genre in 2017 alongside PUBG?', 'Fortnite', ['Apex Legends', 'Warzone', 'Valorant']),
      q('gam-7', 'hard', 'What was the first video game to be played in space?', 'Tetris', ['Pong', 'Super Mario Land', 'Pokemon']),
      q('gam-8', 'hard', 'Which Sega console competed with the PlayStation 2?', 'The Dreamcast', ['The Saturn', 'The Genesis', 'The Game Gear']),
      tf('gam-9', 'easy', 'Sonic the Hedgehog is Sega&#39;s mascot.', true),
      tf('gam-10', 'medium', '"Half-Life 3" has been released.', false),
    ],
  },
  {
    name: 'Music Chart-Toppers',
    description: 'Artists, albums and one-hit wonders across the decades.',
    tags: 'music,entertainment',
    questions: [
      q('mus-1', 'easy', 'Which band released the album "Abbey Road"?', 'The Beatles', ['The Rolling Stones', 'The Who', 'Pink Floyd']),
      q('mus-2', 'easy', 'Who is known as the "King of Pop"?', 'Michael Jackson', ['Elvis Presley', 'Prince', 'Justin Timberlake']),
      q('mus-3', 'easy', 'How many strings does a standard guitar have?', '6', ['4', '5', '7']),
      q('mus-4', 'medium', 'Which artist released the album "1989"?', 'Taylor Swift', ['Adele', 'Katy Perry', 'Lorde']),
      q('mus-5', 'medium', 'Freddie Mercury was the lead singer of which band?', 'Queen', ['Led Zeppelin', 'The Doors', 'Deep Purple']),
      q('mus-6', 'medium', 'Which streaming service is known for its "Wrapped" year-in-review feature?', 'Spotify', ['Apple Music', 'Tidal', 'Deezer']),
      q('mus-7', 'hard', 'Which composer wrote "The Four Seasons"?', 'Antonio Vivaldi', ['Johann Sebastian Bach', 'Wolfgang Amadeus Mozart', 'Joseph Haydn']),
      q('mus-8', 'hard', 'What was Beyoncé&#39;s debut solo album?', 'Dangerously in Love', ['B&#39;Day', 'I Am... Sasha Fierce', 'Lemonade']),
      tf('mus-9', 'easy', 'Beethoven could hear perfectly throughout his entire life.', false),
      tf('mus-10', 'medium', 'Elvis Presley never performed a concert outside North America.', true),
    ],
  },
];
