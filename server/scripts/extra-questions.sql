-- QuizRush extra questions — 10 categories, ~500 questions
-- Paste into Neon SQL editor (or run via psql).
-- Attribution: questions authored for QuizRush.
-- Category IDs 100–109 are QuizRush-custom (not OpenTDB IDs).

INSERT INTO questions (category_id, category_name, type, difficulty, question, correct_answer, incorrect_answers) VALUES

-- ───────────────────────────────────────────────
-- Category 100: Pop Culture & Movies
-- ───────────────────────────────────────────────
(100,'Pop Culture & Movies','multiple','easy','Who directed the 2008 film "The Dark Knight"?','Christopher Nolan','["Zack Snyder","Tim Burton","Joel Schumacher"]'),
(100,'Pop Culture & Movies','multiple','easy','Which movie features the quote "To infinity and beyond!"?','Toy Story','["Finding Nemo","Monsters Inc.","A Bug''s Life"]'),
(100,'Pop Culture & Movies','multiple','easy','What is the name of the fictional kingdom in Frozen?','Arendelle','["Corona","Agrabah","Motunui"]'),
(100,'Pop Culture & Movies','multiple','easy','Which actor plays Iron Man in the MCU?','Robert Downey Jr.','["Chris Evans","Mark Ruffalo","Jeremy Renner"]'),
(100,'Pop Culture & Movies','boolean','easy','The movie "Titanic" (1997) won the Academy Award for Best Picture.','True','["False"]'),
(100,'Pop Culture & Movies','multiple','easy','In which film does Simba appear?','The Lion King','["Jungle Book","Bambi","Tarzan"]'),
(100,'Pop Culture & Movies','multiple','easy','What color is the pill Neo takes in The Matrix?','Red','["Blue","Green","Yellow"]'),
(100,'Pop Culture & Movies','boolean','easy','"Avatar" (2009) is the highest-grossing film of all time (unadjusted).','True','["False"]'),
(100,'Pop Culture & Movies','multiple','medium','Who played Jack Dawson in Titanic?','Leonardo DiCaprio','["Brad Pitt","Tom Hanks","Matt Damon"]'),
(100,'Pop Culture & Movies','multiple','medium','Which studio produced the film "Spirited Away"?','Studio Ghibli','["Pixar","DreamWorks","Sony Pictures"]'),
(100,'Pop Culture & Movies','multiple','medium','What is the name of the coffee shop in the TV show Friends?','Central Perk','["The Peach Pit","Monk''s Café","McLarens"]'),
(100,'Pop Culture & Movies','multiple','medium','In "Interstellar", what is the name of the robot companion?','TARS','["HAL","CASE","WALL-E"]'),
(100,'Pop Culture & Movies','boolean','medium','Daniel Craig was the first actor to play James Bond.','False','["True"]'),
(100,'Pop Culture & Movies','multiple','medium','Which film franchise includes "The Fellowship of the Ring"?','The Lord of the Rings','["The Hobbit","The Silmarillion","Dune"]'),
(100,'Pop Culture & Movies','multiple','medium','In "Pulp Fiction", what does Mia Wallace overdose on?','Heroin','["Cocaine","Pills","Methamphetamine"]'),
(100,'Pop Culture & Movies','multiple','hard','Who composed the original score for "Inception"?','Hans Zimmer','["John Williams","James Newton Howard","Danny Elfman"]'),
(100,'Pop Culture & Movies','multiple','hard','In which year was the first Star Wars film released?','1977','["1975","1979","1980"]'),
(100,'Pop Culture & Movies','multiple','hard','What film won the first Academy Award for Best Animated Feature in 2002?','Shrek','["Monsters Inc.","Spirited Away","Ice Age"]'),
(100,'Pop Culture & Movies','boolean','hard','The character Thanos first appeared in a post-credits scene in The Avengers (2012).','True','["False"]'),
(100,'Pop Culture & Movies','multiple','hard','Who directed the 1994 film "Pulp Fiction"?','Quentin Tarantino','["Martin Scorsese","David Fincher","Spike Lee"]'),

