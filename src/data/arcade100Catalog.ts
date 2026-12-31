import type { GameCategory } from '../components/ExtraArcadeGames';

export type ArcadeEngineKind =
  | 'canvas'
  | 'puzzle'
  | 'wordlab'
  | 'mathgen'
  | 'arena_q';

export interface Arcade100Meta {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  category: GameCategory;
  tag: string;
  engine: ArcadeEngineKind;
}

export interface QuizQuestionItem {
  prompt: string;
  options: string[];
  answerIndex: number;
  fact: string;
}

// Curated 100% educational games only (non-educational arcade/reflex/shooter games removed)
export const ARCADE_100_META: Arcade100Meta[] = [
  // ---------- Logic & Spatial Puzzles (5) ----------
  { id: 'g_lightsout', title: 'Lights Out 4×4', desc: 'Use Boolean toggle logic to turn off every tile', emoji: '💡', category: 'math', tag: 'Logic', engine: 'puzzle' },
  { id: 'g_slide15', title: 'Slide 15 Puzzle', desc: 'Order tiles 1 to 15 using spatial parity planning', emoji: '🔢', category: 'math', tag: 'Spatial', engine: 'puzzle' },
  { id: 'g_numrush', title: '1-to-25 Number Order', desc: 'Scan and order ascending integers under time pressure', emoji: '📋', category: 'speed', tag: 'Numeracy', engine: 'puzzle' },
  { id: 'g_oddeye', title: 'Color Perception Lab', desc: 'Train visual acuity by spotting subtle luminance shifts', emoji: '👁️', category: 'science', tag: 'Optics', engine: 'puzzle' },
  { id: 'g_memspace', title: 'Astronomy Pairs', desc: 'Match planets, moons, and celestial objects from memory', emoji: '🪐', category: 'science', tag: 'Astronomy', engine: 'puzzle' },

  // ---------- Word, Code, Design & Music Lab (7) ----------
  { id: 'g_wordle5', title: 'STEM Wordle 5', desc: 'Deduce the 5-letter science or math term in 6 tries', emoji: '🟩', category: 'words', tag: 'Vocabulary', engine: 'wordlab' },
  { id: 'g_morse', title: 'Morse Decoder', desc: 'Translate dot-dash telegraph signals into letters', emoji: '📡', category: 'words', tag: 'Signals', engine: 'wordlab' },
  { id: 'g_caesar', title: 'Caesar Cipher', desc: 'Decode shifted alphabets using modular cryptography', emoji: '🔐', category: 'words', tag: 'Crypto', engine: 'wordlab' },
  { id: 'g_anagram', title: 'Word Anagram', desc: 'Rearrange letter tiles to reconstruct academic vocabulary', emoji: '🔤', category: 'words', tag: 'Vocabulary', engine: 'wordlab' },
  { id: 'g_hexcode', title: 'Hex Color Theory', desc: 'Match hexadecimal RGB codes to the true color swatch', emoji: '🎨', category: 'science', tag: 'Design', engine: 'wordlab' },
  { id: 'g_rgb', title: 'RGB Light Mixing', desc: 'Mix red, green, and blue light channels to match a target', emoji: '🌈', category: 'science', tag: 'Optics', engine: 'wordlab' },
  { id: 'g_piano', title: 'Pitch & Ear Training', desc: 'Listen to musical frequencies and identify each pitch', emoji: '🎹', category: 'science', tag: 'Music', engine: 'wordlab' },

  // ---------- Dynamic Procedural Math Challenges (15) ----------
  { id: 'g_sqrt', title: 'Square Root Practice', desc: 'Calculate exact integer square roots quickly', emoji: '√', category: 'math', tag: 'Algebra', engine: 'mathgen' },
  { id: 'g_cubes', title: 'Powers & Cubes', desc: 'Evaluate exponents, squares, and cubed numbers', emoji: 'x³', category: 'math', tag: 'Algebra', engine: 'mathgen' },
  { id: 'g_percent', title: 'Percentage Drills', desc: 'Compute real-world discounts, tax, and percentages', emoji: '%', category: 'math', tag: 'Finance', engine: 'mathgen' },
  { id: 'g_algebra', title: 'Solve for X', desc: 'Find X in linear equations (ax + b = c)', emoji: '📐', category: 'math', tag: 'Algebra', engine: 'mathgen' },
  { id: 'g_lcm', title: 'GCF & LCM Lab', desc: 'Compute greatest common factors & least common multiples', emoji: '🔗', category: 'math', tag: 'Number Theory', engine: 'mathgen' },
  { id: 'g_bodmas', title: 'Order of Operations', desc: 'Apply PEMDAS/BODMAS bracket and exponent rules', emoji: '🧮', category: 'math', tag: 'Arithmetic', engine: 'mathgen' },
  { id: 'g_decimals', title: 'Decimal Operations', desc: 'Add and multiply decimals accurately', emoji: '🔟', category: 'math', tag: 'Arithmetic', engine: 'mathgen' },
  { id: 'g_negatives', title: 'Signed Integers', desc: 'Master addition and subtraction with negative numbers', emoji: '±', category: 'math', tag: 'Arithmetic', engine: 'mathgen' },
  { id: 'g_clock', title: 'Elapsed Time Math', desc: 'Calculate minutes between analog clock readings', emoji: '🕒', category: 'math', tag: 'Applied Math', engine: 'mathgen' },
  { id: 'g_perimeter', title: 'Area & Perimeter', desc: 'Compute rectangle and triangle geometry measures', emoji: '📏', category: 'math', tag: 'Geometry', engine: 'mathgen' },
  { id: 'g_ratio', title: 'Ratios & Proportions', desc: 'Balance equivalent a:b ratios swiftly', emoji: '⚖️', category: 'math', tag: 'Ratio', engine: 'mathgen' },
  { id: 'g_factorial', title: 'Factorials & Counting', desc: 'Evaluate n! permutations and products', emoji: '!', category: 'math', tag: 'Combinatorics', engine: 'mathgen' },
  { id: 'g_modulus', title: 'Modulo Arithmetic', desc: 'Find clock-math remainders (a mod b)', emoji: '🔄', category: 'math', tag: 'Computer Science', engine: 'mathgen' },
  { id: 'g_roman_adv', title: 'Roman Numerals', desc: 'Read historical Roman numeral values accurately', emoji: '🏛️', category: 'math', tag: 'History', engine: 'mathgen' },
  { id: 'g_binary8', title: 'Binary to Decimal', desc: 'Convert 6-bit binary bytes into base-10 integers', emoji: '💾', category: 'math', tag: 'Computer Science', engine: 'mathgen' },

  // ---------- Science, CS, Geography & History Quizzes (23) ----------
  { id: 'g_chem_form', title: 'Chemistry Formulas', desc: 'H₂O, NaCl, CO₂, and everyday molecular compounds', emoji: '🧪', category: 'science', tag: 'Chemistry', engine: 'arena_q' },
  { id: 'g_anatomy', title: 'Human Anatomy', desc: 'Organs, skeletal structure, heart, and nervous system', emoji: '🫀', category: 'science', tag: 'Biology', engine: 'arena_q' },
  { id: 'g_physics', title: 'Physics SI Units', desc: 'Newtons, Joules, Watts, Volts, and Hertz', emoji: '⚛️', category: 'science', tag: 'Physics', engine: 'arena_q' },
  { id: 'g_cells', title: 'Cell Biology', desc: 'Organelles, mitosis, DNA, and enzyme catalysis', emoji: '🧬', category: 'science', tag: 'Biology', engine: 'arena_q' },
  { id: 'g_rocks', title: 'Rocks & Minerals', desc: 'Igneous, metamorphic, sedimentary & Mohs hardness', emoji: '🪨', category: 'science', tag: 'Geology', engine: 'arena_q' },
  { id: 'g_weather', title: 'Weather & Atmosphere', desc: 'Clouds, barometers, fronts, and atmospheric layers', emoji: '⛈️', category: 'science', tag: 'Earth Science', engine: 'arena_q' },
  { id: 'g_vitamins', title: 'Nutrition Science', desc: 'Essential vitamins, minerals, and human metabolism', emoji: '🍊', category: 'science', tag: 'Health', engine: 'arena_q' },
  { id: 'g_space_missions', title: 'Space Exploration', desc: 'Apollo, Voyager, James Webb, and planetary rovers', emoji: '🚀', category: 'science', tag: 'Astronomy', engine: 'arena_q' },
  { id: 'g_botany', title: 'Botany & Plant Biology', desc: 'Xylem, phloem, pollination, and chlorophyll', emoji: '🌿', category: 'science', tag: 'Biology', engine: 'arena_q' },
  { id: 'g_oceans', title: 'Oceanography', desc: 'Ocean trenches, currents, coral reefs, and tides', emoji: '🐋', category: 'science', tag: 'Earth Science', engine: 'arena_q' },

  { id: 'g_python', title: 'Python Output Lab', desc: 'Trace and predict exact Python code outputs', emoji: '🐍', category: 'math', tag: 'Coding', engine: 'arena_q' },
  { id: 'g_htmlcss', title: 'HTML & CSS Basics', desc: 'Web structure, semantic tags, Flexbox, and Grid', emoji: '🌐', category: 'words', tag: 'Web Dev', engine: 'arena_q' },
  { id: 'g_sql', title: 'SQL Database Queries', desc: 'SELECT, WHERE, JOIN, and GROUP BY fundamentals', emoji: '🗄️', category: 'math', tag: 'Databases', engine: 'arena_q' },
  { id: 'g_gates', title: 'Boolean Logic Gates', desc: 'AND, OR, XOR, NOT, and NAND truth tables', emoji: '🔌', category: 'math', tag: 'Hardware', engine: 'arena_q' },
  { id: 'g_cyber', title: 'Digital Safety', desc: 'HTTPS, encryption, hashing, and phishing defense', emoji: '🛡️', category: 'science', tag: 'Security', engine: 'arena_q' },
  { id: 'g_git', title: 'Git Version Control', desc: 'Branching, commits, merging, and history workflows', emoji: '🌿', category: 'words', tag: 'Software', engine: 'arena_q' },
  { id: 'g_shortcuts', title: 'Productivity Shortcuts', desc: 'Essential keyboard commands for faster study work', emoji: '⌨️', category: 'speed', tag: 'Computing', engine: 'arena_q' },

  { id: 'g_currency', title: 'World Currencies', desc: 'Match nations with Yen, Euro, Rupee, and Dollar', emoji: '💱', category: 'science', tag: 'Geography', engine: 'arena_q' },
  { id: 'g_landmarks', title: 'World Heritage Sites', desc: 'Petra, Machu Picchu, Taj Mahal, and Colosseum', emoji: '🗿', category: 'science', tag: 'Geography', engine: 'arena_q' },
  { id: 'g_rivers', title: 'Major World Rivers', desc: 'Nile, Amazon, Danube, Ganges, and Yangtze', emoji: '🌊', category: 'science', tag: 'Geography', engine: 'arena_q' },
  { id: 'g_peaks', title: 'Mountains & Volcanoes', desc: 'Everest, Kilimanjaro, Fuji, and tectonic ranges', emoji: '🏔️', category: 'science', tag: 'Geography', engine: 'arena_q' },
  { id: 'g_languages', title: 'World Languages', desc: 'Greetings, scripts, and linguistic origins', emoji: '🗣️', category: 'words', tag: 'Culture', engine: 'arena_q' },
  { id: 'g_inventions', title: 'History of Inventions', desc: 'Printing press, penicillin, radio, and the web', emoji: '💡', category: 'science', tag: 'History', engine: 'arena_q' },
];

