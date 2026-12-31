export interface QuizQuestion {
  id: string;
  subject: string;
  grade: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_SUBJECTS = [
  'Math',
  'Science',
  'English',
  'History',
  'Geography',
  'Coding',
  'GK',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Astronomy',
  'Economics',
  'Civics',
  'Art & Music',
  'Logic & Puzzles',
  'World Languages',
  'True/False',
] as const;

export const QUIZ_GRADES = [
  'Grades 1-2',
  'Grades 3-4',
  'Grades 5-6',
  'Grades 7-8',
  'Grades 9-10',
  'Grades 11-12',
] as const;

export const QUIZ_BANK: QuizQuestion[] = [
  // ---------- MATH ----------
  {
    id: 'm_12_1',
    subject: 'Math',
    grade: 'Grades 1-2',
    question: 'What is 14 + 9?',
    options: ['21', '22', '23', '24'],
    correctIndex: 2,
    explanation: '14 + 6 = 20, and 20 + 3 = 23.',
  },
  {
    id: 'm_12_2',
    subject: 'Math',
    grade: 'Grades 1-2',
    question: 'How many sides does a rectangle have?',
    options: ['3', '4', '5', '6'],
    correctIndex: 1,
    explanation: 'A rectangle has 4 straight sides and 4 square corners.',
  },
  {
    id: 'm_12_3',
    subject: 'Math',
    grade: 'Grades 1-2',
    question: 'Which number comes right after 89?',
    options: ['88', '90', '91', '99'],
    correctIndex: 1,
    explanation: 'Counting up by 1 from 89 takes you to 90.',
  },
  {
    id: 'm_34_1',
    subject: 'Math',
    grade: 'Grades 3-4',
    question: 'What is 8 × 7?',
    options: ['54', '56', '64', '48'],
    correctIndex: 1,
    explanation: '8 groups of 7 equals 56 (and 7 × 7 = 49, plus 7 more = 56).',
  },
  {
    id: 'm_34_2',
    subject: 'Math',
    grade: 'Grades 3-4',
    question: 'Which fraction is equal to one half?',
    options: ['2/4', '1/3', '3/5', '2/6'],
    correctIndex: 0,
    explanation: 'Dividing top and bottom of 2/4 by 2 gives 1/2.',
  },
  {
    id: 'm_34_3',
    subject: 'Math',
    grade: 'Grades 3-4',
    question: 'What is the perimeter of a square with side length 5 cm?',
    options: ['10 cm', '15 cm', '20 cm', '25 cm'],
    correctIndex: 2,
    explanation: 'A square has 4 equal sides: 4 × 5 cm = 20 cm.',
  },
  {
    id: 'm_56_1',
    subject: 'Math',
    grade: 'Grades 5-6',
    question: 'What is 25% of 160?',
    options: ['30', '35', '40', '45'],
    correctIndex: 2,
    explanation: '25% is one quarter; 160 ÷ 4 = 40.',
  },
  {
    id: 'm_56_2',
    subject: 'Math',
    grade: 'Grades 5-6',
    question: 'Which number is a prime number?',
    options: ['21', '27', '29', '33'],
    correctIndex: 2,
    explanation: '29 is only divisible by 1 and 29; the others are divisible by 3.',
  },
  {
    id: 'm_56_3',
    subject: 'Math',
    grade: 'Grades 5-6',
    question: 'What is 3/4 + 1/4?',
    options: ['4/8', '1', '3/8', '2'],
    correctIndex: 1,
    explanation: 'With the same denominator, add the tops: (3 + 1)/4 = 4/4 = 1.',
  },
  {
    id: 'm_78_1',
    subject: 'Math',
    grade: 'Grades 7-8',
    question: 'Solve for x: 3x + 5 = 20',
    options: ['x = 3', 'x = 5', 'x = 6', 'x = 7'],
    correctIndex: 1,
    explanation: 'Subtract 5 from both sides (3x = 15), then divide by 3 to get x = 5.',
  },
  {
    id: 'm_78_2',
    subject: 'Math',
    grade: 'Grades 7-8',
    question: 'What is the sum of interior angles in any triangle?',
    options: ['90°', '180°', '270°', '360°'],
    correctIndex: 1,
    explanation: 'The three interior angles of every flat triangle always add up to 180°.',
  },
  {
    id: 'm_78_3',
    subject: 'Math',
    grade: 'Grades 7-8',
    question: 'What is the square root of 144?',
    options: ['11', '12', '13', '14'],
    correctIndex: 1,
    explanation: '12 × 12 = 144, so √144 = 12.',
  },
  {
    id: 'm_910_1',
    subject: 'Math',
    grade: 'Grades 9-10',
    question: 'In a right triangle with legs 6 and 8, what is the hypotenuse?',
    options: ['9', '10', '12', '14'],
    correctIndex: 1,
    explanation: 'By Pythagoras: √(6² + 8²) = √(36 + 64) = √100 = 10.',
  },
  {
    id: 'm_910_2',
    subject: 'Math',
    grade: 'Grades 9-10',
    question: 'What is sin(30°)?',
    options: ['0', '1/2', '√3/2', '1'],
    correctIndex: 1,
    explanation: 'In a 30-60-90 triangle, the opposite side is half the hypotenuse: sin(30°) = 1/2.',
  },
  {
    id: 'm_910_3',
    subject: 'Math',
    grade: 'Grades 9-10',
    question: 'If two fair coins are tossed, what is the probability of two heads?',
    options: ['1/2', '1/3', '1/4', '3/4'],
    correctIndex: 2,
    explanation: 'Out of 4 equally likely outcomes (HH, HT, TH, TT), only 1 is HH.',
  },
  {
    id: 'm_1112_1',
    subject: 'Math',
    grade: 'Grades 11-12',
    question: 'What is the derivative of f(x) = x² + 3x?',
    options: ['2x + 3', 'x + 3', '2x² + 3', '3x + 2'],
    correctIndex: 0,
    explanation: 'Applying the power rule gives 2x + 3.',
  },
  {
    id: 'm_1112_2',
    subject: 'Math',
    grade: 'Grades 11-12',
    question: 'What is log₁₀(1000)?',
    options: ['2', '3', '4', '10'],
    correctIndex: 1,
    explanation: '10³ = 1000, so log₁₀(1000) = 3.',
  },
  {
    id: 'm_1112_3',
    subject: 'Math',
    grade: 'Grades 11-12',
    question: 'What is ∫ 2x dx?',
    options: ['2 + C', 'x² + C', '2x² + C', 'x³/3 + C'],
    correctIndex: 1,
    explanation: 'The antiderivative of 2x is x² plus the constant of integration C.',
  },

  // ---------- SCIENCE ----------
  {
    id: 's_12_1',
    subject: 'Science',
    grade: 'Grades 1-2',
    question: 'Which part of a plant drinks water from the soil?',
    options: ['Leaves', 'Roots', 'Flowers', 'Fruit'],
    correctIndex: 1,
    explanation: 'Roots hold the plant steady and absorb water and minerals from soil.',
  },
  {
    id: 's_12_2',
    subject: 'Science',
    grade: 'Grades 1-2',
    question: 'Which organ pumps blood around your body?',
    options: ['Brain', 'Lungs', 'Heart', 'Stomach'],
    correctIndex: 2,
    explanation: 'Your heart beats nonstop to move blood everywhere in your body.',
  },
  {
    id: 's_34_1',
    subject: 'Science',
    grade: 'Grades 3-4',
    question: 'What planet is known as the Red Planet?',
    options: ['Venus', 'Jupiter', 'Mars', 'Saturn'],
    correctIndex: 2,
    explanation: 'Iron oxide (rust) dust gives Mars its reddish glow.',
  },
  {
    id: 's_34_2',
    subject: 'Science',
    grade: 'Grades 3-4',
    question: 'What state of matter is ice?',
    options: ['Liquid', 'Gas', 'Solid', 'Plasma'],
    correctIndex: 2,
    explanation: 'Ice is frozen water, which keeps a fixed shape as a solid.',
  },
  {
    id: 's_56_1',
    subject: 'Science',
    grade: 'Grades 5-6',
    question: 'In photosynthesis, plants use sunlight, water, and which gas?',
    options: ['Carbon dioxide', 'Nitrogen', 'Argon', 'Hydrogen'],
    correctIndex: 0,
    explanation: 'Plants convert CO₂ and water into glucose and oxygen using sunlight.',
  },
  {
    id: 's_56_2',
    subject: 'Science',
    grade: 'Grades 5-6',
    question: 'What is the boiling point of pure water at sea level?',
    options: ['50°C', '80°C', '100°C', '120°C'],
    correctIndex: 2,
    explanation: 'At standard atmospheric pressure, pure water boils at 100°C.',
  },
  {
    id: 's_78_1',
    subject: 'Science',
    grade: 'Grades 7-8',
    question: 'Which organelle is known as the powerhouse of the cell?',
    options: ['Nucleus', 'Mitochondria', 'Ribosome', 'Vacuole'],
    correctIndex: 1,
    explanation: 'Mitochondria release usable energy (ATP) through cellular respiration.',
  },
  {
    id: 's_78_2',
    subject: 'Science',
    grade: 'Grades 7-8',
    question: 'Which force pulls objects toward the center of the Earth?',
    options: ['Friction', 'Magnetism', 'Gravity', 'Tension'],
    correctIndex: 2,
    explanation: 'Gravity attracts any object with mass toward Earth’s center.',
  },
  {
    id: 's_910_1',
    subject: 'Science',
    grade: 'Grades 9-10',
    question: 'What molecule carries genetic instructions in living cells?',
    options: ['Glucose', 'DNA', 'Starch', 'Cholesterol'],
    correctIndex: 1,
    explanation: 'DNA stores hereditary information using sequences of four bases.',
  },
  {
    id: 's_1112_1',
    subject: 'Science',
    grade: 'Grades 11-12',
    question: 'Which process creates four genetically distinct haploid gametes?',
    options: ['Mitosis', 'Meiosis', 'Osmosis', 'Diffusion'],
    correctIndex: 1,
    explanation: 'Meiosis divides a diploid cell twice to produce four haploid gametes.',
  },

  // ---------- ENGLISH ----------
  {
    id: 'en_12_1',
    subject: 'English',
    grade: 'Grades 1-2',
    question: 'Which word is a noun (a person, place, or thing)?',
    options: ['Run', 'Happy', 'Book', 'Quickly'],
    correctIndex: 2,
    explanation: '"Book" names a thing, so it is a noun.',
  },
  {
    id: 'en_34_1',
    subject: 'English',
    grade: 'Grades 3-4',
    question: 'Which word is a synonym for "happy"?',
    options: ['Angry', 'Joyful', 'Sleepy', 'Tiny'],
    correctIndex: 1,
    explanation: '"Joyful" has a very similar meaning to "happy".',
  },
  {
    id: 'en_56_1',
    subject: 'English',
    grade: 'Grades 5-6',
    question: 'Choose the correct sentence:',
    options: [
      'She don’t like apples.',
      'She doesn’t like apples.',
      'She doesn’t likes apples.',
      'She no like apples.',
    ],
    correctIndex: 1,
    explanation: 'With "she" (third-person singular), use "doesn’t" + base verb "like".',
  },
  {
    id: 'en_78_1',
    subject: 'English',
    grade: 'Grades 7-8',
    question: '"The classroom was a zoo during recess." This is an example of a:',
    options: ['Simile', 'Metaphor', 'Alliteration', 'Onomatopoeia'],
    correctIndex: 1,
    explanation: 'A metaphor directly compares two things without using "like" or "as".',
  },
  {
    id: 'en_910_1',
    subject: 'English',
    grade: 'Grades 9-10',
    question: 'Who wrote the classic play "Romeo and Juliet"?',
    options: ['Charles Dickens', 'William Shakespeare', 'Jane Austen', 'Mark Twain'],
    correctIndex: 1,
    explanation: 'William Shakespeare wrote Romeo and Juliet in the 1590s.',
  },
  {
    id: 'en_1112_1',
    subject: 'English',
    grade: 'Grades 11-12',
    question: 'What does the word "ubiquitous" mean?',
    options: ['Very rare', 'Found everywhere', 'Easily broken', 'Loud and chaotic'],
    correctIndex: 1,
    explanation: 'Ubiquitous means present, appearing, or found everywhere.',
  },

  // ---------- HISTORY ----------
  {
    id: 'h_12_1',
    subject: 'History',
    grade: 'Grades 1-2',
    question: 'Which ancient people built the Great Pyramids of Giza?',
    options: ['Egyptians', 'Vikings', 'Romans', 'Samurai'],
    correctIndex: 0,
    explanation: 'Ancient Egyptians built the Great Pyramids as tombs for pharaohs.',
  },
  {
    id: 'h_34_1',
    subject: 'History',
    grade: 'Grades 3-4',
    question: 'Which explorer is credited with inventing the telephone in 1876?',
    options: ['Thomas Edison', 'Alexander Graham Bell', 'Wright Brothers', 'Galileo'],
    correctIndex: 1,
    explanation: 'Alexander Graham Bell patented the first practical telephone in 1876.',
  },
  {
    id: 'h_56_1',
    subject: 'History',
    grade: 'Grades 5-6',
    question: 'The Indus Valley Civilization is famous for its well-planned cities like:',
    options: ['Mohenjo-daro', 'Athens', 'Rome', 'Sparta'],
    correctIndex: 0,
    explanation: 'Mohenjo-daro and Harappa had grid streets and advanced drainage systems.',
  },
  {
    id: 'h_78_1',
    subject: 'History',
    grade: 'Grades 7-8',
    question: 'In which year did India gain independence?',
    options: ['1942', '1945', '1947', '1950'],
    correctIndex: 2,
    explanation: 'India became an independent nation on August 15, 1947.',
  },
  {
    id: 'h_910_1',
    subject: 'History',
    grade: 'Grades 9-10',
    question: 'Which event sparked the start of World War I in 1914?',
    options: [
      'The Moon Landing',
      'Assassination of Archduke Franz Ferdinand',
      'Fall of the Berlin Wall',
      'Discovery of America',
    ],
    correctIndex: 1,
    explanation: 'The assassination in Sarajevo triggered alliance treaties across Europe.',
  },
  {
    id: 'h_1112_1',
    subject: 'History',
    grade: 'Grades 11-12',
    question: 'Which empire did the Magna Carta (1215) limit the power of?',
    options: ['The Roman Emperor', 'King John of England', 'Napoleon Bonaparte', 'Julius Caesar'],
    correctIndex: 1,
    explanation: 'The Magna Carta established that King John was subject to the law.',
  },

  // ---------- GEOGRAPHY ----------
  {
    id: 'geo_12_1',
    subject: 'Geography',
    grade: 'Grades 1-2',
    question: 'How many continents are there on Earth?',
    options: ['5', '6', '7', '8'],
    correctIndex: 2,
    explanation: 'Earth has 7 continents: Asia, Africa, North & South America, Antarctica, Europe, and Australia.',
  },
  {
    id: 'geo_34_1',
    subject: 'Geography',
    grade: 'Grades 3-4',
    question: 'Which ocean is the largest in the world?',
    options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'],
    correctIndex: 3,
    explanation: 'The Pacific Ocean covers about one-third of Earth’s surface.',
  },
  {
    id: 'geo_56_1',
    subject: 'Geography',
    grade: 'Grades 5-6',
    question: 'Which is the longest river in the world?',
    options: ['Thames', 'Nile', 'Seine', 'Danube'],
    correctIndex: 1,
    explanation: 'The Nile flows roughly 6,650 km north through northeastern Africa.',
  },
  {
    id: 'geo_78_1',
    subject: 'Geography',
    grade: 'Grades 7-8',
    question: 'What is the capital city of Australia?',
    options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'],
    correctIndex: 2,
    explanation: 'Canberra was purpose-built between Sydney and Melbourne to be the capital.',
  },
  {
    id: 'geo_910_1',
    subject: 'Geography',
    grade: 'Grades 9-10',
    question: 'Which imaginary line divides Earth into Northern and Southern Hemispheres?',
    options: ['Prime Meridian', 'Equator', 'Tropic of Cancer', 'International Date Line'],
    correctIndex: 1,
    explanation: 'The Equator circles Earth at 0° latitude.',
  },
  {
    id: 'geo_1112_1',
    subject: 'Geography',
    grade: 'Grades 11-12',
    question: 'Which desert is the largest hot desert on Earth?',
    options: ['Gobi', 'Kalahari', 'Sahara', 'Thar'],
    correctIndex: 2,
    explanation: 'The Sahara Desert spans about 9.2 million km² across North Africa.',
  },

  // ---------- CODING ----------
  {
    id: 'c_12_1',
    subject: 'Coding',
    grade: 'Grades 1-2',
    question: 'A step-by-step set of instructions for a computer is called an:',
    options: ['Algorithm', 'Animal', 'Apple', 'Antenna'],
    correctIndex: 0,
    explanation: 'An algorithm is a clear ordered list of steps to solve a problem.',
  },
  {
    id: 'c_34_1',
    subject: 'Coding',
    grade: 'Grades 3-4',
    question: 'What do we call a mistake or glitch inside computer code?',
    options: ['A bug', 'A flower', 'A cloud', 'A chair'],
    correctIndex: 0,
    explanation: 'Finding and fixing mistakes in code is called debugging.',
  },
  {
    id: 'c_56_1',
    subject: 'Coding',
    grade: 'Grades 5-6',
    question: 'Which coding structure repeats actions multiple times?',
    options: ['A loop', 'A font', 'A color', 'A border'],
    correctIndex: 0,
    explanation: 'Loops (like "for" and "while") repeat instructions automatically.',
  },
  {
    id: 'c_78_1',
    subject: 'Coding',
    grade: 'Grades 7-8',
    question: 'Which language gives structure and headings to a webpage?',
    options: ['HTML', 'Python', 'SQL', 'Swift'],
    correctIndex: 0,
    explanation: 'HTML (HyperText Markup Language) structures web page content.',
  },
  {
    id: 'c_910_1',
    subject: 'Coding',
    grade: 'Grades 9-10',
    question: 'What does "HTTP" stand for in web addresses?',
    options: [
      'HyperText Transfer Protocol',
      'High Tech Transmission Path',
      'Home Tool Transfer Program',
      'Host Text Tracking Process',
    ],
    correctIndex: 0,
    explanation: 'HTTP stands for HyperText Transfer Protocol.',
  },
  {
    id: 'c_1112_1',
    subject: 'Coding',
    grade: 'Grades 11-12',
    question: 'What is the average time complexity of binary search on a sorted array?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    correctIndex: 1,
    explanation: 'Binary search cuts the remaining search range in half at every step: O(log n).',
  },

  // ---------- GK ----------
  {
    id: 'g_12_1',
    subject: 'GK',
    grade: 'Grades 1-2',
    question: 'What is the national animal of India?',
    options: ['Lion', 'Bengal Tiger', 'Elephant', 'Peacock'],
    correctIndex: 1,
    explanation: 'The Royal Bengal Tiger is India’s national animal.',
  },
  {
    id: 'g_34_1',
    subject: 'GK',
    grade: 'Grades 3-4',
    question: 'How many minutes are there in one hour?',
    options: ['30', '45', '60', '100'],
    correctIndex: 2,
    explanation: 'One full hour equals 60 minutes.',
  },
  {
    id: 'g_56_1',
    subject: 'GK',
    grade: 'Grades 5-6',
    question: 'Which country is known as the Land of the Rising Sun?',
    options: ['China', 'Japan', 'South Korea', 'Thailand'],
    correctIndex: 1,
    explanation: 'Japan lies east of the Asian mainland, where the sun rises earliest.',
  },
  {
    id: 'g_78_1',
    subject: 'GK',
    grade: 'Grades 7-8',
    question: 'Which planet has the most prominent ring system?',
    options: ['Mars', 'Saturn', 'Venus', 'Mercury'],
    correctIndex: 1,
    explanation: 'Saturn’s bright rings are made of billions of ice and rock particles.',
  },
  {
    id: 'g_910_1',
    subject: 'GK',
    grade: 'Grades 9-10',
    question: 'Which gas makes up roughly 78% of Earth’s dry atmosphere?',
    options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Argon'],
    correctIndex: 2,
    explanation: 'Dry air is about 78% nitrogen and 21% oxygen.',
  },
  {
    id: 'g_1112_1',
    subject: 'GK',
    grade: 'Grades 11-12',
    question: 'Which international organization awards the Nobel Prizes in Physics and Chemistry?',
    options: ['United Nations', 'Royal Swedish Academy of Sciences', 'WHO', 'UNESCO'],
    correctIndex: 1,
    explanation: 'The Royal Swedish Academy of Sciences selects the Physics and Chemistry laureates.',
  },

  // ---------- PHYSICS ----------
  {
    id: 'ph_34_1',
    subject: 'Physics',
    grade: 'Grades 3-4',
    question: 'Which type of energy makes a lightbulb glow?',
    options: ['Sound energy', 'Electrical energy', 'Wind energy', 'Spring energy'],
    correctIndex: 1,
    explanation: 'Electric current flows through a bulb and converts into light and heat.',
  },
  {
    id: 'ph_56_1',
    subject: 'Physics',
    grade: 'Grades 5-6',
    question: 'What is the SI unit of force?',
    options: ['Joule', 'Watt', 'Newton', 'Pascal'],
    correctIndex: 2,
    explanation: 'Force is measured in Newtons (N), named after Sir Isaac Newton.',
  },
  {
    id: 'ph_78_1',
    subject: 'Physics',
    grade: 'Grades 7-8',
    question: 'Speed is equal to:',
    options: ['Distance × Time', 'Distance ÷ Time', 'Time ÷ Distance', 'Mass × Gravity'],
    correctIndex: 1,
    explanation: 'Speed measures how much distance is covered per unit of time.',
  },
  {
    id: 'ph_910_1',
    subject: 'Physics',
    grade: 'Grades 9-10',
    question: 'According to Ohm’s Law, Voltage (V) equals:',
    options: ['I / R', 'I × R', 'R / I', 'I² + R'],
    correctIndex: 1,
    explanation: 'Ohm’s Law states V = I × R (Voltage = Current × Resistance).',
  },
  {
    id: 'ph_1112_1',
    subject: 'Physics',
    grade: 'Grades 11-12',
    question: 'What is the kinetic energy of a 2 kg mass moving at 3 m/s?',
    options: ['3 J', '6 J', '9 J', '18 J'],
    correctIndex: 2,
    explanation: 'KE = ½ m v² = ½ × 2 × 3² = 9 Joules.',
  },

  // ---------- CHEMISTRY ----------
  {
    id: 'ch_34_1',
    subject: 'Chemistry',
    grade: 'Grades 3-4',
    question: 'What is the chemical symbol for Water?',
    options: ['CO₂', 'H₂O', 'O₂', 'NaCl'],
    correctIndex: 1,
    explanation: 'Each water molecule contains 2 hydrogen atoms and 1 oxygen atom.',
  },
  {
    id: 'ch_56_1',
    subject: 'Chemistry',
    grade: 'Grades 5-6',
    question: 'Which chemical symbol represents Gold?',
    options: ['Go', 'Gd', 'Au', 'Ag'],
    correctIndex: 2,
    explanation: 'Au comes from "aurum", the Latin word for gold.',
  },
  {
    id: 'ch_78_1',
    subject: 'Chemistry',
    grade: 'Grades 7-8',
    question: 'Which subatomic particle carries a negative electric charge?',
    options: ['Proton', 'Neutron', 'Electron', 'Positron'],
    correctIndex: 2,
    explanation: 'Electrons carry a −1 charge and orbit around the atomic nucleus.',
  },
  {
    id: 'ch_910_1',
    subject: 'Chemistry',
    grade: 'Grades 9-10',
    question: 'What is the pH of a neutral solution at 25°C?',
    options: ['0', '5', '7', '14'],
    correctIndex: 2,
    explanation: 'pH 7 is neutral; below 7 is acidic and above 7 is basic.',
  },
  {
    id: 'ch_1112_1',
    subject: 'Chemistry',
    grade: 'Grades 11-12',
    question: 'How many particles are in 1 mole (Avogadro’s number, approx.)?',
    options: ['6.02 × 10²³', '3.14 × 10⁸', '9.81 × 10²', '1.60 × 10⁻¹⁹'],
    correctIndex: 0,
    explanation: 'One mole contains approximately 6.022 × 10²³ atoms or molecules.',
  },

  // ---------- TRUE/FALSE ----------
  {
    id: 'tf_1',
    subject: 'True/False',
    grade: 'Grades 1-2',
    question: 'The Sun is a star.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'Yes! The Sun is the closest star to Earth.',
  },
  {
    id: 'tf_2',
    subject: 'True/False',
    grade: 'Grades 3-4',
    question: 'Bats are birds.',
    options: ['True', 'False'],
    correctIndex: 1,
    explanation: 'False — bats are the only mammals capable of sustained flight.',
  },
  {
    id: 'tf_3',
    subject: 'True/False',
    grade: 'Grades 5-6',
    question: 'Zero is an even number.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True — 0 is divisible by 2 with no remainder.',
  },
  {
    id: 'tf_4',
    subject: 'True/False',
    grade: 'Grades 7-8',
    question: 'Sound travels faster in water than in air.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True! Molecules are closer in water, letting sound waves move faster.',
  },
  {
    id: 'tf_5',
    subject: 'True/False',
    grade: 'Grades 9-10',
    question: 'Diamond and graphite are both made of pure carbon.',
    options: ['True', 'False'],
    correctIndex: 0,
    explanation: 'True! They are allotropes of carbon with different crystal structures.',
  },
  {
    id: 'tf_6',
    subject: 'True/False',
    grade: 'Grades 11-12',
    question: 'Light travels slower in a vacuum than in glass.',
    options: ['True', 'False'],
    correctIndex: 1,
    explanation: 'False — light moves fastest in a vacuum and slows down in glass.',
  },
];

const SEEN_QUIZ_KEY = 'madss_seen_quiz_questions';
const MAX_SEEN_STEMS = 300;

export function normalizeQuizStem(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function loadSeenQuizStems(): string[] {
  try {
    const raw = window.localStorage.getItem(SEEN_QUIZ_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function recordSeenQuizStems(questions: Array<{ question: string }>): void {
  try {
    const existing = loadSeenQuizStems();
    const set = new Set(existing);
    for (const q of questions) {
      const stem = normalizeQuizStem(q.question);
      if (stem) set.add(stem);
    }
    const merged = Array.from(set).slice(-MAX_SEEN_STEMS);
    window.localStorage.setItem(SEEN_QUIZ_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota errors
  }
}

export function clearSeenQuizStems(): void {
  try {
    window.localStorage.removeItem(SEEN_QUIZ_KEY);
  } catch {
    // ignore
  }
}

function makeShuffled(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = [correct];
  for (const d of distractors) {
    if (unique.length >= 4) break;
    if (d && !unique.includes(d)) unique.push(d);
  }
  while (unique.length < 4) unique.push(`${correct} (${unique.length})`);
  const shuffled = [...unique].sort(() => Math.random() - 0.5);
  return { options: shuffled, correctIndex: shuffled.indexOf(correct) };
}

function buildDynamicMathQuestions(grade: string, count: number): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  const isEarly = /1-2|3-4/.test(grade);
  const isMid = /5-6|7-8/.test(grade);
  for (let i = 0; i < count; i++) {
    const id = `dm_${Date.now()}_${i}_${Math.floor(Math.random() * 9999)}`;
    if (isEarly) {
      const a = 3 + Math.floor(Math.random() * 19);
      const b = 2 + Math.floor(Math.random() * 12);
      const isAdd = /1-2/.test(grade);
      const ans = isAdd ? a + b : a * b;
      const { options, correctIndex } = makeShuffled(String(ans), [String(ans + 2), String(Math.max(1, ans - 2)), String(ans + (isAdd ? 4 : b))]);
      out.push({
        id,
        subject: 'Math',
        grade,
        question: isAdd ? `What is ${a} + ${b}?` : `What is ${a} × ${b}?`,
        options,
        correctIndex,
        explanation: isAdd ? `${a} plus ${b} equals ${ans}.` : `${a} groups of ${b} equals ${ans}.`,
      });
    } else if (isMid) {
      if (i % 2 === 0) {
        const x = 2 + Math.floor(Math.random() * 14);
        const m = 2 + Math.floor(Math.random() * 6);
        const b = 1 + Math.floor(Math.random() * 15);
        const rhs = m * x + b;
        const { options, correctIndex } = makeShuffled(`x = ${x}`, [`x = ${x + 1}`, `x = ${Math.max(0, x - 1)}`, `x = ${x + 2}`]);
        out.push({
          id,
          subject: 'Math',
          grade,
          question: `Solve for x: ${m}x + ${b} = ${rhs}`,
          options,
          correctIndex,
          explanation: `Subtract ${b} (${m}x = ${rhs - b}), then divide by ${m} to get x = ${x}.`,
        });
      } else {
        const pct = [10, 20, 25, 40, 50, 75][Math.floor(Math.random() * 6)];
        const whole = (2 + Math.floor(Math.random() * 12)) * 20;
        const ans = (pct / 100) * whole;
        const { options, correctIndex } = makeShuffled(String(ans), [String(ans + 10), String(Math.max(1, ans - 10)), String(ans + 15)]);
        out.push({
          id,
          subject: 'Math',
          grade,
          question: `What is ${pct}% of ${whole}?`,
          options,
          correctIndex,
          explanation: `${pct}/100 × ${whole} = ${ans}.`,
        });
      }
    } else {
      const base = 2 + Math.floor(Math.random() * 7);
      const exp = 2 + (i % 2);
      const extra = 1 + Math.floor(Math.random() * 9);
      const ans = Math.pow(base, exp) + extra;
      const { options, correctIndex } = makeShuffled(String(ans), [String(ans + base), String(Math.max(2, ans - base)), String(base * exp + extra)]);
      out.push({
        id,
        subject: 'Math',
        grade,
        question: `What is ${base}^${exp} + ${extra}?`,
        options,
        correctIndex,
        explanation: `${base}^${exp} = ${Math.pow(base, exp)}, and ${Math.pow(base, exp)} + ${extra} = ${ans}.`,
      });
    }
  }
  return out;
}

function shuffleOptionsForQuestion(q: QuizQuestion): QuizQuestion {
  if (q.subject === 'True/False' || q.options.length <= 2) return q;
  const correct = q.options[q.correctIndex];
  const shuffled = [...q.options].sort(() => Math.random() - 0.5);
  return {
    ...q,
    options: shuffled,
    correctIndex: Math.max(0, shuffled.indexOf(correct)),
  };
}

function buildDynamicStemQuestions(subject: string, grade: string, count: number): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  const elements: Array<[string, string, number]> = [
    ['H', 'Hydrogen', 1], ['He', 'Helium', 2], ['Li', 'Lithium', 3], ['Be', 'Beryllium', 4],
    ['B', 'Boron', 5], ['C', 'Carbon', 6], ['N', 'Nitrogen', 7], ['O', 'Oxygen', 8],
    ['F', 'Fluorine', 9], ['Ne', 'Neon', 10], ['Na', 'Sodium', 11], ['Mg', 'Magnesium', 12],
    ['Al', 'Aluminum', 13], ['Si', 'Silicon', 14], ['P', 'Phosphorus', 15], ['S', 'Sulfur', 16],
    ['Cl', 'Chlorine', 17], ['Ar', 'Argon', 18], ['K', 'Potassium', 19], ['Ca', 'Calcium', 20],
    ['Fe', 'Iron', 26], ['Cu', 'Copper', 29], ['Zn', 'Zinc', 30], ['Ag', 'Silver', 47],
    ['Sn', 'Tin', 50], ['Au', 'Gold', 79], ['Hg', 'Mercury', 80], ['Pb', 'Lead', 82],
  ];

  const capitals: Array<[string, string, string]> = [
    ['India', 'New Delhi', 'Asia'], ['Japan', 'Tokyo', 'Asia'], ['France', 'Paris', 'Europe'],
    ['Germany', 'Berlin', 'Europe'], ['Italy', 'Rome', 'Europe'], ['Spain', 'Madrid', 'Europe'],
    ['Australia', 'Canberra', 'Oceania'], ['Canada', 'Ottawa', 'North America'],
    ['Brazil', 'Brasilia', 'South America'], ['Egypt', 'Cairo', 'Africa'],
    ['Kenya', 'Nairobi', 'Africa'], ['South Korea', 'Seoul', 'Asia'],
    ['Thailand', 'Bangkok', 'Asia'], ['Nepal', 'Kathmandu', 'Asia'],
    ['Sri Lanka', 'Sri Jayawardenepura Kotte', 'Asia'], ['United Kingdom', 'London', 'Europe'],
    ['Argentina', 'Buenos Aires', 'South America'], ['Mexico', 'Mexico City', 'North America'],
    ['Sweden', 'Stockholm', 'Europe'], ['Norway', 'Oslo', 'Europe'],
  ];

  const synonyms: Array<[string, string, string[]]> = [
    ['brave', 'courageous', ['timid', 'sleepy', 'tiny']],
    ['ancient', 'very old', ['brand new', 'modern', 'quick']],
    ['rapid', 'fast', ['slow', 'gentle', 'quiet']],
    ['generous', 'giving', ['selfish', 'angry', 'lazy']],
    ['gigantic', 'enormous', ['miniature', 'narrow', 'weak']],
    ['silent', 'quiet', ['noisy', 'bright', 'rough']],
    ['fragile', 'delicate', ['sturdy', 'heavy', 'solid']],
    ['clever', 'smart', ['clumsy', 'bored', 'lost']],
    ['vivid', 'bright', ['faded', 'blurry', 'dull']],
    ['peculiar', 'unusual', ['ordinary', 'boring', 'plain']],
    ['expand', 'grow larger', ['shrink', 'freeze', 'split']],
    ['observe', 'watch carefully', ['ignore', 'sleep', 'forget']],
  ];

  const antonyms: Array<[string, string, string[]]> = [
    ['expand', 'contract', ['stretch', 'grow', 'swell']],
    ['victory', 'defeat', ['triumph', 'win', 'medal']],
    ['create', 'destroy', ['build', 'invent', 'paint']],
    ['scarce', 'abundant', ['rare', 'few', 'empty']],
    ['permanent', 'temporary', ['forever', 'lasting', 'solid']],
    ['ascend', 'descend', ['climb', 'rise', 'soar']],
    ['include', 'exclude', ['join', 'add', 'welcome']],
    ['optimistic', 'pessimistic', ['hopeful', 'cheerful', 'bright']],
  ];

  const historyEvents: Array<[string, string, string]> = [
    ['India gained independence', '1947', 'August 15, 1947 marked India’s independence.'],
    ['India became a Republic', '1950', 'India’s Constitution took effect on January 26, 1950.'],
    ['First Moon landing (Apollo 11)', '1969', 'Neil Armstrong walked on the Moon in July 1969.'],
    ['World Wide Web became publicly available', '1991', 'Tim Berners-Lee opened the Web to the public in 1991.'],
    ['The Wright brothers flew the first airplane', '1903', 'Their historic powered flight took place at Kitty Hawk in 1903.'],
    ['World War II ended', '1945', 'World War II concluded in 1945.'],
    ['The printing press was invented by Gutenberg', '1440', 'Johannes Gutenberg introduced movable type around 1440.'],
    ['The Magna Carta was signed in England', '1215', 'King John sealed the Magna Carta in 1215.'],
    ['The French Revolution began', '1789', 'The storming of the Bastille happened in 1789.'],
    ['The Berlin Wall fell', '1989', 'The Berlin Wall opened on November 9, 1989.'],
  ];

  const sciencePairs: Array<[string, string, string]> = [
    ['Mitochondria', 'Produces energy (ATP) for the cell', 'Biology'],
    ['Chloroplast', 'Runs photosynthesis in plant cells', 'Biology'],
    ['Nucleus', 'Stores DNA and directs cell activities', 'Biology'],
    ['Ribosome', 'Builds proteins from amino acids', 'Biology'],
    ['Vacuole', 'Stores water and nutrients inside cells', 'Biology'],
    ['Evaporation', 'Turns liquid water into water vapor', 'Earth Science'],
    ['Condensation', 'Cools vapor into liquid cloud droplets', 'Earth Science'],
    ['Precipitation', 'Rain, snow, or hail falling from clouds', 'Earth Science'],
    ['Osmosis', 'Water moving across a semi-permeable membrane', 'Biology'],
    ['Refraction', 'Bending of light when entering a new medium', 'Physics'],
    ['Photosynthesis', 'Plants turning sunlight, water & CO₂ into food', 'Biology'],
    ['Hibernation', 'Deep winter sleep that saves animal energy', 'Biology'],
  ];

  const gkFacts: Array<[string, string, string[], string]> = [
    ['Which planet has the most prominent rings?', 'Saturn', ['Mars', 'Mercury', 'Venus'], 'Saturn’s rings are made of ice and rock particles.'],
    ['What is the largest mammal on Earth?', 'Blue Whale', ['Elephant', 'Giraffe', 'Orca'], 'Blue whales can grow longer than 25 meters.'],
    ['How many players are on a standard soccer/football team on the field?', '11', ['9', '10', '12'], 'Each side fields 11 players including the goalkeeper.'],
    ['Which instrument measures atmospheric pressure?', 'Barometer', ['Thermometer', 'Compass', 'Ruler'], 'Barometers track air pressure to predict weather changes.'],
    ['What gas do humans mainly exhale?', 'Carbon dioxide', ['Helium', 'Argon', 'Neon'], 'Our cells release CO₂ as a waste product of respiration.'],
    ['Which bird is known for flying backward?', 'Hummingbird', ['Eagle', 'Penguin', 'Ostrich'], 'Hummingbirds rotate their wings in a figure-eight pattern.'],
    ['What is the hardest naturally occurring mineral?', 'Diamond', ['Quartz', 'Granite', 'Iron'], 'Diamond ranks 10 on the Mohs hardness scale.'],
    ['Which ocean lies between Africa and Australia?', 'Indian Ocean', ['Arctic Ocean', 'Atlantic Ocean', 'Southern Ocean'], 'The Indian Ocean is the world’s third-largest ocean.'],
    ['How many teeth does a typical adult human have?', '32', ['24', '28', '36'], 'Including 4 wisdom teeth, adults have 32 teeth.'],
    ['Which scientist formulated the three laws of motion?', 'Isaac Newton', ['Marie Curie', 'Charles Darwin', 'Louis Pasteur'], 'Newton published the laws of motion in 1687.'],
  ];

  const tfBank: Array<[string, boolean, string]> = [
    ['Lightning is hotter than the surface of the Sun.', true, 'A lightning bolt can reach ~30,000°C, about 5× hotter than the Sun’s surface.'],
    ['Honey never spoils when sealed properly.', true, 'Its low moisture and acidity prevent bacterial growth for millennia.'],
    ['Venus rotates in the opposite direction to most planets.', true, 'Venus spins retrograde, so the Sun rises in the west there.'],
    ['All deserts on Earth are hot.', false, 'Antarctica is the largest desert on Earth — and it is freezing cold!'],
    ['Sharks have bones made of steel-like calcium.', false, 'Shark skeletons are made entirely of light, flexible cartilage.'],
    ['Bananas are botanically classified as berries.', true, 'By botanical definition, bananas are berries while strawberries are not.'],
    ['Water boils at a lower temperature on high mountains.', true, 'Lower air pressure at high altitudes lets water boil below 100°C.'],
    ['Octopuses have blue blood.', true, 'Their blood uses copper-rich hemocyanin, which turns blue with oxygen.'],
    ['The Great Wall of China is visible from Mars with the naked eye.', false, 'It is barely visible even from low Earth orbit.'],
    ['A group of flamingos is called a flamboyance.', true, 'Yes — flamboyance is the fun collective noun for flamingos!'],
    ['Sound can travel through the vacuum of outer space.', false, 'Sound needs a medium like air, water, or rock to travel.'],
    ['Plants release carbon dioxide during photosynthesis.', false, 'They take in CO₂ and release fresh oxygen during photosynthesis.'],
    ['Jupiter is the largest planet in our solar system.', true, 'Over 1,300 Earths could fit inside Jupiter.'],
    ['The human brain keeps forming new neural connections as you learn.', true, 'This ability is called neuroplasticity!'],
    ['Mercury is the hottest planet in the Solar System.', false, 'Venus is hotter due to its thick greenhouse atmosphere.'],
    ['Triangles with all three sides equal are called equilateral.', true, 'All three angles in an equilateral triangle are 60°.'],
  ];

  const codingConcepts: Array<[string, string, string]> = [
    ['Array', 'Stores an ordered list of items by index', 'Data Structures'],
    ['Stack', 'Last-In, First-Out (LIFO) collection', 'Data Structures'],
    ['Queue', 'First-In, First-Out (FIFO) collection', 'Data Structures'],
    ['Function', 'Reusable block of code that performs a task', 'Core Coding'],
    ['Boolean', 'Data type with only true or false values', 'Data Structures'],
    ['Loop', 'Repeats a block of instructions automatically', 'Core Coding'],
    ['Variable', 'Named container that holds changing data', 'Core Coding'],
    ['API', 'Interface that lets two software apps talk', 'Web'],
    ['Encryption', 'Scrambles readable data into secret ciphertext', 'Security'],
    ['Debugging', 'Finding and fixing errors inside a program', 'Core Coding'],
  ];

  const rand = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

  for (let i = 0; i < count; i++) {
    const id = `ds_${subject}_${Date.now()}_${i}_${Math.floor(Math.random() * 99999)}`;

    if (subject === 'Physics') {
      const pick = i % 3;
      if (pick === 0) {
        const current = 2 + Math.floor(Math.random() * 9);
        const res = 2 + Math.floor(Math.random() * 10);
        const v = current * res;
        const { options, correctIndex } = makeShuffled(`${v} V`, [`${v + res} V`, `${current + res} V`, `${Math.max(1, v - current)} V`]);
        out.push({
          id,
          subject: 'Physics',
          grade,
          question: `What voltage drives ${current} A through a ${res} Ω resistor?`,
          options,
          correctIndex,
          explanation: `Ohm’s Law: V = I × R = ${current} × ${res} = ${v} V.`,
        });
      } else if (pick === 1) {
        const speed = 15 + Math.floor(Math.random() * 10) * 5;
        const time = 2 + Math.floor(Math.random() * 6);
        const dist = speed * time;
        const { options, correctIndex } = makeShuffled(`${dist} km`, [`${dist + speed} km`, `${speed + time} km`, `${Math.max(10, dist - 20)} km`]);
        out.push({
          id,
          subject: 'Physics',
          grade,
          question: `Traveling at ${speed} km/h for ${time} hours covers what distance?`,
          options,
          correctIndex,
          explanation: `Distance = Speed × Time = ${speed} × ${time} = ${dist} km.`,
        });
      } else {
        const mass = 2 + Math.floor(Math.random() * 8);
        const acc = 2 + Math.floor(Math.random() * 6);
        const force = mass * acc;
        const { options, correctIndex } = makeShuffled(`${force} N`, [`${force + mass} N`, `${mass + acc} N`, `${Math.max(1, force - acc)} N`]);
        out.push({
          id,
          subject: 'Physics',
          grade,
          question: `What net force accelerates a ${mass} kg object at ${acc} m/s²?`,
          options,
          correctIndex,
          explanation: `Newton’s Second Law: F = m × a = ${mass} × ${acc} = ${force} N.`,
        });
      }
    } else if (subject === 'Chemistry') {
      const el = rand(elements);
      const askSymbol = i % 2 === 0;
      const others = elements
        .filter((e) => e[0] !== el[0])
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      if (askSymbol) {
        const { options, correctIndex } = makeShuffled(el[1], others.map((e) => e[1]));
        out.push({
          id,
          subject: 'Chemistry',
          grade,
          question: `Which element matches the chemical symbol "${el[0]}"?`,
          options,
          correctIndex,
          explanation: `${el[0]} is the symbol for ${el[1]} (atomic number ${el[2]}).`,
        });
      } else {
        const { options, correctIndex } = makeShuffled(el[0], others.map((e) => e[0]));
        out.push({
          id,
          subject: 'Chemistry',
          grade,
          question: `What is the chemical symbol for ${el[1]}?`,
          options,
          correctIndex,
          explanation: `${el[1]} has symbol ${el[0]} and atomic number ${el[2]}.`,
        });
      }
    } else if (subject === 'Coding') {
      if (i % 2 === 0) {
        const n = 5 + Math.floor(Math.random() * 50);
        const bin = n.toString(2);
        const { options, correctIndex } = makeShuffled(String(n), [String(n + 1), String(n + 2), String(Math.max(1, n - 1))]);
        out.push({
          id,
          subject: 'Coding',
          grade,
          question: `Convert binary ${bin} to decimal:`,
          options,
          correctIndex,
          explanation: `Binary ${bin} equals ${n} in base-10 decimal.`,
        });
      } else {
        const item = rand(codingConcepts);
        const others = codingConcepts.filter((c) => c[0] !== item[0]).sort(() => Math.random() - 0.5).slice(0, 3).map((c) => c[0]);
        const { options, correctIndex } = makeShuffled(item[0], others);
        out.push({
          id,
          subject: 'Coding',
          grade,
          question: `Which coding concept is described by: "${item[1]}"?`,
          options,
          correctIndex,
          explanation: `${item[0]} (${item[2]}): ${item[1]}.`,
        });
      }
    } else if (subject === 'Science') {
      const item = rand(sciencePairs);
      const others = sciencePairs.filter((s) => s[0] !== item[0]).sort(() => Math.random() - 0.5).slice(0, 3).map((s) => s[0]);
      const { options, correctIndex } = makeShuffled(item[0], others);
      out.push({
        id,
        subject: 'Science',
        grade,
        question: `In ${item[2]}, what matches: "${item[1]}"?`,
        options,
        correctIndex,
        explanation: `${item[0]} — ${item[1]}.`,
      });
    } else if (subject === 'Geography') {
      const item = rand(capitals);
      const askCapital = i % 2 === 0;
      const others = capitals.filter((c) => c[0] !== item[0]).sort(() => Math.random() - 0.5).slice(0, 3);
      if (askCapital) {
        const { options, correctIndex } = makeShuffled(item[1], others.map((c) => c[1]));
        out.push({
          id,
          subject: 'Geography',
          grade,
          question: `What is the capital city of ${item[0]}?`,
          options,
          correctIndex,
          explanation: `${item[1]} is the capital of ${item[0]} (${item[2]}).`,
        });
      } else {
        const { options, correctIndex } = makeShuffled(item[0], others.map((c) => c[0]));
        out.push({
          id,
          subject: 'Geography',
          grade,
          question: `${item[1]} is the capital city of which country?`,
          options,
          correctIndex,
          explanation: `${item[1]} is in ${item[0]} (${item[2]}).`,
        });
      }
    } else if (subject === 'English') {
      if (i % 2 === 0) {
        const item = rand(synonyms);
        const { options, correctIndex } = makeShuffled(item[1], item[2]);
        out.push({
          id,
          subject: 'English',
          grade,
          question: `Choose the closest synonym for "${item[0]}":`,
          options,
          correctIndex,
          explanation: `"${item[1]}" means nearly the same as "${item[0]}".`,
        });
      } else {
        const item = rand(antonyms);
        const { options, correctIndex } = makeShuffled(item[1], item[2]);
        out.push({
          id,
          subject: 'English',
          grade,
          question: `Which word is the opposite (antonym) of "${item[0]}"?`,
          options,
          correctIndex,
          explanation: `"${item[1]}" is the opposite of "${item[0]}".`,
        });
      }
    } else if (subject === 'History') {
      const item = rand(historyEvents);
      const yr = Number(item[1]);
      const distractors = [String(yr - 10), String(yr + 8), String(yr - 25)];
      const { options, correctIndex } = makeShuffled(item[1], distractors);
      out.push({
        id,
        subject: 'History',
        grade,
        question: `In which year did this happen: ${item[0]}?`,
        options,
        correctIndex,
        explanation: item[2],
      });
    } else if (subject === 'GK') {
      const item = rand(gkFacts);
      const { options, correctIndex } = makeShuffled(item[1], item[2]);
      out.push({
        id,
        subject: 'GK',
        grade,
        question: item[0],
        options,
        correctIndex,
        explanation: item[3],
      });
    } else if (subject === 'True/False') {
      const item = rand(tfBank);
      out.push({
        id,
        subject: 'True/False',
        grade,
        question: item[0],
        options: ['True', 'False'],
        correctIndex: item[1] ? 0 : 1,
        explanation: item[2],
      });
    } else if (subject === 'Biology') {
      const bioFacts: Array<[string, string, string[], string]> = [
        ['Which organ filters waste from the blood to produce urine?', 'Kidney', ['Liver', 'Lung', 'Pancreas'], 'Each kidney contains about a million tiny nephrons that filter blood.'],
        ['What is the green pigment inside plant chloroplasts?', 'Chlorophyll', ['Hemoglobin', 'Melanin', 'Insulin'], 'Chlorophyll absorbs red and blue sunlight for photosynthesis.'],
        ['Which blood cells carry oxygen using hemoglobin?', 'Red blood cells', ['White blood cells', 'Platelets', 'Neurons'], 'Red blood cells are packed with iron-rich hemoglobin.'],
        ['What type of macromolecule are enzymes?', 'Proteins', ['Lipids', 'Sugars', 'Minerals'], 'Enzymes are specialized proteins that speed up biological reactions.'],
        ['Which part of the brain coordinates balance and posture?', 'Cerebellum', ['Medulla', 'Hippocampus', 'Cornea'], 'The cerebellum sits at the back of the brain and fine-tunes movement.'],
        ['What is the normal human body temperature in Celsius?', '37°C', ['32°C', '40°C', '42°C'], 'Healthy human body temperature averages about 37°C (98.6°F).'],
        ['Which system protects the body against germs and disease?', 'Immune system', ['Digestive system', 'Skeletal system', 'Respiratory system'], 'White blood cells and antibodies power the immune system.'],
        ['Where does most nutrient absorption occur during digestion?', 'Small intestine', ['Esophagus', 'Trachea', 'Gallbladder'], 'Tiny villi in the small intestine absorb nutrients into the bloodstream.'],
        ['What carries water upward from plant roots to leaves?', 'Xylem', ['Phloem', 'Stomata', 'Pollen'], 'Xylem vessels transport water and minerals upward; phloem carries food.'],
        ['How many pairs of chromosomes do typical human body cells have?', '23', ['12', '32', '46'], '23 pairs equal 46 individual chromosomes per somatic cell.'],
      ];
      const item = rand(bioFacts);
      const { options, correctIndex } = makeShuffled(item[1], item[2]);
      out.push({ id, subject, grade, question: item[0], options, correctIndex, explanation: item[3] });
    } else if (subject === 'Computer Science') {
      const csFacts: Array<[string, string, string[], string]> = [
        ['What does CPU stand for?', 'Central Processing Unit', ['Computer Power Unit', 'Core Packet Utility', 'Cache Processing User'], 'The CPU is the brain that executes program instructions.'],
        ['Which memory is volatile and clears when power turns off?', 'RAM', ['SSD', 'ROM', 'Hard Drive'], 'RAM holds active apps temporarily while the computer is on.'],
        ['How many bits are in 1 byte?', '8', ['4', '16', '32'], 'One byte groups 8 binary bits (0s and 1s).'],
        ['Which protocol encrypts web traffic for safe browsing?', 'HTTPS', ['HTTP', 'FTP', 'Telnet'], 'HTTPS wraps HTTP inside TLS encryption to protect privacy.'],
        ['What data structure follows First-In, First-Out (FIFO)?', 'Queue', ['Stack', 'Tree', 'Graph'], 'Just like a line at a store, queues process the earliest item first.'],
        ['Which logic gate outputs 1 only when BOTH inputs are 1?', 'AND', ['OR', 'XOR', 'NOT'], 'AND requires every input to be true (1).'],
        ['What is the base of the hexadecimal number system?', '16', ['2', '8', '10'], 'Hexadecimal uses digits 0-9 and letters A-F (16 symbols).'],
        ['What does DNS translate domain names into?', 'IP addresses', ['Wi-Fi passwords', 'Image pixels', 'Email drafts'], 'DNS works like the phonebook of the internet.'],
      ];
      const item = rand(csFacts);
      const { options, correctIndex } = makeShuffled(item[1], item[2]);
      out.push({ id, subject, grade, question: item[0], options, correctIndex, explanation: item[3] });
    } else if (subject === 'Astronomy') {
      const astroFacts: Array<[string, string, string[], string]> = [
        ['Which galaxy contains our Solar System?', 'Milky Way', ['Andromeda', 'Whirlpool', 'Sombrero'], 'The Milky Way is a barred spiral galaxy holding 100+ billion stars.'],
        ['What is a light-year a measure of?', 'Distance', ['Time', 'Brightness', 'Mass'], 'A light-year is the distance light travels in one Earth year (~9.46 trillion km).'],
        ['Which planet has the Great Red Spot giant storm?', 'Jupiter', ['Saturn', 'Neptune', 'Mars'], 'The Great Red Spot on Jupiter has raged for centuries.'],
        ['What is the boundary around a black hole beyond which light cannot escape?', 'Event horizon', ['Ozone layer', 'Asteroid belt', 'Photosphere'], 'At the event horizon, escape velocity exceeds the speed of light.'],
        ['Which star is closest to Earth after the Sun?', 'Proxima Centauri', ['Sirius', 'Polaris', 'Betelgeuse'], 'Proxima Centauri lies about 4.24 light-years away.'],
        ['What causes ocean tides on Earth?', 'Gravity of Moon & Sun', ['Earthquakes only', 'Ocean fish', 'Solar wind'], 'The Moon’s gravitational pull creates tidal bulges across Earth’s oceans.'],
        ['Which rocky belt lies mainly between Mars and Jupiter?', 'Asteroid Belt', ['Kuiper Belt', 'Oort Cloud', 'Saturn Rings'], 'Millions of rocky asteroids orbit between Mars and Jupiter.'],
      ];
      const item = rand(astroFacts);
      const { options, correctIndex } = makeShuffled(item[1], item[2]);
      out.push({ id, subject, grade, question: item[0], options, correctIndex, explanation: item[3] });
    } else if (subject === 'Economics') {
      const econFacts: Array<[string, string, string[], string]> = [
        ['When demand rises and supply stays constant, prices usually:', 'Increase', ['Drop to zero', 'Stay banned', 'Reverse'], 'Higher demand chasing limited supply pushes prices upward.'],
        ['What is the value of the next best alternative you give up?', 'Opportunity cost', ['Sales tax', 'Dividend', 'Budget'], 'Choosing one option always has an opportunity cost of the runner-up choice.'],
        ['A general rise in prices across an economy over time is called:', 'Inflation', ['Deflation', 'Barter', 'Export'], 'Inflation lowers how much one unit of currency can buy.'],
        ['What does GDP stand for?', 'Gross Domestic Product', ['Global Dollar Price', 'General Debt Plan', 'Gold Deposit Pool'], 'GDP measures the total value of goods and services produced in a country.'],
        ['Trading goods directly without using money is called:', 'Barter system', ['Banking', 'Taxation', 'Investing'], 'Before currency, people traded items directly through bartering.'],
        ['Interest earned on both principal and past interest is:', 'Compound interest', ['Simple interest', 'Flat fee', 'Tariff'], 'Compound interest helps savings grow faster over time.'],
      ];
      const item = rand(econFacts);
      const { options, correctIndex } = makeShuffled(item[1], item[2]);
      out.push({ id, subject, grade, question: item[0], options, correctIndex, explanation: item[3] });
    } else if (subject === 'Civics') {
      const civicsFacts: Array<[string, string, string[], string]> = [
        ['In a democracy, who holds the ultimate source of power?', 'The citizens', ['Only merchants', 'A single monarch', 'Foreign banks'], 'Democratic governments derive their authority from voters.'],
        ['Which branch of government makes and passes laws?', 'Legislative branch', ['Judicial branch', 'Executive branch', 'Postal service'], 'Parliaments and congresses debate and enact laws.'],
        ['Which branch interprets laws and ensures justice?', 'Judicial branch', ['Military', 'Press', 'Treasury'], 'Courts form the judicial branch to settle disputes fairly.'],
        ['What is the supreme written law of a republic called?', 'Constitution', ['Brochure', 'Diary', 'Almanac'], 'A constitution sets citizen rights and limits government power.'],
        ['What global organization promotes peace and cooperation among nations?', 'United Nations', ['FIFA', 'Red Sea Club', 'NASA'], 'Founded in 1945, the UN connects 193 member countries.'],
      ];
      const item = rand(civicsFacts);
      const { options, correctIndex } = makeShuffled(item[1], item[2]);
      out.push({ id, subject, grade, question: item[0], options, correctIndex, explanation: item[3] });
    } else if (subject === 'Art & Music') {
      const artFacts: Array<[string, string, string[], string]> = [
        ['Which three are the traditional primary paint colors?', 'Red, Yellow, Blue', ['Pink, Brown, Gray', 'Green, Orange, Violet', 'Black, White, Gold'], 'Mixing primary colors produces secondary hues like green and orange.'],
        ['Who painted the world-famous "Mona Lisa"?', 'Leonardo da Vinci', ['Pablo Picasso', 'Vincent van Gogh', 'Claude Monet'], 'Da Vinci painted the Mona Lisa in Italy during the Renaissance.'],
        ['How many musical lines are on a standard music staff?', '5', ['3', '7', '10'], 'Standard musical notation uses 5 horizontal lines and 4 spaces.'],
        ['In music, what does "forte" (f) tell you to play?', 'Loudly', ['Very softly', 'Super fast', 'Silently'], 'Forte means loud, while piano (p) means soft.'],
        ['Which famous painting shows swirling night skies by Van Gogh?', 'The Starry Night', ['Sunflowers', 'The Scream', 'Water Lilies'], 'Vincent van Gogh painted The Starry Night in 1889.'],
        ['Which family of instruments includes violin, cello, and guitar?', 'Strings', ['Brass', 'Percussion', 'Woodwind'], 'String instruments vibrate stretched strings to produce notes.'],
      ];
      const item = rand(artFacts);
      const { options, correctIndex } = makeShuffled(item[1], item[2]);
      out.push({ id, subject, grade, question: item[0], options, correctIndex, explanation: item[3] });
    } else if (subject === 'Logic & Puzzles') {
      const pick = i % 3;
      if (pick === 0) {
        const start = 2 + Math.floor(Math.random() * 8);
        const step = 3 + Math.floor(Math.random() * 6);
        const seq = [start, start + step, start + step * 2, start + step * 3];
        const ans = start + step * 4;
        const { options, correctIndex } = makeShuffled(String(ans), [String(ans + step), String(ans + 1), String(Math.max(1, ans - 2))]);
        out.push({ id, subject, grade, question: `What comes next in the pattern: ${seq.join(', ')}, ?`, options, correctIndex, explanation: `Each number increases by +${step}, so ${seq[3]} + ${step} = ${ans}.` });
      } else if (pick === 1) {
        const start = 2 + Math.floor(Math.random() * 4);
        const seq = [start, start * 2, start * 4, start * 8];
        const ans = start * 16;
        const { options, correctIndex } = makeShuffled(String(ans), [String(start * 10), String(ans + start), String(start * 12)]);
        out.push({ id, subject, grade, question: `Spot the doubling rule: ${seq.join(', ')}, ?`, options, correctIndex, explanation: `Each term multiplies by 2, so ${seq[3]} × 2 = ${ans}.` });
      } else {
        const riddles: Array<[string, string, string[], string]> = [
          ['What has keys that open no locks?', 'A piano', ['A backpack', 'A river', 'A clock'], 'A piano (or keyboard) has musical keys instead of metal ones!'],
          ['What has hands, a face, yet cannot hold anything?', 'A clock', ['A tree', 'A cloud', 'A bridge'], 'Clocks have hour and minute hands on a dial face.'],
          ['The more you take away from it, the bigger it grows. What is it?', 'A hole', ['A cake', 'A book', 'A shoe'], 'Digging out more dirt makes a hole larger.'],
          ['If you overtake the person in 2nd place in a race, what place are you in?', '2nd place', ['1st place', '3rd place', 'Last place'], 'You take their spot (2nd place), not the leader’s!'],
        ];
        const item = rand(riddles);
        const { options, correctIndex } = makeShuffled(item[1], item[2]);
        out.push({ id, subject, grade, question: item[0], options, correctIndex, explanation: item[3] });
      }
    } else if (subject === 'World Languages') {
      const langFacts: Array<[string, string, string[], string]> = [
        ['How do you say "Thank you" in Spanish?', 'Gracias', ['Merci', 'Danke', 'Arigato'], 'Gracias means thank you in Spanish!'],
        ['How do you say "Hello" in French?', 'Bonjour', ['Hola', 'Ciao', 'Hallo'], 'Bonjour literally means "good day" in French.'],
        ['Which language is "Arigato" (Thank you) from?', 'Japanese', ['German', 'Italian', 'Russian'], 'Arigato gozaimasu is polite Japanese for thank you.'],
        ['What does "Namaste" warmly mean in Hindi/Sanskrit?', 'Respectful greeting / I bow to you', ['Good night', 'Wait here', 'Turn left'], 'Namaste is a timeless greeting of respect in India.'],
        ['How do you say "Friend" in Spanish?', 'Amigo', ['Libro', 'Agua', 'Casa'], 'Amigo means friend (amiga for feminine).'],
        ['How do you say "Good morning" in German?', 'Guten Morgen', ['Buenos días', 'Bon matin', 'Ohayo'], 'Guten Morgen is German for good morning.'],
        ['Which writing system uses Arabic letters right-to-left?', 'Arabic', ['Greek', 'Cyrillic', 'Latin'], 'Arabic scripts flow cleanly from right to left.'],
      ];
      const item = rand(langFacts);
      const { options, correctIndex } = makeShuffled(item[1], item[2]);
      out.push({ id, subject, grade, question: item[0], options, correctIndex, explanation: item[3] });
    }
  }
  return out;
}

export function getLocalQuizQuestions(
  subject: string,
  grade: string,
  count = 5,
  excludeStems: string[] = []
): QuizQuestion[] {
  const seenSet = new Set(excludeStems.map(normalizeQuizStem).filter(Boolean));
  const usedInRound = new Set<string>();
  const picked: QuizQuestion[] = [];

  const pushUnique = (q: QuizQuestion, ignoreSeen = false) => {
    if (picked.length >= count) return;
    const stem = normalizeQuizStem(q.question);
    if (!stem || usedInRound.has(stem)) return;
    if (!ignoreSeen && seenSet.has(stem)) return;
    usedInRound.add(stem);
    picked.push(shuffleOptionsForQuestion(q));
  };

  // Prioritize fresh procedural questions mixed with unseen static questions
  const dynamicPool =
    subject === 'Math'
      ? buildDynamicMathQuestions(grade, count * 4)
      : buildDynamicStemQuestions(subject, grade, count * 4);

  const exact = QUIZ_BANK.filter((q) => q.subject === subject && q.grade === grade).sort(() => Math.random() - 0.5);
  const sameSubject = QUIZ_BANK.filter((q) => q.subject === subject && q.grade !== grade).sort(() => Math.random() - 0.5);

  // Alternate static unseen + dynamic fresh so every round feels varied and novel
  for (let i = 0; i < Math.max(exact.length, dynamicPool.length); i++) {
    if (dynamicPool[i]) pushUnique(dynamicPool[i]);
    if (exact[i]) pushUnique(exact[i]);
  }
  for (const q of [...sameSubject, ...dynamicPool]) pushUnique(q);

  // Recycle only if the entire bank + generated pool was completely exhausted
  if (picked.length < count) {
    for (const q of [...dynamicPool, ...exact, ...sameSubject]) pushUnique(q, true);
  }
  if (picked.length < count && subject !== 'True/False') {
    for (const q of QUIZ_BANK.filter((x) => x.subject !== 'True/False').sort(() => Math.random() - 0.5)) {
      pushUnique(q, true);
    }
  }

  return picked.slice(0, count).sort(() => Math.random() - 0.5);
}