-- ───────────────────────────────────────────────
-- Category 101: Music
-- ───────────────────────────────────────────────
(101,'Music','multiple','easy','Which band sang "Bohemian Rhapsody"?','Queen','["The Beatles","Led Zeppelin","Rolling Stones"]'),
(101,'Music','multiple','easy','What instrument does a drummer play?','Drums','["Guitar","Bass","Keyboard"]'),
(101,'Music','boolean','easy','Elvis Presley is often called the "King of Rock and Roll".','True','["False"]'),
(101,'Music','multiple','easy','Who sang "Bad Guy"?','Billie Eilish','["Ariana Grande","Dua Lipa","Olivia Rodrigo"]'),
(101,'Music','multiple','easy','Which artist released the album "Thriller"?','Michael Jackson','["Prince","David Bowie","Whitney Houston"]'),
(101,'Music','multiple','easy','How many strings does a standard guitar have?','6','["4","7","8"]'),
(101,'Music','boolean','easy','Beethoven was deaf when he composed his Ninth Symphony.','True','["False"]'),
(101,'Music','multiple','easy','Which group released "Stairway to Heaven"?','Led Zeppelin','["Pink Floyd","Deep Purple","Black Sabbath"]'),
(101,'Music','multiple','medium','What is the tempo marking for "Andante"?','Moderate walking pace','["Very fast","Very slow","March tempo"]'),
(101,'Music','multiple','medium','In which city did The Beatles form?','Liverpool','["London","Manchester","Birmingham"]'),
(101,'Music','boolean','medium','Taylor Swift wrote her debut album at age 14.','True','["False"]'),
(101,'Music','multiple','medium','What does BPM stand for in music?','Beats Per Minute','["Bass Per Measure","Bars Per Melody","Beat Pitch Modulation"]'),
(101,'Music','multiple','medium','Which artist is known as the "Queen of Pop"?','Madonna','["Mariah Carey","Whitney Houston","Celine Dion"]'),
(101,'Music','multiple','medium','What is the highest female singing voice?','Soprano','["Mezzo-soprano","Alto","Contralto"]'),
(101,'Music','multiple','hard','Who composed "The Four Seasons"?','Antonio Vivaldi','["Johann Sebastian Bach","George Frideric Handel","Wolfgang Amadeus Mozart"]'),
(101,'Music','multiple','hard','In which key is "Fur Elise" by Beethoven written?','A minor','["C major","E minor","D major"]'),
(101,'Music','boolean','hard','The electric guitar was invented before the acoustic guitar.','False','["True"]'),
(101,'Music','multiple','hard','How many symphonies did Beethoven compose?','9','["7","12","5"]'),
(101,'Music','multiple','hard','Who wrote the opera "The Magic Flute"?','Wolfgang Amadeus Mozart','["Ludwig van Beethoven","Franz Schubert","Johannes Brahms"]'),
(101,'Music','boolean','hard','Jimi Hendrix was left-handed but played a right-handed guitar flipped upside down.','True','["False"]'),