export const ARENA_QUESTION_BANKS: Record<string, QuizQuestionItem[]> = {
  g_chem_form: [
    { prompt: 'What is the chemical formula for water?', options: ['H₂O', 'CO₂', 'NaCl', 'O₂'], answerIndex: 0, fact: 'Two hydrogen atoms covalently bond to one oxygen atom.' },
    { prompt: 'What is the formula for table salt?', options: ['NaCl', 'HCl', 'NaOH', 'KCl'], answerIndex: 0, fact: 'Sodium chloride forms a cubic ionic crystal lattice.' },
    { prompt: 'Which formula represents carbon dioxide?', options: ['CO', 'CO₂', 'C₂O', 'CH₄'], answerIndex: 1, fact: 'Plants absorb CO₂ during photosynthesis to synthesize glucose.' },
    { prompt: 'Which gas has the formula O₃?', options: ['Oxygen', 'Ozone', 'Oxide', 'Carbonate'], answerIndex: 1, fact: 'Stratospheric ozone shields Earth from harmful UV radiation.' },
    { prompt: 'What is the chemical symbol for Iron?', options: ['Ir', 'In', 'Fe', 'I'], answerIndex: 2, fact: 'Fe comes from the Latin word ferrum.' },
    { prompt: 'Which formula represents methane?', options: ['CH₄', 'C₂H₆', 'NH₃', 'H₂O₂'], answerIndex: 0, fact: 'Methane is a tetrahedral molecule with one carbon and four hydrogens.' },
  ],
  g_anatomy: [
    { prompt: 'Which organ pumps oxygenated blood around the body?', options: ['Liver', 'Heart', 'Kidney', 'Spleen'], answerIndex: 1, fact: 'The human heart has four chambers and beats roughly 100,000 times a day.' },
    { prompt: 'Which is the longest bone in the human body?', options: ['Tibia', 'Humerus', 'Femur', 'Radius'], answerIndex: 2, fact: 'The thigh bone (femur) supports body weight and enables walking.' },
    { prompt: 'Which part of the eye controls the amount of light entering?', options: ['Retina', 'Iris', 'Lens', 'Optic nerve'], answerIndex: 1, fact: 'The iris adjusts pupil diameter in bright and dim light.' },
    { prompt: 'Where does most nutrient absorption occur?', options: ['Stomach', 'Esophagus', 'Small intestine', 'Large intestine'], answerIndex: 2, fact: 'Villi and microvilli greatly expand the small intestine surface area.' },
    { prompt: 'Which blood cells fight infection?', options: ['Red blood cells', 'White blood cells', 'Platelets', 'Plasma cells only'], answerIndex: 1, fact: 'Leukocytes identify and neutralize pathogens.' },
  ],
  g_physics: [
    { prompt: 'What is the SI unit of force?', options: ['Newton', 'Joule', 'Watt', 'Pascal'], answerIndex: 0, fact: '1 Newton equals 1 kg·m/s² (F = ma).' },
    { prompt: 'What is the SI unit of electrical potential?', options: ['Volt', 'Ampere', 'Ohm', 'Coulomb'], answerIndex: 0, fact: 'Voltage measures electric potential energy per unit charge.' },
    { prompt: 'What is the SI unit of energy and work?', options: ['Watt', 'Joule', 'Pascal', 'Tesla'], answerIndex: 1, fact: '1 Joule is the work done by 1 Newton acting over 1 meter.' },
    { prompt: 'What is the SI unit of frequency?', options: ['Hertz', 'Newton', 'Kelvin', 'Ampere'], answerIndex: 0, fact: '1 Hertz equals one cycle per second.' },
    { prompt: 'Which law explains why passengers lean forward when a bus brakes?', options: ['Newton’s 1st Law', 'Ohm’s Law', 'Hooke’s Law', 'Snell’s Law'], answerIndex: 0, fact: 'Objects in motion tend to stay in motion unless acted upon by a net force.' },
  ],
  g_cells: [
    { prompt: 'Which organelle produces most cellular ATP?', options: ['Mitochondria', 'Vacuole', 'Cell wall', 'Lysosome'], answerIndex: 0, fact: 'Mitochondria carry out aerobic cellular respiration.' },
    { prompt: 'Where is genetic DNA stored in eukaryotic cells?', options: ['Ribosome', 'Nucleus', 'Cytoplasm only', 'Golgi apparatus'], answerIndex: 1, fact: 'The nuclear envelope protects chromatin and regulates RNA export.' },
    { prompt: 'Which structure is found in plant cells but NOT animal cells?', options: ['Mitochondria', 'Cell wall', 'Nucleus', 'Membrane'], answerIndex: 1, fact: 'Cellulose cell walls provide rigid structural support for plants.' },
    { prompt: 'Which organelle builds proteins from amino acids?', options: ['Ribosome', 'Lysosome', 'Vacuole', 'Centriole'], answerIndex: 0, fact: 'Ribosomes translate mRNA codons into polypeptide chains.' },
    { prompt: 'What process divides a somatic cell into two identical daughter cells?', options: ['Meiosis', 'Mitosis', 'Osmosis', 'Diffusion'], answerIndex: 1, fact: 'Mitosis maintains the chromosome number for growth and repair.' },
  ],
  g_rocks: [
    { prompt: 'How do igneous rocks form?', options: ['Cooling of magma or lava', 'Heat & pressure on shale', 'Compacting shells', 'Evaporation only'], answerIndex: 0, fact: 'Granite cools slowly underground; basalt cools quickly at the surface.' },
    { prompt: 'Which mineral ranks 10 (hardest) on the Mohs scale?', options: ['Quartz', 'Topaz', 'Diamond', 'Corundum'], answerIndex: 2, fact: 'Diamond’s rigid covalent carbon lattice resists scratching.' },
    { prompt: 'Limestone transforms under heat and pressure into:', options: ['Marble', 'Sandstone', 'Obsidian', 'Pumice'], answerIndex: 0, fact: 'Marble is a classic metamorphic rock used in sculpture and architecture.' },
    { prompt: 'Which rock is light enough to float on water due to trapped gas bubbles?', options: ['Basalt', 'Pumice', 'Granite', 'Slate'], answerIndex: 1, fact: 'Volcanic froth cools rapidly into porous pumice.' },
    { prompt: 'Fossils are most commonly found in which rock type?', options: ['Sedimentary', 'Igneous', 'Metamorphic', 'Basaltic'], answerIndex: 0, fact: 'Gentle sediment layers preserve organic impressions over millions of years.' },
  ],
  g_weather: [
    { prompt: 'Which instrument measures atmospheric air pressure?', options: ['Thermometer', 'Barometer', 'Hygrometer', 'Anemometer'], answerIndex: 1, fact: 'Falling barometric pressure often signals approaching storms.' },
    { prompt: 'Tall anvil-shaped thunderstorm clouds are called:', options: ['Cirrus', 'Stratus', 'Cumulonimbus', 'Altostratus'], answerIndex: 2, fact: 'Strong updrafts drive cumulonimbus clouds high into the troposphere.' },
    { prompt: 'Which layer of the atmosphere contains most weather?', options: ['Troposphere', 'Stratosphere', 'Mesosphere', 'Thermosphere'], answerIndex: 0, fact: 'Nearly all clouds, rain, and wind occur in the lowest layer.' },
    { prompt: 'What does an anemometer measure?', options: ['Humidity', 'Wind speed', 'Rainfall depth', 'Air density'], answerIndex: 1, fact: 'Spinning cups translate airflow velocity into readable wind speed.' },
    { prompt: 'Which process turns water vapor directly into liquid droplets on cool grass?', options: ['Evaporation', 'Condensation', 'Sublimation', 'Erosion'], answerIndex: 1, fact: 'Dew forms when surface air cools below its dew point.' },
  ],
  g_vitamins: [
    { prompt: 'Which vitamin is synthesized when skin gets moderate sunlight?', options: ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin D'], answerIndex: 3, fact: 'Vitamin D supports calcium absorption and strong bones.' },
    { prompt: 'Citrus fruits like oranges and lemons are rich in:', options: ['Vitamin C', 'Vitamin K', 'Iron', 'Iodine'], answerIndex: 0, fact: 'Vitamin C aids collagen synthesis and immune defense.' },
    { prompt: 'Which mineral is essential for oxygen transport in hemoglobin?', options: ['Sodium', 'Iron', 'Calcium', 'Zinc'], answerIndex: 1, fact: 'Iron atoms at the center of heme groups bind oxygen molecules.' },
    { prompt: 'Which nutrient is the body’s primary rapid energy source?', options: ['Carbohydrates', 'Vitamins', 'Fiber', 'Water'], answerIndex: 0, fact: 'Complex carbs break down steadily into glucose for cellular fuel.' },
    { prompt: 'Deficiency of Vitamin A primarily impairs:', options: ['Night vision', 'Hearing', 'Taste', 'Balance'], answerIndex: 0, fact: 'Vitamin A forms retinal, a pigment needed in low-light rod cells.' },
  ],
  g_space_missions: [
    { prompt: 'Which NASA mission first landed humans on the Moon in 1969?', options: ['Apollo 8', 'Apollo 11', 'Gemini 4', 'Artemis I'], answerIndex: 1, fact: 'Neil Armstrong and Buzz Aldrin walked on the Sea of Tranquility.' },
    { prompt: 'Which space telescope observes primarily in infrared wavelengths?', options: ['James Webb (JWST)', 'Chandra', 'Voyager 1', 'Sputnik'], answerIndex: 0, fact: 'JWST’s gold-coated beryllium mirror peers back at early galaxies.' },
    { prompt: 'Which probe became the first human-made object to enter interstellar space?', options: ['Pioneer 10', 'Voyager 1', 'New Horizons', 'Cassini'], answerIndex: 1, fact: 'Launched in 1977, Voyager 1 crossed the heliopause in 2012.' },
    { prompt: 'Which mission landed India’s Pragyan rover near the lunar south pole?', options: ['Mangalyaan', 'Chandrayaan-3', 'Aditya-L1', 'PSLV-C1'], answerIndex: 1, fact: 'Chandrayaan-3 touched down safely in August 2023.' },
    { prompt: 'Which planet did NASA’s Perseverance rover land on in 2021?', options: ['Venus', 'Mars', 'Jupiter', 'Mercury'], answerIndex: 1, fact: 'Perseverance studies Jezero Crater for ancient signs of microbial life.' },
  ],
  g_botany: [
    { prompt: 'Which plant tissue carries water upward from roots to leaves?', options: ['Phloem', 'Xylem', 'Epidermis', 'Pith'], answerIndex: 1, fact: 'Transpiration pull draws water up narrow xylem vessels.' },
    { prompt: 'Which tissue transports dissolved sugars throughout a plant?', options: ['Xylem', 'Phloem', 'Bark', 'Cuticle'], answerIndex: 1, fact: 'Phloem moves sucrose from photosynthetic leaves to growing tissues.' },
    { prompt: 'What are the tiny adjustable pores on leaf undersides called?', options: ['Stomata', 'Anthers', 'Spores', 'Roots'], answerIndex: 0, fact: 'Guard cells open and close stomata to balance CO₂ intake and water loss.' },
    { prompt: 'Which pigment absorbs light energy inside chloroplasts?', options: ['Melanin', 'Chlorophyll', 'Keratin', 'Hemoglobin'], answerIndex: 1, fact: 'Chlorophyll absorbs red and blue wavelengths and reflects green.' },
    { prompt: 'Which part of a flower develops into the fruit?', options: ['Petal', 'Ovary', 'Sepal', 'Filament'], answerIndex: 1, fact: 'After fertilization, the ovary ripens to protect and disperse seeds.' },
  ],
  g_oceans: [
    { prompt: 'Which is the deepest known trench on Earth?', options: ['Puerto Rico Trench', 'Mariana Trench', 'Java Trench', 'Tonga Trench'], answerIndex: 1, fact: 'Challenger Deep reaches nearly 11,000 meters below sea level.' },
    { prompt: 'What primarily drives daily ocean tides on Earth?', options: ['Wind alone', 'Gravitational pull of the Moon', 'Earthquakes', 'Salinity'], answerIndex: 1, fact: 'Both lunar gravity and Earth’s rotation generate two high tides daily.' },
    { prompt: 'Which ocean is the largest by surface area?', options: ['Atlantic', 'Indian', 'Pacific', 'Arctic'], answerIndex: 2, fact: 'The Pacific covers more than one-third of Earth’s entire surface.' },
    { prompt: 'What warm Atlantic current moderates Western Europe’s climate?', options: ['Gulf Stream', 'Humboldt Current', 'Oyashio Current', 'Benguela Current'], answerIndex: 0, fact: 'The Gulf Stream transports tropical heat northward.' },
    { prompt: 'Roughly what percentage of Earth’s surface is covered by oceans?', options: ['35%', '50%', '71%', '90%'], answerIndex: 2, fact: 'Oceans hold about 97% of all water on the planet.' },
  ],
  g_python: [
    { prompt: 'What does len("study") return in Python?', options: ['4', '5', '6', 'Error'], answerIndex: 1, fact: 'len() counts the number of characters in a string.' },
    { prompt: 'What is the result of 7 // 2 in Python?', options: ['3.5', '3', '4', '1'], answerIndex: 1, fact: '// performs integer floor division.' },
    { prompt: 'Which keyword defines a function in Python?', options: ['func', 'def', 'fn', 'lambda only'], answerIndex: 1, fact: 'Functions begin with def name(params): followed by an indented block.' },
    { prompt: 'What is the output of 2 ** 3 in Python?', options: ['6', '8', '9', '5'], answerIndex: 1, fact: '** is the exponentiation operator (2³ = 8).' },
    { prompt: 'Which data structure is ordered and immutable?', options: ['list', 'dict', 'tuple', 'set'], answerIndex: 2, fact: 'Tuples use parentheses and cannot be modified in place.' },
  ],
  g_htmlcss: [
    { prompt: 'Which HTML element defines the largest main heading?', options: ['<head>', '<h1>', '<header>', '<title>'], answerIndex: 1, fact: 'Use one semantic <h1> per page for accessibility and hierarchy.' },
    { prompt: 'Which CSS property activates Flexbox layout on a container?', options: ['position: flex', 'display: flex', 'layout: flex', 'align: flex'], answerIndex: 1, fact: 'Flexbox aligns items seamlessly along one axis.' },
    { prompt: 'What does the HTML alt attribute on an <img> tag provide?', options: ['Image size', 'Accessible text description', 'Border color', 'Download speed'], answerIndex: 1, fact: 'Screen readers announce alt text if an image fails to load.' },
    { prompt: 'Which CSS property creates space INSIDE an element’s border?', options: ['margin', 'padding', 'gap', 'outline'], answerIndex: 1, fact: 'Padding separates content from the border; margin adds outside space.' },
    { prompt: 'Which HTML tag creates a hyperlink?', options: ['<link>', '<a>', '<href>', '<url>'], answerIndex: 1, fact: 'The anchor tag <a> uses the href attribute for the target URL.' },
  ],
  g_sql: [
    { prompt: 'Which SQL clause filters rows before grouping?', options: ['ORDER BY', 'WHERE', 'LIMIT', 'INSERT'], answerIndex: 1, fact: 'WHERE removes rows that do not satisfy a condition.' },
    { prompt: 'Which function counts the number of rows in a result?', options: ['SUM()', 'COUNT()', 'TOTAL()', 'ROWS()'], answerIndex: 1, fact: 'COUNT(*) tallies every matching row including NULL columns.' },
    { prompt: 'Which keyword sorts query results descending?', options: ['SORT DOWN', 'DESC', 'REVERSE', 'ASC'], answerIndex: 1, fact: 'ORDER BY score DESC puts the highest values first.' },
    { prompt: 'Which JOIN returns only rows matching in both tables?', options: ['INNER JOIN', 'FULL JOIN', 'CROSS JOIN', 'LEFT JOIN'], answerIndex: 0, fact: 'INNER JOIN keeps strictly the intersection of matching keys.' },
    { prompt: 'Which command adds a brand-new row into a table?', options: ['ADD', 'INSERT INTO', 'UPDATE', 'CREATE'], answerIndex: 1, fact: 'INSERT INTO table (cols) VALUES (...) appends records.' },
  ],
  g_gates: [
    { prompt: 'An AND gate outputs 1 only when:', options: ['At least one input is 1', 'All inputs are 1', 'All inputs are 0', 'Inputs differ'], answerIndex: 1, fact: 'Boolean AND equals multiplication: 1 × 1 = 1.' },
    { prompt: 'What does a NOT gate output when given 1?', options: ['1', '0', '2', 'Undefined'], answerIndex: 1, fact: 'NOT inverts a single binary bit.' },
    { prompt: 'An XOR gate outputs 1 when two inputs are:', options: ['Both 1', 'Both 0', 'Different', 'Always 1'], answerIndex: 2, fact: 'Exclusive OR is essential for binary addition circuits.' },
    { prompt: 'What is 1 OR 0 in Boolean logic?', options: ['0', '1', '-1', '2'], answerIndex: 1, fact: 'OR outputs 1 whenever at least one input is high.' },
    { prompt: 'Which gate is the inverse of AND?', options: ['NOR', 'NAND', 'XOR', 'XNOR'], answerIndex: 1, fact: 'NAND is functionally complete—every logic circuit can be built from it.' },
  ],
  g_cyber: [
    { prompt: 'What does HTTPS add to normal HTTP web traffic?', options: ['Faster fonts', 'TLS encryption & identity check', 'Larger images', 'No passwords'], answerIndex: 1, fact: 'HTTPS prevents eavesdropping and tampering in transit.' },
    { prompt: 'Why is Two-Factor Authentication (2FA) recommended?', options: ['Removes passwords', 'Blocks logins even if a password leaks', 'Speeds up Wi-Fi', 'Saves battery'], answerIndex: 1, fact: '2FA pairs something you know with something you have.' },
    { prompt: 'What is a phishing attack?', options: ['Updating software', 'Tricking users into sharing credentials', 'Backing up files', 'Compressing photos'], answerIndex: 1, fact: 'Always check sender domains before clicking urgent links.' },
    { prompt: 'Which practice creates the strongest password?', options: ['12345678', 'Birth year + name', 'Long unique passphrase', 'Reusing one word'], answerIndex: 2, fact: 'Length and uniqueness defeat brute-force and credential-stuffing attacks.' },
    { prompt: 'What is a cryptographic hash designed to be?', options: ['Easily reversed', 'One-way fixed-length digest', 'Plain text copy', 'Random color'], answerIndex: 1, fact: 'Even a 1-character change produces a completely different hash.' },
  ],
  g_git: [
    { prompt: 'Which command saves staged changes into local Git history?', options: ['git push', 'git commit', 'git clone', 'git fetch'], answerIndex: 1, fact: 'Each commit stores a snapshot and descriptive message.' },
    { prompt: 'Which command shows modified and staged files?', options: ['git status', 'git init', 'git rm', 'git tag'], answerIndex: 0, fact: 'Checking git status frequently prevents accidental commits.' },
    { prompt: 'What creates an isolated line of development?', options: ['Repository', 'Branch', 'Commit ID', 'Stashing only'], answerIndex: 1, fact: 'Branches let teams build features safely before merging.' },
    { prompt: 'Which command copies a remote repository to your computer?', options: ['git merge', 'git clone', 'git revert', 'git diff'], answerIndex: 1, fact: 'git clone downloads both the files and full commit history.' },
    { prompt: 'Which command uploads local commits to a shared remote?', options: ['git pull', 'git push', 'git init', 'git log'], answerIndex: 1, fact: 'Push publishes your branch changes for collaborators.' },
  ],
  g_shortcuts: [
    { prompt: 'Which shortcut copies selected text on Windows/Linux?', options: ['Ctrl + V', 'Ctrl + C', 'Ctrl + X', 'Ctrl + Z'], answerIndex: 1, fact: 'Use Cmd + C on macOS for the same action.' },
    { prompt: 'Which shortcut undoes your last action?', options: ['Ctrl + Z', 'Ctrl + Y', 'Ctrl + F', 'Ctrl + S'], answerIndex: 0, fact: 'Ctrl + Shift + Z or Ctrl + Y redoes an undone action.' },
    { prompt: 'Which shortcut opens in-page Find / Search?', options: ['Ctrl + P', 'Ctrl + F', 'Ctrl + A', 'Ctrl + N'], answerIndex: 1, fact: 'Ctrl + F works inside browsers, PDFs, and code editors.' },
    { prompt: 'Which shortcut selects ALL text or items?', options: ['Ctrl + S', 'Ctrl + A', 'Ctrl + E', 'Ctrl + T'], answerIndex: 1, fact: 'Useful before formatting or copying an entire document.' },
    { prompt: 'Which shortcut saves your current file?', options: ['Ctrl + S', 'Ctrl + D', 'Ctrl + W', 'Ctrl + R'], answerIndex: 0, fact: 'Save frequently to protect long writing or coding sessions.' },
  ],
  g_currency: [
    { prompt: 'What is the official currency of Japan?', options: ['Won', 'Yen', 'Yuan', 'Baht'], answerIndex: 1, fact: 'The Japanese Yen uses the symbol ¥ and code JPY.' },
    { prompt: 'What is the official currency of India?', options: ['Taka', 'Rupee', 'Dirham', 'Rupiah'], answerIndex: 1, fact: 'The Indian Rupee uses the symbol ₹ and code INR.' },
    { prompt: 'Which currency is shared by 20+ European Union nations?', options: ['Pound', 'Franc', 'Euro', 'Krona'], answerIndex: 2, fact: 'Euro banknotes display architectural styles from European eras.' },
    { prompt: 'What is the currency of the United Kingdom?', options: ['Euro', 'Pound Sterling', 'Shilling', 'Dollar'], answerIndex: 1, fact: 'The British Pound (£ / GBP) is the oldest currency still in use.' },
    { prompt: 'What is the official currency of Brazil?', options: ['Peso', 'Real', 'Sol', 'Escudo'], answerIndex: 1, fact: 'The Brazilian Real uses the symbol R$ and code BRL.' },
  ],
  g_landmarks: [
    { prompt: 'In which country is the Taj Mahal located?', options: ['Pakistan', 'India', 'Jordan', 'Egypt'], answerIndex: 1, fact: 'Built in Agra, India from white marble in the 17th century.' },
    { prompt: 'Where is the ancient Inca citadel Machu Picchu?', options: ['Mexico', 'Chile', 'Peru', 'Colombia'], answerIndex: 2, fact: 'It perches high in the Andes Mountains at 2,430 meters.' },
    { prompt: 'The rock-cut city of Petra is located in:', options: ['Jordan', 'Greece', 'Italy', 'Spain'], answerIndex: 0, fact: 'Carved directly into rose-red sandstone cliffs by the Nabataeans.' },
    { prompt: 'Where does the Colosseum stand?', options: ['Athens', 'Rome', 'Naples', 'Florence'], answerIndex: 1, fact: 'Completed in 80 CE, it held roughly 50,000 Roman spectators.' },
    { prompt: 'The Great Pyramid of Giza was built for Pharaoh:', options: ['Tutankhamun', 'Khufu', 'Ramses II', 'Akhenaten'], answerIndex: 1, fact: 'It remained the tallest human-made structure for over 3,800 years.' },
  ],
  g_rivers: [
    { prompt: 'Which river flows through Egypt into the Mediterranean Sea?', options: ['Amazon', 'Nile', 'Danube', 'Volga'], answerIndex: 1, fact: 'Annual Nile floods nourished ancient Egyptian agriculture.' },
    { prompt: 'Which river carries the largest volume of water on Earth?', options: ['Mississippi', 'Yangtze', 'Amazon', 'Congo'], answerIndex: 2, fact: 'The Amazon discharges about 20% of all river water entering oceans.' },
    { prompt: 'Which major river flows through the most countries (10)?', options: ['Danube', 'Rhine', 'Ganges', 'Thames'], answerIndex: 0, fact: 'The Danube runs from Germany’s Black Forest to the Black Sea.' },
    { prompt: 'Which is the longest river in Asia?', options: ['Mekong', 'Yangtze', 'Indus', 'Euphrates'], answerIndex: 1, fact: 'The Yangtze stretches over 6,300 km across China.' },
    { prompt: 'Which river forms part of the border between the USA and Mexico?', options: ['Hudson', 'Rio Grande', 'Colorado', 'Ohio'], answerIndex: 1, fact: 'Known as Río Bravo del Norte in Mexico.' },
  ],
  g_peaks: [
    { prompt: 'Which is the highest mountain above sea level?', options: ['K2', 'Mount Everest', 'Kangchenjunga', 'Kilimanjaro'], answerIndex: 1, fact: 'Everest rises 8,848.86 m in the Himalayas on the Nepal–Tibet border.' },
    { prompt: 'Mount Kilimanjaro is located on which continent?', options: ['Asia', 'Africa', 'South America', 'Europe'], answerIndex: 1, fact: 'Located in Tanzania, Kilimanjaro is Africa’s tallest free-standing peak.' },
    { prompt: 'Mount Fuji is an iconic stratovolcano in:', options: ['China', 'South Korea', 'Japan', 'Indonesia'], answerIndex: 2, fact: 'Rising 3,776 m, it is Japan’s highest mountain.' },
    { prompt: 'Which mountain range separates Europe from Asia?', options: ['Alps', 'Ural Mountains', 'Andes', 'Rockies'], answerIndex: 1, fact: 'The Urals extend roughly 2,500 km north to south across Russia.' },
    { prompt: 'Which is the longest continental mountain chain in the world?', options: ['Himalayas', 'Andes', 'Appalachians', 'Alps'], answerIndex: 1, fact: 'The Andes span 7,000 km along South America’s western edge.' },
  ],
  g_languages: [
    { prompt: 'Which language does "Konnichiwa" come from?', options: ['Korean', 'Japanese', 'Mandarin', 'Thai'], answerIndex: 1, fact: 'It is used as a polite daytime greeting across Japan.' },
    { prompt: '"Namaste" originates from which classical language?', options: ['Sanskrit', 'Latin', 'Greek', 'Arabic'], answerIndex: 0, fact: 'Namaste expresses respectful greeting and goodwill.' },
    { prompt: 'Which language has the most native speakers worldwide?', options: ['English', 'Mandarin Chinese', 'Spanish', 'Hindi'], answerIndex: 1, fact: 'Over 900 million people speak Mandarin as their first language.' },
    { prompt: 'Which script is written from right to left?', options: ['Latin', 'Devanagari', 'Arabic', 'Cyrillic'], answerIndex: 2, fact: 'Arabic and Hebrew both read right-to-left.' },
    { prompt: 'What does "Gracias" mean in Spanish?', options: ['Hello', 'Thank you', 'Goodbye', 'Please'], answerIndex: 1, fact: 'It shares Latin roots with the English word "grace".' },
  ],
  g_inventions: [
    { prompt: 'Who invented the movable-type printing press in Europe (~1440)?', options: ['Galileo', 'Johannes Gutenberg', 'Isaac Newton', 'Leonardo da Vinci'], answerIndex: 1, fact: 'The printing press dramatically lowered book costs and accelerated literacy.' },
    { prompt: 'Who discovered penicillin in 1928?', options: ['Alexander Fleming', 'Louis Pasteur', 'Marie Curie', 'Edward Jenner'], answerIndex: 0, fact: 'Penicillin revolutionized medicine as the first widely used antibiotic.' },
    { prompt: 'Who invented the World Wide Web in 1989?', options: ['Tim Berners-Lee', 'Alan Turing', 'Ada Lovelace', 'Steve Jobs'], answerIndex: 0, fact: 'Berners-Lee created HTML, HTTP, and the first browser at CERN.' },
    { prompt: 'Who is remembered as the first computer programmer?', options: ['Grace Hopper', 'Ada Lovelace', 'Katherine Johnson', 'Hedy Lamarr'], answerIndex: 1, fact: 'In 1843 she wrote an algorithm for Babbage’s Analytical Engine.' },
    { prompt: 'Who demonstrated the practical incandescent light bulb system?', options: ['Thomas Edison', 'James Watt', 'Michael Faraday', 'Alexander Bell'], answerIndex: 0, fact: 'Edison’s lab developed long-lasting carbon filaments and power grids.' },
  ],
};

function makeNumericOptions(ans: number, step = 1, count = 4): string[] {
  const set = new Set<number>([ans]);
  let guard = 0;
  while (set.size < count && guard < 40) {
    guard++;
    const delta = (Math.floor(Math.random() * 5) + 1) * step * (Math.random() < 0.5 ? -1 : 1);
    const candidate = ans + delta;
    if (candidate !== ans && Math.abs(candidate - ans) <= Math.max(12, Math.abs(ans))) {
      set.add(candidate);
    }
  }
  return Array.from(set).map(String).sort(() => Math.random() - 0.5);
}

function toRoman(n: number): string {
  const map: Array<[number, string]> = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let rem = n;
  let out = '';
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function generateProceduralMathQuestion(gameId: string): {
  prompt: string;
  answer: string;
  options: string[];
} {
  switch (gameId) {
    case 'g_sqrt': {
      const r = Math.floor(Math.random() * 14) + 3;
      return { prompt: `√${r * r} = ?`, answer: String(r), options: makeNumericOptions(r, 1) };
    }
    case 'g_cubes': {
      const n = Math.floor(Math.random() * 7) + 2;
      if (Math.random() < 0.5) {
        const ans = n * n * n;
        return { prompt: `${n}³ = ?`, answer: String(ans), options: makeNumericOptions(ans, n) };
      }
      const p = Math.floor(Math.random() * 6) + 2;
      const ans = 2 ** p;
      return { prompt: `2^${p} = ?`, answer: String(ans), options: makeNumericOptions(ans, Math.max(2, Math.floor(ans / 4))) };
    }
    case 'g_percent': {
      const pcts = [10, 20, 25, 50, 15, 30];
      const p = pcts[Math.floor(Math.random() * pcts.length)];
      const base = (Math.floor(Math.random() * 10) + 2) * 20;
      const ans = Math.round((p / 100) * base);
      return { prompt: `${p}% of ${base} = ?`, answer: String(ans), options: makeNumericOptions(ans, 5) };
    }
    case 'g_algebra': {
      const a = Math.floor(Math.random() * 5) + 2;
      const x = Math.floor(Math.random() * 10) + 1;
      const b = Math.floor(Math.random() * 12) + 1;
      const c = a * x + b;
      return { prompt: `Solve for x: ${a}x + ${b} = ${c}`, answer: String(x), options: makeNumericOptions(x, 1) };
    }
    case 'g_lcm': {
      const a = Math.floor(Math.random() * 10) + 4;
      const b = Math.floor(Math.random() * 10) + 4;
      if (Math.random() < 0.5) {
        const ans = gcd(a, b);
        return { prompt: `GCF(${a}, ${b}) = ?`, answer: String(ans), options: makeNumericOptions(ans, 1) };
      }
      const ans = (a * b) / gcd(a, b);
      return { prompt: `LCM(${a}, ${b}) = ?`, answer: String(ans), options: makeNumericOptions(ans, Math.max(2, gcd(a, b))) };
    }
    case 'g_bodmas': {
      const a = Math.floor(Math.random() * 8) + 2;
      const b = Math.floor(Math.random() * 6) + 2;
      const c = Math.floor(Math.random() * 5) + 1;
      const ans = a + b * c;
      return { prompt: `${a} + ${b} × ${c} = ?`, answer: String(ans), options: makeNumericOptions(ans, 2) };
    }
    case 'g_decimals': {
      const a = (Math.floor(Math.random() * 35) + 5) / 10;
      const b = (Math.floor(Math.random() * 35) + 5) / 10;
      const ans = Number((a + b).toFixed(1));
      const opts = new Set<string>([ans.toFixed(1)]);
      while (opts.size < 4) {
        const d = (Math.floor(Math.random() * 7) - 3) * 0.2;
        if (d !== 0) opts.add(Math.max(0.1, ans + d).toFixed(1));
      }
      return { prompt: `${a.toFixed(1)} + ${b.toFixed(1)} = ?`, answer: ans.toFixed(1), options: Array.from(opts).sort(() => Math.random() - 0.5) };
    }
    case 'g_negatives': {
      const a = Math.floor(Math.random() * 20) - 10;
      const b = Math.floor(Math.random() * 15) + 1;
      const ans = a - b;
      return { prompt: `(${a}) − ${b} = ?`, answer: String(ans), options: makeNumericOptions(ans, 2) };
    }
    case 'g_clock': {
      const startH = Math.floor(Math.random() * 10) + 1;
      const startM = [0, 15, 30, 45][Math.floor(Math.random() * 4)];
      const addM = [25, 35, 45, 50, 75, 90][Math.floor(Math.random() * 6)];
      const endTotal = startH * 60 + startM + addM;
      const endH = Math.floor(endTotal / 60);
      const endM = String(endTotal % 60).padStart(2, '0');
      return {
        prompt: `Minutes from ${startH}:${String(startM).padStart(2, '0')} to ${endH}:${endM}?`,
        answer: String(addM),
        options: makeNumericOptions(addM, 10),
      };
    }
    case 'g_perimeter': {
      const w = Math.floor(Math.random() * 9) + 3;
      const h = Math.floor(Math.random() * 7) + 2;
      if (Math.random() < 0.5) {
        const ans = w * h;
        return { prompt: `Area of rectangle (${w} × ${h})?`, answer: String(ans), options: makeNumericOptions(ans, 3) };
      }
      const ans = 2 * (w + h);
      return { prompt: `Perimeter of rectangle (${w} × ${h})?`, answer: String(ans), options: makeNumericOptions(ans, 2) };
    }
    case 'g_ratio': {
      const k = Math.floor(Math.random() * 5) + 2;
      const a = Math.floor(Math.random() * 5) + 1;
      const b = Math.floor(Math.random() * 5) + 2;
      const ans = b * k;
      return { prompt: `If ${a} : ${b} = ${a * k} : ?, find ?`, answer: String(ans), options: makeNumericOptions(ans, 2) };
    }
    case 'g_factorial': {
      const n = Math.floor(Math.random() * 4) + 3;
      let ans = 1;
      for (let i = 2; i <= n; i++) ans *= i;
      return { prompt: `${n}! = ?`, answer: String(ans), options: makeNumericOptions(ans, Math.max(2, n)) };
    }
    case 'g_modulus': {
      const b = Math.floor(Math.random() * 6) + 3;
      const a = Math.floor(Math.random() * 45) + 12;
      const ans = a % b;
      return { prompt: `${a} mod ${b} = ?`, answer: String(ans), options: makeNumericOptions(ans, 1).filter((v) => Number(v) >= 0).slice(0, 4).length === 4 ? makeNumericOptions(Math.max(0, ans), 1) : [String(ans), String((ans + 1) % b), String((ans + 2) % b), String((ans + 3) % b)].sort(() => Math.random() - 0.5) };
    }
    case 'g_roman_adv': {
      const val = [14, 29, 42, 64, 89, 144, 420, 945, 1999, 2024, 2026][Math.floor(Math.random() * 11)];
      return { prompt: `Decode Roman numeral: ${toRoman(val)}`, answer: String(val), options: makeNumericOptions(val, val > 100 ? 10 : 5) };
    }
    case 'g_binary8': {
      const val = Math.floor(Math.random() * 55) + 5;
      return { prompt: `Convert binary ${val.toString(2)} to decimal:`, answer: String(val), options: makeNumericOptions(val, 2) };
    }
    default: {
      const a = Math.floor(Math.random() * 12) + 2;
      const b = Math.floor(Math.random() * 12) + 2;
      const ans = a * b + a;
      return { prompt: `${a} × ${b} + ${a} = ?`, answer: String(ans), options: makeNumericOptions(ans, 2) };
    }
  }
}