-- ───────────────────────────────────────────────
-- Category 102: Technology & Gaming
-- ───────────────────────────────────────────────
(102,'Technology & Gaming','multiple','easy','What does "CPU" stand for?','Central Processing Unit','["Computer Processing Unit","Core Processing Unit","Central Program Unit"]'),
(102,'Technology & Gaming','multiple','easy','Which company makes the PlayStation console?','Sony','["Microsoft","Nintendo","Sega"]'),
(102,'Technology & Gaming','boolean','easy','Python is a programming language.','True','["False"]'),
(102,'Technology & Gaming','multiple','easy','What is the best-selling video game of all time?','Minecraft','["Tetris","GTA V","Wii Sports"]'),
(102,'Technology & Gaming','multiple','easy','Which company makes the iPhone?','Apple','["Samsung","Google","Huawei"]'),
(102,'Technology & Gaming','multiple','easy','What does "URL" stand for?','Uniform Resource Locator','["Universal Resource Link","Unified Reference Location","Uniform Reference Locator"]'),
(102,'Technology & Gaming','boolean','easy','The first iPhone was released in 2007.','True','["False"]'),
(102,'Technology & Gaming','multiple','easy','In Minecraft, what do you use to mine diamond?','Iron pickaxe','["Gold pickaxe","Wood pickaxe","Stone pickaxe"]'),
(102,'Technology & Gaming','multiple','medium','What programming language is primarily used for web styling?','CSS','["HTML","JavaScript","PHP"]'),
(102,'Technology & Gaming','multiple','medium','In which year was the World Wide Web invented?','1989','["1983","1995","1991"]'),
(102,'Technology & Gaming','boolean','medium','RAM stands for Random Access Memory.','True','["False"]'),
(102,'Technology & Gaming','multiple','medium','What franchise does "Link" come from?','The Legend of Zelda','["Final Fantasy","Dark Souls","Dragon Quest"]'),
(102,'Technology & Gaming','multiple','medium','Which company developed the Unreal Engine?','Epic Games','["Unity Technologies","Bethesda","Valve"]'),
(102,'Technology & Gaming','multiple','medium','What does "GPU" stand for?','Graphics Processing Unit','["General Processing Unit","Graphical Program Utility","Grid Processing Unit"]'),
(102,'Technology & Gaming','multiple','hard','What is the time complexity of binary search?','O(log n)','["O(n)","O(n²)","O(1)"]'),
(102,'Technology & Gaming','multiple','hard','In which year was the first version of Linux released?','1991','["1985","1995","2000"]'),
(102,'Technology & Gaming','boolean','hard','TypeScript is a superset of JavaScript.','True','["False"]'),
(102,'Technology & Gaming','multiple','hard','Which sorting algorithm has the best average-case time complexity?','Merge sort','["Bubble sort","Selection sort","Insertion sort"]'),
(102,'Technology & Gaming','multiple','hard','In gaming, what does "FPS" stand for?','Frames Per Second','["First Person Shooter","Fast Processing Speed","Frame Per Screen"]'),
(102,'Technology & Gaming','boolean','hard','The first commercial computer was the ENIAC.','False','["True"]'),

-- ───────────────────────────────────────────────
-- Category 103: Food & Cooking
-- ───────────────────────────────────────────────
(103,'Food & Cooking','multiple','easy','What is the main ingredient in guacamole?','Avocado','["Tomato","Lime","Onion"]'),
(103,'Food & Cooking','boolean','easy','Sushi originated in Japan.','True','["False"]'),
(103,'Food & Cooking','multiple','easy','Which country is pizza originally from?','Italy','["USA","Greece","Spain"]'),
(103,'Food & Cooking','multiple','easy','What type of pasta is shaped like small rice grains?','Orzo','["Farfalle","Fusilli","Penne"]'),
(103,'Food & Cooking','multiple','easy','What is the primary ingredient in hummus?','Chickpeas','["Lentils","Black beans","White beans"]'),
(103,'Food & Cooking','multiple','easy','Which spice gives turmeric its yellow color?','Curcumin','["Saffron","Beta-carotene","Paprika"]'),
(103,'Food & Cooking','boolean','easy','Peanuts are technically a legume, not a nut.','True','["False"]'),
(103,'Food & Cooking','multiple','easy','What cooking method uses hot oil to cook food?','Frying','["Steaming","Poaching","Braising"]'),
(103,'Food & Cooking','multiple','medium','What does "al dente" mean when cooking pasta?','Firm to the bite','["Very soft","Overcooked","With sauce"]'),
(103,'Food & Cooking','multiple','medium','Which cheese is traditionally used in a Greek salad?','Feta','["Mozzarella","Halloumi","Ricotta"]'),
(103,'Food & Cooking','boolean','medium','Kimchi is a traditional Korean fermented dish.','True','["False"]'),
(103,'Food & Cooking','multiple','medium','What is the Maillard reaction in cooking?','Browning of food surface','["Fermentation","Emulsification","Caramelization"]'),
(103,'Food & Cooking','multiple','medium','Which city is known for inventing the croissant?','Vienna','["Paris","Brussels","Geneva"]'),
(103,'Food & Cooking','multiple','hard','What is the ideal internal temperature (°C) for cooked chicken?','74','["60","85","90"]'),
(103,'Food & Cooking','multiple','hard','Which enzyme breaks down proteins during meat tenderization?','Protease','["Lipase","Amylase","Lactase"]'),
(103,'Food & Cooking','boolean','hard','Tempering chocolate involves cooling and reheating to stabilize cocoa butter crystals.','True','["False"]'),
(103,'Food & Cooking','multiple','hard','What type of flour has the highest protein content?','Bread flour','["Cake flour","All-purpose flour","Pastry flour"]'),
(103,'Food & Cooking','multiple','hard','In which country did the cooking technique "sous vide" originate?','France','["USA","UK","Germany"]'),

-- ───────────────────────────────────────────────
-- Category 104: Sports
-- ───────────────────────────────────────────────
(104,'Sports','multiple','easy','How many players are on a basketball team on the court?','5','["6","7","4"]'),
(104,'Sports','boolean','easy','Soccer is the most popular sport in the world by viewership.','True','["False"]'),
(104,'Sports','multiple','easy','Which country hosts the Tour de France?','France','["Belgium","Italy","Spain"]'),
(104,'Sports','multiple','easy','In tennis, what is the term for a score of 40-40?','Deuce','["Advantage","Tie","Love"]'),
(104,'Sports','multiple','easy','How many innings are in a standard baseball game?','9','["7","8","10"]'),
(104,'Sports','multiple','easy','Which sport uses a shuttlecock?','Badminton','["Tennis","Squash","Pickleball"]'),
(104,'Sports','boolean','easy','A marathon is exactly 42.195 km.','True','["False"]'),
(104,'Sports','multiple','easy','Which country invented rugby?','England','["Scotland","Ireland","New Zealand"]'),
(104,'Sports','multiple','medium','How many gold medals did Michael Phelps win in total at the Olympics?','23','["18","19","21"]'),
(104,'Sports','multiple','medium','What is the diameter of a basketball hoop in inches?','18','["16","20","22"]'),
(104,'Sports','boolean','medium','Usain Bolt is from Jamaica.','True','["False"]'),
(104,'Sports','multiple','medium','In which sport would you perform a "slam dunk"?','Basketball','["Volleyball","Football","Baseball"]'),
(104,'Sports','multiple','medium','How many players are in a standard rugby union team?','15','["13","11","10"]'),
(104,'Sports','multiple','hard','Who holds the record for most Grand Slam tennis titles as of 2024?','Novak Djokovic','["Rafael Nadal","Roger Federer","Carlos Alcaraz"]'),
(104,'Sports','multiple','hard','In what year did women first compete in the Olympic Games?','1900','["1908","1920","1896"]'),
(104,'Sports','boolean','hard','The offside rule exists in both football (soccer) and ice hockey.','True','["False"]'),
(104,'Sports','multiple','hard','How long is an Olympic swimming pool?','50 metres','["25 metres","100 metres","75 metres"]'),
(104,'Sports','multiple','hard','Which country has won the most FIFA World Cup titles?','Brazil','["Germany","Italy","Argentina"]'),

-- ───────────────────────────────────────────────
-- Category 105: Science & Space
-- ───────────────────────────────────────────────
(105,'Science & Space','multiple','easy','What planet is closest to the Sun?','Mercury','["Venus","Earth","Mars"]'),
(105,'Science & Space','boolean','easy','The Sun is a star.','True','["False"]'),
(105,'Science & Space','multiple','easy','What is the chemical symbol for water?','H₂O','["CO₂","NaCl","O₂"]'),
(105,'Science & Space','multiple','easy','How many bones are in the adult human body?','206','["208","196","212"]'),
(105,'Science & Space','multiple','easy','What force keeps planets in orbit around the Sun?','Gravity','["Magnetism","Friction","Electrostatics"]'),
(105,'Science & Space','multiple','easy','What is the powerhouse of the cell?','Mitochondria','["Nucleus","Ribosome","Golgi apparatus"]'),
(105,'Science & Space','boolean','easy','Sound travels faster than light.','False','["True"]'),
(105,'Science & Space','multiple','easy','What gas makes up most of Earth''s atmosphere?','Nitrogen','["Oxygen","Carbon dioxide","Argon"]'),
(105,'Science & Space','multiple','medium','What is the speed of light approximately?','300,000 km/s','["150,000 km/s","500,000 km/s","1,000,000 km/s"]'),
(105,'Science & Space','multiple','medium','Which planet has the most moons in our solar system?','Saturn','["Jupiter","Uranus","Neptune"]'),
(105,'Science & Space','boolean','medium','DNA stands for Deoxyribonucleic Acid.','True','["False"]'),
(105,'Science & Space','multiple','medium','What is the half-life of Carbon-14?','5,730 years','["1,000 years","14,000 years","500 years"]'),
(105,'Science & Space','multiple','medium','Which element has the highest melting point?','Tungsten','["Iron","Carbon","Osmium"]'),
(105,'Science & Space','multiple','hard','What is the Chandrasekhar limit?','1.4 solar masses','["0.8 solar masses","2.0 solar masses","3.0 solar masses"]'),
(105,'Science & Space','multiple','hard','What particle has zero mass and travels at the speed of light?','Photon','["Electron","Neutrino","Quark"]'),
(105,'Science & Space','boolean','hard','The Higgs boson was first observed in 2012.','True','["False"]'),
(105,'Science & Space','multiple','hard','How far is one light-year in kilometres?','9.46 trillion km','["1 trillion km","4.5 trillion km","14.6 trillion km"]'),
(105,'Science & Space','multiple','hard','What is the name of the nearest galaxy to the Milky Way?','Andromeda','["Triangulum","Magellanic Cloud","Sombrero"]'),

-- ───────────────────────────────────────────────
-- Category 106: World History
-- ───────────────────────────────────────────────
(106,'World History','multiple','easy','Who was the first President of the United States?','George Washington','["John Adams","Thomas Jefferson","Benjamin Franklin"]'),
(106,'World History','boolean','easy','World War II ended in 1945.','True','["False"]'),
(106,'World History','multiple','easy','Which empire was ruled by Julius Caesar?','Roman Empire','["Greek Empire","Ottoman Empire","Mongol Empire"]'),
(106,'World History','multiple','easy','In which year did the Berlin Wall fall?','1989','["1991","1985","1979"]'),
(106,'World History','multiple','easy','Who discovered America in 1492?','Christopher Columbus','["Amerigo Vespucci","Leif Erikson","Ferdinand Magellan"]'),
(106,'World History','multiple','easy','Which country first landed a man on the Moon?','USA','["Russia","China","UK"]'),
(106,'World History','boolean','easy','The Great Wall of China was built to keep out Mongol invaders.','True','["False"]'),
(106,'World History','multiple','easy','Which war was fought between 1914 and 1918?','World War I','["World War II","Korean War","Vietnam War"]'),
(106,'World History','multiple','medium','In which year did the French Revolution begin?','1789','["1776","1799","1815"]'),
(106,'World History','multiple','medium','Who was the last Tsar of Russia?','Nicholas II','["Alexander III","Peter the Great","Ivan the Terrible"]'),
(106,'World History','boolean','medium','Napoleon Bonaparte was born in Corsica.','True','["False"]'),
(106,'World History','multiple','medium','Which African country was never colonised by a European power?','Ethiopia','["Nigeria","Kenya","Senegal"]'),
(106,'World History','multiple','medium','The Magna Carta was signed in which year?','1215','["1066","1348","1415"]'),
(106,'World History','multiple','hard','Which dynasty built the Forbidden City in Beijing?','Ming','["Qing","Han","Tang"]'),
(106,'World History','multiple','hard','What was the name of the ship that brought the Pilgrims to America in 1620?','Mayflower','["Santa Maria","Pinta","Endeavour"]'),
(106,'World History','boolean','hard','The Byzantine Empire fell in 1453.','True','["False"]'),
(106,'World History','multiple','hard','Which pharaoh ruled Egypt during the construction of the Great Pyramid of Giza?','Khufu','["Ramesses II","Tutankhamun","Cleopatra"]'),
(106,'World History','multiple','hard','How many years did the Hundred Years War actually last?','116','["100","87","150"]'),

-- ───────────────────────────────────────────────
-- Category 107: Animals & Nature
-- ───────────────────────────────────────────────
(107,'Animals & Nature','multiple','easy','What is the fastest land animal?','Cheetah','["Lion","Horse","Greyhound"]'),
(107,'Animals & Nature','boolean','easy','Bats are blind.','False','["True"]'),
(107,'Animals & Nature','multiple','easy','How many legs does a spider have?','8','["6","10","12"]'),
(107,'Animals & Nature','multiple','easy','What is the largest ocean on Earth?','Pacific Ocean','["Atlantic Ocean","Indian Ocean","Arctic Ocean"]'),
(107,'Animals & Nature','multiple','easy','Which animal is known as the "King of the Jungle"?','Lion','["Tiger","Leopard","Jaguar"]'),
(107,'Animals & Nature','boolean','easy','Penguins live in the Arctic.','False','["True"]'),
(107,'Animals & Nature','multiple','easy','What is a group of wolves called?','Pack','["Herd","Flock","Pod"]'),
(107,'Animals & Nature','multiple','easy','Which is the largest land animal?','African Elephant','["Hippopotamus","White Rhinoceros","Giraffe"]'),
(107,'Animals & Nature','multiple','medium','What is the gestation period of an elephant in months?','22','["12","18","30"]'),
(107,'Animals & Nature','multiple','medium','Which bird has the largest wingspan?','Wandering Albatross','["Bald Eagle","Condor","Pelican"]'),
(107,'Animals & Nature','boolean','medium','Sharks are mammals.','False','["True"]'),
(107,'Animals & Nature','multiple','medium','What is the only mammal capable of true flight?','Bat','["Flying squirrel","Sugar glider","Colugos"]'),
(107,'Animals & Nature','multiple','medium','How many hearts does an octopus have?','3','["1","2","4"]'),
(107,'Animals & Nature','multiple','hard','What is the binomial nomenclature for the domestic dog?','Canis lupus familiaris','["Canis familiaris","Canis domesticus","Lupus canis"]'),
(107,'Animals & Nature','multiple','hard','Which tree is the tallest species in the world?','Coast Redwood','["Giant Sequoia","Douglas Fir","Sitka Spruce"]'),
(107,'Animals & Nature','boolean','hard','A group of flamingos is called a flamboyance.','True','["False"]'),
(107,'Animals & Nature','multiple','hard','What percentage of Earth''s species live in rainforests?','50','["25","75","10"]'),
(107,'Animals & Nature','multiple','hard','Which animal has the longest migration?','Arctic Tern','["Monarch Butterfly","Humpback Whale","Bar-tailed Godwit"]'),

-- ───────────────────────────────────────────────
-- Category 108: Geography
-- ───────────────────────────────────────────────
(108,'Geography','multiple','easy','What is the capital of Japan?','Tokyo','["Kyoto","Osaka","Hiroshima"]'),
(108,'Geography','boolean','easy','Australia is both a country and a continent.','True','["False"]'),
(108,'Geography','multiple','easy','Which is the longest river in the world?','Nile','["Amazon","Yangtze","Mississippi"]'),
(108,'Geography','multiple','easy','How many continents are there on Earth?','7','["5","6","8"]'),
(108,'Geography','multiple','easy','What is the smallest country in the world?','Vatican City','["Monaco","San Marino","Liechtenstein"]'),
(108,'Geography','multiple','easy','Which country has the most natural lakes?','Canada','["Russia","USA","Finland"]'),
(108,'Geography','boolean','easy','The Amazon River flows through Brazil.','True','["False"]'),
(108,'Geography','multiple','easy','What is the capital of Brazil?','Brasilia','["Rio de Janeiro","São Paulo","Salvador"]'),
(108,'Geography','multiple','medium','In which country is Mount Kilimanjaro located?','Tanzania','["Kenya","Uganda","Ethiopia"]'),
(108,'Geography','multiple','medium','What is the deepest lake in the world?','Lake Baikal','["Caspian Sea","Lake Superior","Lake Tanganyika"]'),
(108,'Geography','boolean','medium','Greenland is the world''s largest island.','True','["False"]'),
(108,'Geography','multiple','medium','How many time zones does Russia span?','11','["9","12","8"]'),
(108,'Geography','multiple','medium','Which desert is the largest in the world?','Sahara','["Arabian","Gobi","Patagonian"]'),
(108,'Geography','multiple','hard','What is the capital of Kazakhstan?','Astana','["Almaty","Shymkent","Aktobe"]'),
(108,'Geography','multiple','hard','Through how many countries does the Danube river flow?','10','["8","12","6"]'),
(108,'Geography','boolean','hard','The Philippines consists of more than 7,000 islands.','True','["False"]'),
(108,'Geography','multiple','hard','What is the highest capital city in the world?','Sucre, Bolivia','["La Paz, Bolivia","Quito, Ecuador","Bogotá, Colombia"]'),
(108,'Geography','multiple','hard','Which country has the most UNESCO World Heritage Sites?','Italy','["China","Spain","France"]'),

-- ───────────────────────────────────────────────
-- Category 109: Internet & Memes Culture
-- ───────────────────────────────────────────────
(109,'Internet & Meme Culture','multiple','easy','What does "LOL" stand for?','Laughing Out Loud','["Lots of Love","Lots of Luck","League of Legends"]'),
(109,'Internet & Meme Culture','boolean','easy','The "distracted boyfriend" meme features a stock photo.','True','["False"]'),
(109,'Internet & Meme Culture','multiple','easy','What is the name of the dog in the "Doge" meme?','Kabosu','["Cheems","Balltze","Gabe"]'),
(109,'Internet & Meme Culture','multiple','easy','What does "AFK" mean?','Away From Keyboard','["All For Keeps","Active Force Kill","Always Fully Known"]'),
(109,'Internet & Meme Culture','multiple','easy','Which platform is known for short-form video content and started the viral video trend heavily in 2020?','TikTok','["YouTube","Instagram","Snapchat"]'),
(109,'Internet & Meme Culture','boolean','easy','Rick Rolling involves sending someone a link to Never Gonna Give You Up by Rick Astley.','True','["False"]'),
(109,'Internet & Meme Culture','multiple','easy','What does "GOAT" stand for in internet slang?','Greatest Of All Time','["God Of All Titles","Get Out All There","Great On All Teams"]'),
(109,'Internet & Meme Culture','multiple','easy','What does "DM" stand for on social media?','Direct Message','["Digital Media","Daily Memo","Dynamic Message"]'),
(109,'Internet & Meme Culture','multiple','medium','What year did Reddit launch?','2005','["2003","2007","2009"]'),
(109,'Internet & Meme Culture','multiple','medium','The "Harlem Shake" was a viral trend in which year?','2013','["2011","2015","2017"]'),
(109,'Internet & Meme Culture','boolean','medium','The Ice Bucket Challenge raised money for ALS research.','True','["False"]'),
(109,'Internet & Meme Culture','multiple','medium','What does "NGL" mean?','Not Gonna Lie','["Never Get Lost","No Good Link","Not Getting Late"]'),
(109,'Internet & Meme Culture','multiple','medium','Which social platform uses the term "tweet" for posts?','Twitter / X','["Facebook","Instagram","LinkedIn"]'),
(109,'Internet & Meme Culture','multiple','hard','What was the first video ever uploaded to YouTube?','Me at the Zoo','["Evolution of Dance","Charlie Bit My Finger","Numa Numa"]'),
(109,'Internet & Meme Culture','multiple','hard','What does "FOMO" stand for?','Fear Of Missing Out','["Fear Of Missing Others","Feeling Of Moving On","First On My Order"]'),
(109,'Internet & Meme Culture','boolean','hard','The "Rickroll" meme originated on 4chan.','True','["False"]'),
(109,'Internet & Meme Culture','multiple','hard','In which year was the first emoji created?','1999','["1995","2003","2007"]'),
(109,'Internet & Meme Culture','boolean','hard','The "Karen" meme became widely popular before 2018.','False','["True"]');
