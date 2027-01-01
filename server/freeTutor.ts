// Built-in free server-side school tutor engine (zero API key, zero cost).
// Provides accurate step-by-step math solving, unit conversions, school concept
// explanations, study plans, essay coaching, flashcards, quizzes, and visual plans
// whenever GEMINI_API_KEY is not configured or free-tier quota is temporarily full.

export interface TutorMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface TutorQuizQuestion {
  id: string;
  subject: string;
  grade: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TutorFlashcard {
  id: string;
  front: string;
  back: string;
  tip: string;
}

interface ConceptEntry {
  keys: string[];
  title: string;
  subject: string;
  simple: string;
  detail: string;
  analogy: string;
  mistake: string;
  facts: string[];
  quiz?: { q: string; opts: string[]; ans: number; why: string };
}

const CONCEPTS: ConceptEntry[] = [
  {
    keys: ['photosynthesis', 'chlorophyll', 'chloroplast'],
    title: 'Photosynthesis',
    subject: 'Science',
    simple: 'Plants make their own food using sunlight, water, and carbon dioxide—and release oxygen for us to breathe!',
    detail: 'Inside leaf chloroplasts, green chlorophyll captures light energy. The plant combines water (H₂O) from roots and carbon dioxide (CO₂) from air stomata to produce glucose (C₆H₁₂O₆) and oxygen (O₂): 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂.',
    analogy: 'Think of a leaf like a tiny solar-powered kitchen: sunlight is the stove, water and CO₂ are the ingredients, sugar (glucose) is the meal, and oxygen is the fresh steam floating out!',
    mistake: 'Plants still do cellular respiration day and night to use their glucose—photosynthesis doesn’t replace breathing for them.',
    facts: [
      'Occurs inside chloroplasts containing chlorophyll',
      'Inputs: sunlight, water, and carbon dioxide',
      'Outputs: glucose (food) and oxygen gas',
      'Stomata on leaves control gas exchange',
    ],
    quiz: {
      q: 'Which gas do plants release during photosynthesis?',
      opts: ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium'],
      ans: 1,
      why: 'Plants take in CO₂ and release oxygen (O₂) as a byproduct of photosynthesis.',
    },
  },
  {
    keys: ['gravity', 'newton', 'gravitational'],
    title: 'Gravity',
    subject: 'Physics',
    simple: 'Gravity is the invisible pull that every object with mass has on every other object—it keeps us on Earth and planets orbiting the Sun!',
    detail: 'Newton’s law of universal gravitation says force grows with mass and shrinks sharply with distance (F = G·m₁m₂ / r²). On Earth’s surface, objects accelerate downward at about 9.8 m/s² (ignoring air resistance).',
    analogy: 'Imagine setting a heavy bowling ball on a stretched bedsheet—marbles roll toward it because of the dip. Planets curve space in a similar way around the Sun!',
    mistake: 'Heavy and light objects fall at the same rate in a vacuum; feathers only fall slower in air because of air resistance.',
    facts: [
      'Earth’s surface gravity acceleration is ~9.8 m/s²',
      'The Moon has about 1/6th of Earth’s gravity',
      'More mass = stronger pull; greater distance = weaker pull',
      'Gravity keeps oceans, atmosphere, and orbits in place',
    ],
    quiz: {
      q: 'Approximate acceleration due to gravity on Earth is:',
      opts: ['3.2 m/s²', '6.4 m/s²', '9.8 m/s²', '15.0 m/s²'],
      ans: 2,
      why: 'Objects in free fall near Earth’s surface accelerate at roughly 9.8 m/s².',
    },
  },
  {
    keys: ['mitochondria', 'cell', 'nucleus', 'ribosome', 'organelle'],
    title: 'Parts of a Living Cell',
    subject: 'Science',
    simple: 'Every living thing is made of cells—tiny building blocks with specialized parts that work together like a mini city.',
    detail: 'The nucleus stores DNA instructions; mitochondria release usable ATP energy; ribosomes build proteins; the cell membrane controls what enters and exits. Plant cells also have a rigid cell wall, chloroplasts, and a large central vacuole.',
    analogy: 'A cell is like a busy school: the nucleus is the principal’s office (DNA), mitochondria are the cafeteria (energy), ribosomes are the workshop, and the membrane is the front gate.',
    mistake: 'Animal cells do NOT have a cell wall or chloroplasts—only plant cells (and some algae/fungi walls) do.',
    facts: [
      'Nucleus holds DNA genetic instructions',
      'Mitochondria make ATP energy for the cell',
      'Ribosomes assemble proteins',
      'Plant cells add a cell wall & chloroplasts',
    ],
    quiz: {
      q: 'Which organelle is known as the powerhouse of the cell?',
      opts: ['Nucleus', 'Mitochondria', 'Cell wall', 'Vacuole'],
      ans: 1,
      why: 'Mitochondria convert food into usable ATP energy through cellular respiration.',
    },
  },
  {
    keys: ['water cycle', 'evaporation', 'condensation', 'precipitation'],
    title: 'The Water Cycle',
    subject: 'Geography',
    simple: 'Earth recycles the same water over and over through evaporation, condensation, precipitation, and collection!',
    detail: 'Solar heat turns liquid water into vapor (evaporation) and plants release vapor (transpiration). Rising vapor cools into cloud droplets (condensation). Heavy droplets fall as rain, snow, or hail (precipitation) and flow back to rivers, soil, and oceans (collection/runoff).',
    analogy: 'Think of the sky as a giant kettle: the Sun heats oceans into steam, cool air turns it into fluffy cloud drops, and gravity pours it back down as rain.',
    mistake: 'Clouds aren’t pure invisible water vapor—they are made of billions of tiny liquid droplets or ice crystals.',
    facts: [
      'Evaporation: liquid water → water vapor',
      'Condensation: vapor cools → clouds',
      'Precipitation: rain, snow, sleet, or hail',
      'Driven continuously by energy from the Sun',
    ],
  },
  {
    keys: ['atom', 'electron', 'proton', 'neutron', 'periodic'],
    title: 'Atoms & Subatomic Particles',
    subject: 'Chemistry',
    simple: 'Everything around you is made of atoms—super tiny particles with a dense center (nucleus) and zooming electrons around it.',
    detail: 'Protons (+) and neutrons (0) sit inside the nucleus and hold almost all the mass. Electrons (−) move in shells/orbitals around the nucleus. The atomic number equals the number of protons and decides which element it is (e.g., 6 protons = Carbon).',
    analogy: 'If an atom were a football stadium, the nucleus would be a marble on the center spot and the electrons would be buzzing mosquitoes in the upper stands!',
    mistake: 'Changing the number of neutrons makes an isotope (still the same element); changing the protons changes the element itself.',
    facts: [
      'Protons carry a +1 charge',
      'Neutrons carry 0 (neutral) charge',
      'Electrons carry a −1 charge',
      'Atomic number = proton count',
    ],
  },
  {
    keys: ['fraction', 'numerator', 'denominator', 'decimal', 'percent'],
    title: 'Fractions, Decimals & Percentages',
    subject: 'Math',
    simple: 'Fractions, decimals, and percentages are just 3 different outfits for the exact same number!',
    detail: 'To add fractions, find a common denominator first. To multiply, go straight across (top × top, bottom × bottom). To convert a fraction to a percentage, divide top by bottom and multiply by 100 (e.g., 3/4 = 0.75 = 75%).',
    analogy: 'Imagine slicing a pizza into 4 equal slices: eating 2 slices is 2/4 = 1/2 = 0.5 = 50% of the pizza!',
    mistake: 'Never add denominators directly—1/2 + 1/2 is 2/2 (1 whole), NOT 2/4!',
    facts: [
      '1/2 = 0.5 = 50%',
      '1/4 = 0.25 = 25%',
      '3/4 = 0.75 = 75%',
      '1/5 = 0.2 = 20%',
    ],
  },
  {
    keys: ['pythagoras', 'pythagorean', 'hypotenuse', 'right triangle'],
    title: 'Pythagorean Theorem',
    subject: 'Math',
    simple: 'For any right triangle, the squares of the two shorter sides add up to the square of the longest side (a² + b² = c²).',
    detail: 'The hypotenuse (c) is always directly opposite the 90° angle. Example: with legs 6 and 8, c² = 6² + 8² = 36 + 64 = 100, so c = √100 = 10.',
    analogy: 'Picture building three square tiles off the sides of a right triangle—the two small squares melt together to perfectly fill the biggest square!',
    mistake: 'Only use a² + b² = c² on right-angled triangles, and remember to take the square root at the end!',
    facts: [
      'Classic triples: (3,4,5), (5,12,13), (6,8,10)',
      'c is always the longest side (hypotenuse)',
      'Finding a leg: a = √(c² − b²)',
    ],
  },
  {
    keys: ['ohm', 'voltage', 'current', 'resistance', 'circuit'],
    title: 'Ohm’s Law & Circuits',
    subject: 'Physics',
    simple: 'Ohm’s Law connects voltage (push), current (flow), and resistance (squeeze): V = I × R.',
    detail: 'Voltage (V, volts) pushes electric charge through a circuit. Current (I, amps) measures how much charge flows per second. Resistance (R, ohms Ω) opposes that flow. Rearrange as I = V / R or R = V / I.',
    analogy: 'Think of a water hose: voltage is the water pressure, current is how fast water pours out, and resistance is pinching the hose narrower!',
    mistake: 'Voltage doesn’t “flow”—current flows because of a voltage difference across the circuit.',
    facts: [
      'V = I × R (Volts = Amps × Ohms)',
      'Series circuits share the same current',
      'Parallel branches share the same voltage',
    ],
  },
  {
    keys: ['solar system', 'planet', 'mars', 'jupiter', 'saturn', 'mercury', 'venus', 'neptune', 'uranus', 'space'],
    title: 'Our Solar System',
    subject: 'Science',
    simple: 'Eight planets orbit our Sun: 4 rocky inner planets (Mercury, Venus, Earth, Mars) and 4 giant outer planets (Jupiter, Saturn, Uranus, Neptune).',
    detail: 'Memory trick: “My Very Educated Mother Just Served Us Noodles.” Mercury is closest and fastest; Venus is hottest due to its thick CO₂ greenhouse atmosphere; Jupiter is the largest; Saturn is famous for its icy rings.',
    analogy: 'Think of the solar system like a giant racetrack around a glowing campfire—inner runners zip fast in tight loops while outer giants take decades for one lap.',
    mistake: 'Venus—not Mercury—is the hottest planet because Venus traps heat in a dense carbon dioxide atmosphere.',
    facts: [
      '8 planets orbit the Sun',
      'Inner rocky: Mercury, Venus, Earth, Mars',
      'Gas/Ice giants: Jupiter, Saturn, Uranus, Neptune',
      'The Sun holds over 99.8% of the system’s mass',
    ],
  },
  {
    keys: ['world war', 'ww2', 'wwii', 'ww1', 'wwi', 'history', 'revolution', 'independence'],
    title: 'Major Turning Points in World History',
    subject: 'History',
    simple: 'History helps us connect causes and effects—why big changes happened and how they shape our world today.',
    detail: 'When studying any historical event, use the 5W+H method: Who led it? What happened? When did it start/end? Where? Why (long-term causes + immediate trigger)? How did it change society afterward? Key dates: WWI (1914–1918), WWII (1939–1945), India’s Independence (Aug 15, 1947).',
    analogy: 'Think of causes like dry wood stacked in a forest, and the trigger event like the single match that lights the fire.',
    mistake: 'Don’t just memorize dates—always pair each date with 1 cause before it and 1 result after it!',
    facts: [
      'World War I: 1914–1918',
      'World War II: 1939–1945',
      'United Nations founded: 1945',
      'Use cause → event → effect timelines to revise fast',
    ],
  },
  {
    keys: ['dna', 'rna', 'gene', 'genetics', 'chromosome', 'heredity'],
    title: 'DNA & Genetics',
    subject: 'Science',
    simple: 'DNA is your body’s instruction manual—a twisted ladder carrying the code for traits like eye color and height.',
    detail: 'DNA is a double helix made of four bases: Adenine (A) pairs with Thymine (T), and Cytosine (C) pairs with Guanine (G). Sections of DNA called genes give cells recipes to build proteins.',
    analogy: 'Think of DNA like a master cookbook: chromosomes are the volumes, genes are individual recipes, and the 4 letters (A, T, C, G) are the alphabet.',
    mistake: 'Remember the pairing rule with “Apples in the Tree (A–T), Car in the Garage (C–G)”.',
    facts: [
      'Double helix shape discovered in 1953',
      'Base pairs: A–T and C–G',
      'Humans have 46 chromosomes (23 pairs)',
      'RNA copies DNA code to make proteins',
    ],
  },
  {
    keys: ['tense', 'grammar', 'noun', 'verb', 'adjective', 'adverb', 'metaphor', 'simile', 'essay'],
    title: 'English Grammar & Writing Essentials',
    subject: 'English',
    simple: 'Great writing uses clear verbs, active sentences, and vivid comparisons so readers picture your idea instantly!',
    detail: 'Parts of speech: Nouns name things, Verbs show action, Adjectives describe nouns, Adverbs modify verbs/adjectives. Similes compare using “like” or “as”; metaphors say one thing IS another. For paragraphs, use PEEL: Point, Evidence, Explanation, Link.',
    analogy: 'Nouns are the actors on stage, verbs are what they do, and adjectives/adverbs are the lighting and costumes!',
    mistake: 'Avoid mixing past and present tense in the same paragraph unless intentionally showing a timeline shift.',
    facts: [
      'Simile uses “like” or “as”',
      'Metaphor states a direct comparison',
      'PEEL structure makes essays persuasive and clear',
      'Read your draft aloud to catch awkward sentences',
    ],
  },
  {
    keys: ['coding', 'python', 'javascript', 'html', 'css', 'loop', 'variable', 'algorithm', 'function'],
    title: 'Coding Fundamentals',
    subject: 'Coding',
    simple: 'Every program is built from 4 core superpowers: variables (storage), conditions (decisions), loops (repetition), and functions (reusable blocks).',
    detail: 'Variables store values like `score = 10`. Conditions (`if / else`) make choices. Loops (`for`, `while`) repeat actions without copying code. Functions group steps so you can call them anywhere. Algorithms are simply clear, ordered step-by-step plans.',
    analogy: 'Coding is like writing a recipe for a super fast kitchen robot that follows your instructions literally—every single comma matters!',
    mistake: 'Off-by-one errors happen often in loops because computer lists usually start counting at index 0, not 1.',
    facts: [
      'Variables store data (numbers, text, booleans)',
      'Conditionals control logic with if / else',
      'Loops repeat steps efficiently',
      'Always test edge cases like 0, empty text, or negative numbers',
    ],
  },
  {
    keys: ['ph ', 'acid', 'base', 'neutral', 'litmus'],
    title: 'Acids, Bases & the pH Scale',
    subject: 'Chemistry',
    simple: 'The pH scale runs from 0 to 14: below 7 is acidic, 7 is neutral (pure water), and above 7 is basic (alkaline).',
    detail: 'Acids donate H⁺ ions (e.g., lemon juice pH ~2, vinegar pH ~3) and turn blue litmus paper red. Bases accept H⁺ ions or release OH⁻ (e.g., soap pH ~9–10) and turn red litmus blue. Mixing an acid and a base causes neutralization → salt + water.',
    analogy: 'Picture a tug-of-war line numbered 0 to 14: neutral water sits right in the middle at 7!',
    mistake: 'pH is logarithmic—a drop from pH 5 to pH 4 is 10× more acidic, not just 1 unit more!',
    facts: [
      'pH < 7: acidic (sour, blue→red litmus)',
      'pH = 7: neutral (pure water)',
      'pH > 7: basic (bitter/soapy, red→blue litmus)',
      'Acid + Base → Salt + Water',
    ],
  },
  {
    keys: ['mitosis', 'meiosis', 'heart', 'circulatory', 'ecosystem', 'food web', 'digestive', 'neuron', 'biology'],
    title: 'Core Biology Systems',
    subject: 'Biology',
    simple: 'Biology explores how living things grow, repair, share energy, and stay in balance inside their environments.',
    detail: 'Mitosis produces 2 identical body cells for growth/repair; meiosis produces 4 diverse sex cells (gametes) with half the chromosomes. The human heart has 4 chambers (2 atria, 2 ventricles) pumping oxygen-rich blood through arteries and returning low-oxygen blood through veins. In ecosystems, energy flows from producers → consumers → decomposers.',
    analogy: 'Think of mitosis like photocopying a notebook page identically, while meiosis shuffles two decks of cards to make unique combinations!',
    mistake: 'Arteries carry blood AWAY from the heart (think A = Away), not always oxygen-rich blood—the pulmonary artery carries deoxygenated blood to the lungs!',
    facts: [
      'Mitosis → 2 identical diploid cells',
      'Meiosis → 4 unique haploid cells',
      'Human heart has 4 chambers',
      'Only ~10% of energy passes up each food web level',
    ],
    quiz: {
      q: 'Which type of cell division produces 2 genetically identical daughter cells?',
      opts: ['Meiosis', 'Mitosis', 'Osmosis', 'Photosynthesis'],
      ans: 1,
      why: 'Mitosis creates 2 identical body cells for growth and repair.',
    },
  },
  {
    keys: ['binary search', 'linear search', 'big-o', 'big o', 'stack', 'queue', 'linked list', 'sorting', 'recursion', 'computer science'],
    title: 'Algorithms & Data Structures',
    subject: 'Computer Science',
    simple: 'Algorithms are smart recipes for solving problems fast, and data structures are how computers organize information neatly.',
    detail: 'Linear search checks every item one by one (O(n)). Binary search repeatedly splits a SORTED list in half (O(log n))—searching 1,000,000 sorted items takes at most 20 steps! Stacks are LIFO (Last-In, First-Out, like browser back history); queues are FIFO (First-In, First-Out, like a ticket line). Big-O measures how runtime grows with input size.',
    analogy: 'Finding a name in a sorted phone book by opening the middle each time is binary search—way faster than reading from page 1!',
    mistake: 'Binary search ONLY works when the list is already sorted!',
    facts: [
      'Binary search complexity: O(log n)',
      'Linear search complexity: O(n)',
      'Stack = LIFO · Queue = FIFO',
      'Recursion needs a base case to avoid infinite loops',
    ],
    quiz: {
      q: 'What is the time complexity of binary search on a sorted list of size n?',
      opts: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
      ans: 1,
      why: 'Halving the search range each step gives logarithmic O(log n) time.',
    },
  },
  {
    keys: ['black hole', 'light-year', 'light year', 'moon phase', 'galaxy', 'supernova', 'nebula', 'astronomy', 'constellation', 'orbit'],
    title: 'Astronomy & Deep Space',
    subject: 'Astronomy',
    simple: 'Astronomy studies everything beyond Earth—stars, planets, galaxies, black holes, and how the universe evolves.',
    detail: 'A light-year is a unit of DISTANCE (~9.46 trillion km)—how far light travels in one year. Moon phases happen because we see different lit portions as the Moon orbits Earth every ~29.5 days (NOT Earth’s shadow!). Black holes form when massive stars collapse so tightly that gravity traps even light past the event horizon.',
    analogy: 'Think of a light-year like saying “a 2-hour drive”—it uses time words to describe a giant distance!',
    mistake: 'A light-year measures distance, NOT time. And Moon phases are caused by viewing angle, NOT Earth’s shadow (that’s a lunar eclipse).',
    facts: [
      '1 light-year ≈ 9.46 trillion km',
      'Our galaxy is the Milky Way (spiral)',
      'Moon cycle (new to new): ~29.5 days',
      'Black hole boundary: the event horizon',
    ],
    quiz: {
      q: 'What does a light-year measure?',
      opts: ['Time', 'Brightness', 'Distance', 'Star mass'],
      ans: 2,
      why: 'A light-year is the distance light travels in one Earth year (~9.46 trillion km).',
    },
  },
  {
    keys: ['supply', 'demand', 'inflation', 'gdp', 'opportunity cost', 'economics', 'market', 'scarcity', 'budget'],
    title: 'Economics Foundations',
    subject: 'Economics',
    simple: 'Economics explains how people, families, and countries make smart choices when resources (time and money) are limited.',
    detail: 'Supply is how much producers offer; demand is how much buyers want. When demand rises above supply, prices tend to climb until reaching equilibrium. Opportunity cost is the value of the next best choice you gave up. GDP (Gross Domestic Product) measures total goods/services produced in a country; inflation is the general rise in prices over time.',
    analogy: 'When a brand-new game console sells out right before holidays, high demand + low supply drives prices up—just like auction bidding!',
    mistake: 'Inflation doesn’t mean goods become better—it means each unit of money buys slightly less than before.',
    facts: [
      'Equilibrium: Supply = Demand',
      'Opportunity cost = best alternative given up',
      'GDP tracks total national output',
      'Compound interest earns interest on prior interest',
    ],
    quiz: {
      q: 'What is the value of the next best alternative you give up when making a choice?',
      opts: ['Inflation', 'GDP', 'Opportunity cost', 'Equilibrium'],
      ans: 2,
      why: 'Opportunity cost is the trade-off value of your next best option.',
    },
  },
  {
    keys: ['democracy', 'constitution', 'branches of government', 'parliament', 'fundamental rights', 'civics', 'rule of law', 'citizen', 'judiciary'],
    title: 'Civics & Democracy',
    subject: 'Civics',
    simple: 'Civics teaches how governments work, what rights protect every citizen, and how communities stay fair and safe.',
    detail: 'Most democracies separate power across 3 branches: Legislative (makes laws), Executive (carries out laws), and Judicial (interprets laws and resolves disputes). Checks and balances prevent any single branch from becoming too powerful. Rule of law means everyone—including leaders—follows the same constitution and laws.',
    analogy: 'Think of the 3 branches like a sports game: Legislature writes the rulebook, Executive runs the match, and Judiciary acts as the fair referee!',
    mistake: 'Voting isn’t the only part of democracy—free speech, fair courts, active community participation, and equal rights all matter too.',
    facts: [
      'Legislative = makes laws',
      'Executive = enforces laws',
      'Judiciary = interprets laws',
      'Rule of law applies equally to every person',
    ],
    quiz: {
      q: 'Which branch of government interprets laws and checks if they follow the constitution?',
      opts: ['Executive', 'Legislative', 'Judicial', 'Local council'],
      ans: 2,
      why: 'The Judicial branch (courts) interprets laws and protects constitutional rights.',
    },
  },
  {
    keys: ['primary color', 'complementary color', 'major scale', 'chord', 'rhythm', 'tempo', 'art', 'music', 'warm color', 'cool color'],
    title: 'Art & Music Essentials',
    subject: 'Art & Music',
    simple: 'Art uses color, line, shape, and contrast to express feelings; music combines rhythm, melody, and harmony to tell stories in sound.',
    detail: 'Color wheel: Primary colors (Red, Yellow, Blue in paint) mix into Secondary colors (Orange, Green, Purple). Complementary colors sit opposite each other (e.g., Blue & Orange) for bold contrast! Warm colors (red/orange/yellow) feel energetic; cool colors (blue/green/violet) feel calm. In music, a Major scale follows the step pattern W–W–H–W–W–W–H (whole/half steps) and sounds bright.',
    analogy: 'Complementary colors are like duet singers—sitting opposite on the wheel makes both pop brighter when placed side by side!',
    mistake: 'Paint mixing (subtractive RYB) differs from screen light mixing (additive RGB, where red + green light makes yellow!).',
    facts: [
      'Opposite wheel colors create high contrast',
      'Major scale pattern: W-W-H-W-W-W-H',
      'Tempo = speed of the beat (BPM)',
      'Rule of thirds helps balance visual compositions',
    ],
    quiz: {
      q: 'Which color is complementary to blue on the traditional color wheel?',
      opts: ['Green', 'Purple', 'Orange', 'Pink'],
      ans: 2,
      why: 'Orange sits directly opposite blue, creating strong visual contrast.',
    },
  },
  {
    keys: ['logic puzzle', 'riddle', 'deduction', 'syllogism', 'pattern', 'fibonacci', 'logic'],
    title: 'Logic & Critical Thinking',
    subject: 'Logic & Puzzles',
    simple: 'Logic trains your brain to spot hidden patterns, test clues carefully, and avoid jumping to sneaky wrong conclusions!',
    detail: 'Try this classic puzzle: **Three boxes** are labeled *Apples*, *Oranges*, and *Mixed*—and **every single label is wrong**. You may pick just ONE fruit from ONE box to label all three accurately. Which box do you pick from? Answer: Pick from **Mixed**! Since its label is wrong, it holds only Apples OR only Oranges—once you know that, the remaining two labels lock right into place!',
    analogy: 'Solving logic puzzles is like being a detective—eliminate impossible suspects until only the true answer remains.',
    mistake: 'Watch out for assuming a pattern stays true forever—always test your rule on EVERY clue given.',
    facts: [
      'Process of elimination narrows choices fast',
      'Fibonacci sequence: 1, 1, 2, 3, 5, 8, 13…',
      'Counterexamples instantly disprove false claims',
      'Draw a small grid or diagram for multi-clue puzzles',
    ],
    quiz: {
      q: 'What comes next in the Fibonacci sequence: 1, 1, 2, 3, 5, 8, 13, __?',
      opts: ['18', '20', '21', '26'],
      ans: 2,
      why: 'Each term is the sum of the two before it: 8 + 13 = 21.',
    },
  },
  {
    keys: ['spanish', 'french', 'german', 'japanese', 'hindi', 'vocabulary', 'world language', 'greeting', 'translate'],
    title: 'World Languages Starter Pack',
    subject: 'World Languages',
    simple: 'Learning a new language unlocks new friendships, cultures, and brain superpowers—just 10 minutes a day builds huge momentum!',
    detail: '**Quick Survival Phrases:**\n• **Spanish:** Hola (Hello) · Gracias (Thank you) · ¿Cómo estás? (How are you?) · Por favor (Please)\n• **French:** Bonjour (Hello) · Merci (Thank you) · Comment ça va? (How are you?) · S’il vous plaît (Please)\n• **Japanese:** こんにちは Konnichiwa (Hello) · ありがとう Arigatou (Thanks)\n• **German:** Hallo (Hello) · Danke (Thank you)',
    analogy: 'Think of vocabulary like Lego bricks—you only need 100 core words + phrases to start building real conversations!',
    mistake: 'Don’t wait until your grammar is perfect to speak—short real practice beats passive reading every time.',
    facts: [
      'Spaced repetition locks vocab into long-term memory',
      'Learn phrases in context, not isolated word lists',
      'Shadowing (repeating audio aloud) boosts pronunciation',
      'Label 5 everyday items in your room in the target language',
    ],
    quiz: {
      q: 'What does "Merci" mean in French?',
      opts: ['Goodbye', 'Please', 'Thank you', 'Good morning'],
      ans: 2,
      why: '"Merci" means "Thank you" in French.',
    },
  },
];

// Safe recursive-descent arithmetic parser (zero eval / zero Function constructor)
function safeEvalArithmetic(expr: string): number | null {
  const s = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');
  if (!s || s.length > 100 || !/\d/.test(s)) return null;
  if (!/^[0-9+\-*/().^a-zA-Z]+$/.test(s)) return null;

  let pos = 0;
  const parseExpr = (): number => {
    let val = parseTerm();
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };
  const parseTerm = (): number => {
    let val = parsePow();
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const rhs = parsePow();
      if (op === '/') {
        if (rhs === 0) throw new Error('div0');
        val /= rhs;
      } else {
        val *= rhs;
      }
    }
    return val;
  };
  const parsePow = (): number => {
    const base = parseUnary();
    if (pos < s.length && s[pos] === '^') {
      pos++;
      return Math.pow(base, parsePow());
    }
    return base;
  };
  const parseUnary = (): number => {
    if (s[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (s[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  };
  const parsePrimary = (): number => {
    if (s[pos] === '(') {
      pos++;
      const val = parseExpr();
      if (s[pos] !== ')') throw new Error('paren');
      pos++;
      return val;
    }
    if (s.slice(pos, pos + 4).toLowerCase() === 'sqrt' && s[pos + 4] === '(') {
      pos += 5;
      const val = parseExpr();
      if (s[pos] !== ')' || val < 0) throw new Error('sqrt');
      pos++;
      return Math.sqrt(val);
    }
    const start = pos;
    while (pos < s.length && /[0-9.]/.test(s[pos])) pos++;
    if (start === pos) throw new Error('num');
    const n = Number(s.slice(start, pos));
    if (!Number.isFinite(n)) throw new Error('nan');
    return n;
  };

  try {
    const val = parseExpr();
    if (pos !== s.length || !Number.isFinite(val)) return null;
    return Math.round(val * 1_000_000) / 1_000_000;
  } catch {
    return null;
  }
}

function trySolveMath(text: string): string | null {
  const t = text.trim();

  // Percentage: "25% of 160"
  const pctMatch = t.match(/(-?\d+(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const p = Number(pctMatch[1]);
    const whole = Number(pctMatch[2]);
    const ans = Math.round((p / 100) * whole * 10000) / 10000;
    return `Here’s the step-by-step for **${p}% of ${whole}** 😊\n\n1. Turn ${p}% into a decimal: ${p} ÷ 100 = **${p / 100}**\n2. Multiply by ${whole}: ${p / 100} × ${whole} = **${ans}**\n\nSo the answer is **${ans}**! Want to try another one?`;
  }

  // Average: "average of 10, 20, 30"
  const avgMatch = t.match(/(?:average|mean)\s+(?:of\s+)?([\d.,\s-]+)/i);
  if (avgMatch) {
    const nums = avgMatch[1]
      .split(/[,\s]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    if (nums.length >= 2) {
      const sum = nums.reduce((a, b) => a + b, 0);
      const mean = Math.round((sum / nums.length) * 10000) / 10000;
      return `Let’s find the **average** of ${nums.join(', ')}:\n\n1. Add them up: ${sum}\n2. Divide by how many numbers there are (${nums.length}): ${sum} ÷ ${nums.length} = **${mean}**\n\nNice and easy!`;
    }
  }

  // Linear equation: "2x + 5 = 17" or "3x - 4 = 11" or "x + 7 = 15"
  const linMatch = t
    .replace(/\s+/g, '')
    .replace(/−/g, '-')
    .match(/([+-]?\d*(?:\.\d+)?)([a-z])([+-]\d+(?:\.\d+)?)?=([+-]?\d+(?:\.\d+)?)/i);
  if (linMatch && /^[a-z]$/i.test(linMatch[2])) {
    const coefRaw = linMatch[1];
    const variable = linMatch[2];
    const coef = coefRaw === '' || coefRaw === '+' ? 1 : coefRaw === '-' ? -1 : Number(coefRaw);
    const b = linMatch[3] ? Number(linMatch[3]) : 0;
    const rhs = Number(linMatch[4]);
    if (Number.isFinite(coef) && coef !== 0 && Number.isFinite(b) && Number.isFinite(rhs)) {
      const step1 = Math.round((rhs - b) * 10000) / 10000;
      const xVal = Math.round((step1 / coef) * 10000) / 10000;
      const bText = b > 0 ? `Subtract ${b} from both sides` : b < 0 ? `Add ${Math.abs(b)} to both sides` : 'Keep terms grouped';
      return [
        `Let’s solve **${linMatch[0]}** together step by step!`,
        '',
        b !== 0 ? `1. ${bText}: ${coef}${variable} = ${rhs} ${b > 0 ? '-' : '+'} ${Math.abs(b)} = **${step1}**` : `1. Start with: ${coef}${variable} = ${rhs}`,
        coef !== 1 ? `2. Divide both sides by ${coef}: ${variable} = ${step1} ÷ ${coef} = **${xVal}**` : `2. So **${variable} = ${xVal}**`,
        `3. Quick check: ${coef}(${xVal}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = **${Math.round((coef * xVal + b) * 1000) / 1000}** ✓`,
        '',
        `Want to try a similar equation next?`,
      ].join('\n');
    }
  }

  // Unit conversion: "convert 100 cm to m" or "30 c to f"
  const convMatch = t.match(/(?:convert\s+)?(-?\d+(?:\.\d+)?)\s*(cm|m|km|in|ft|mi|g|kg|lb|c|f|k|celsius|fahrenheit)\s+(?:to|in)\s+(cm|m|km|in|ft|mi|g|kg|lb|c|f|k|celsius|fahrenheit)/i);
  if (convMatch) {
    const val = Number(convMatch[1]);
    const from = convMatch[2].toLowerCase().replace('celsius', 'c').replace('fahrenheit', 'f');
    const to = convMatch[3].toLowerCase().replace('celsius', 'c').replace('fahrenheit', 'f');
    const toMeters: Record<string, number> = { cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, mi: 1609.344 };
    const toGrams: Record<string, number> = { g: 1, kg: 1000, lb: 453.592 };
    let res: number | null = null;
    if (from in toMeters && to in toMeters) res = (val * toMeters[from]) / toMeters[to];
    else if (from in toGrams && to in toGrams) res = (val * toGrams[from]) / toGrams[to];
    else if (from === 'c' && to === 'f') res = (val * 9) / 5 + 32;
    else if (from === 'f' && to === 'c') res = ((val - 32) * 5) / 9;
    else if (from === 'c' && to === 'k') res = val + 273.15;
    else if (from === 'k' && to === 'c') res = val - 273.15;
    if (res !== null) {
      const rounded = Math.round(res * 10000) / 10000;
      return `Easy conversion! **${val} ${from.toUpperCase()} = ${rounded} ${to.toUpperCase()}** ✅`;
    }
  }

  // Speed / Distance / Time: "distance 120 km time 2 h" or "speed 60 km/h time 3 h"
  const sdtMatch = t.match(/distance\s*(?:=|is)?\s*(\d+(?:\.\d+)?)\s*([a-z]+)?\s*(?:,|and)?\s*time\s*(?:=|is)?\s*(\d+(?:\.\d+)?)\s*([a-z]+)?/i);
  if (sdtMatch) {
    const d = Number(sdtMatch[1]);
    const tm = Number(sdtMatch[3]);
    if (Number.isFinite(d) && Number.isFinite(tm) && tm > 0) {
      const speed = Math.round((d / tm) * 1000) / 1000;
      return `Let’s find the **speed**:\n\n• Formula: **Speed = Distance ÷ Time**\n• Plug in values: ${d} ÷ ${tm} = **${speed}${sdtMatch[2] && sdtMatch[4] ? ` ${sdtMatch[2]}/${sdtMatch[4]}` : ''}** ✅`;
    }
  }

  // Area & perimeter of rectangle: "area of rectangle 8 by 5" / "perimeter of rectangle length 8 width 5"
  const rectMatch = t.match(/(area|perimeter)\s+of\s+(?:a\s+)?rectangle\s+(?:with\s+)?(?:length\s+)?(\d+(?:\.\d+)?)\s*(?:by|x|×|and|,|\s+width\s+)\s*(\d+(?:\.\d+)?)/i);
  if (rectMatch) {
    const kind = rectMatch[1].toLowerCase();
    const l = Number(rectMatch[2]);
    const w = Number(rectMatch[3]);
    if (kind === 'area') {
      return `**Area of a Rectangle**\n\n• Formula: Area = Length × Width\n• Calculation: ${l} × ${w} = **${Math.round(l * w * 1000) / 1000}** square units ✅`;
    }
    return `**Perimeter of a Rectangle**\n\n• Formula: Perimeter = 2 × (Length + Width)\n• Calculation: 2 × (${l} + ${w}) = **${Math.round(2 * (l + w) * 1000) / 1000}** units ✅`;
  }

  // Circle area / circumference: "area of circle radius 7"
  const circleMatch = t.match(/(area|circumference)\s+of\s+(?:a\s+)?circle\s+(?:with\s+)?radius\s*(?:=|is)?\s*(\d+(?:\.\d+)?)/i);
  if (circleMatch) {
    const kind = circleMatch[1].toLowerCase();
    const r = Number(circleMatch[2]);
    if (kind === 'area') {
      const a = Math.round(Math.PI * r * r * 100) / 100;
      return `**Area of a Circle** (r = ${r})\n\n• Formula: A = π r²\n• Calculation: π × ${r}² ≈ **${a}** square units ✅`;
    }
    const c = Math.round(2 * Math.PI * r * 100) / 100;
    return `**Circumference of a Circle** (r = ${r})\n\n• Formula: C = 2πr\n• Calculation: 2 × π × ${r} ≈ **${c}** units ✅`;
  }

  // Simple quadratic: "x^2 - 5x + 6 = 0"
  const quadMatch = t
    .replace(/\s+/g, '')
    .replace(/²/g, '^2')
    .replace(/−/g, '-')
    .match(/([+-]?\d*)x\^2([+-]\d+)x([+-]\d+)=0/i);
  if (quadMatch) {
    const a = quadMatch[1] === '' || quadMatch[1] === '+' ? 1 : quadMatch[1] === '-' ? -1 : Number(quadMatch[1]);
    const b = Number(quadMatch[2]);
    const c = Number(quadMatch[3]);
    const disc = b * b - 4 * a * c;
    if (Number.isFinite(a) && a !== 0 && Number.isFinite(disc)) {
      if (disc < 0) {
        return `Using the quadratic formula on **${quadMatch[0]}**:\n\n• Discriminant Δ = b² − 4ac = ${b}² − 4(${a})(${c}) = **${disc}**\n• Since Δ < 0, there are **no real solutions** (only complex roots).`;
      }
      const r1 = Math.round(((-b + Math.sqrt(disc)) / (2 * a)) * 1000) / 1000;
      const r2 = Math.round(((-b - Math.sqrt(disc)) / (2 * a)) * 1000) / 1000;
      return [
        `Let’s solve **${quadMatch[0]}** using the quadratic formula:`,
        '',
        `1. Identify a = ${a}, b = ${b}, c = ${c}`,
        `2. Discriminant: Δ = (${b})² − 4(${a})(${c}) = **${disc}**`,
        `3. x = (−b ± √Δ) / (2a) = **${r1 === r2 ? r1 : `${r1} or ${r2}`}** ✅`,
      ].join('\n');
    }
  }

  // GCD & LCM: "gcd and lcm of 12 and 18" / "lcm of 4, 6"
  const gcdMatch = t.match(/\b(gcd|hcf|lcm)\b.*?\b(\d+)\s*(?:,|and|&|\s+)\s*(\d+)\b/i);
  if (gcdMatch) {
    const a0 = Math.abs(Math.trunc(Number(gcdMatch[2])));
    const b0 = Math.abs(Math.trunc(Number(gcdMatch[3])));
    if (a0 > 0 && b0 > 0 && a0 <= 1_000_000 && b0 <= 1_000_000) {
      const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
      const g = gcd(a0, b0);
      const l = (a0 / g) * b0;
      return `Let’s find **GCD & LCM** of **${a0}** and **${b0}**! 🧮\n\n• **GCD / HCF** (Greatest Common Divisor) = **${g}**\n• **LCM** (Least Common Multiple) = (${a0} × ${b0}) ÷ ${g} = **${l}**\n\nHandy rule: **GCD × LCM = a × b** (${g} × ${l} = ${g * l}) ✓`;
    }
  }

  // Factorial: "factorial of 6" or "6!"
  const factMatch = t.match(/factorial\s+(?:of\s+)?(\d+)|\b(\d+)!/i);
  if (factMatch) {
    const n = Number(factMatch[1] ?? factMatch[2]);
    if (Number.isInteger(n) && n >= 0 && n <= 20) {
      let res = 1;
      const chain: number[] = [];
      for (let i = n; i >= 1; i--) {
        res *= i;
        chain.push(i);
      }
      return `**Factorial of ${n} (${n}!)**\n\n• ${n === 0 ? '0! = 1 by definition' : `${chain.join(' × ')} = **${res.toLocaleString()}**`} ✅`;
    }
  }

  // Decimal ↔ Binary / Hex conversion
  const baseMatch = t.match(/(?:convert\s+)?(\d+)\s*(?:decimal|dec)?\s+(?:to|in)\s+(binary|bin|hex|hexadecimal)/i);
  if (baseMatch) {
    const dec = Number(baseMatch[1]);
    const target = baseMatch[2].toLowerCase();
    if (Number.isInteger(dec) && dec >= 0 && dec <= 1_000_000) {
      if (target.startsWith('bin')) {
        return `**Base Conversion (Decimal → Binary)**\n\n• **${dec}₁₀ = ${dec.toString(2)}₂** ✅\n• Quick tip: Divide by 2 repeatedly and read the remainders from bottom to top!`;
      }
      return `**Base Conversion (Decimal → Hexadecimal)**\n\n• **${dec}₁₀ = 0x${dec.toString(16).toUpperCase()}₁₆** ✅`;
    }
  }

  // Simple & Compound Interest: "compound interest on 1000 at 5% for 2 years"
  const intMatch = t.match(/(simple|compound)?\s*interest\s+(?:on|for|principal)?\s*(\d+(?:\.\d+)?)\s*(?:at|,)?\s*(\d+(?:\.\d+)?)\s*%?\s*(?:for|,)?\s*(\d+(?:\.\d+)?)\s*(?:year|yr|years)?/i);
  if (intMatch) {
    const kind = (intMatch[1] || 'simple').toLowerCase();
    const P = Number(intMatch[2]);
    const R = Number(intMatch[3]);
    const T = Number(intMatch[4]);
    if (P > 0 && R >= 0 && T > 0) {
      if (kind === 'compound') {
        const A = P * Math.pow(1 + R / 100, T);
        const CI = A - P;
        return `**Compound Interest** (P = ${P}, R = ${R}%, T = ${T} yrs)\n\n• Formula: A = P(1 + R/100)^T\n• Final Amount A = **${A.toFixed(2)}**\n• Compound Interest = A − P = **${CI.toFixed(2)}** ✅`;
      }
      const SI = (P * R * T) / 100;
      return `**Simple Interest** (P = ${P}, R = ${R}%, T = ${T} yrs)\n\n• Formula: SI = (P × R × T) ÷ 100\n• Simple Interest = **${SI.toFixed(2)}**\n• Total Amount = **${(P + SI).toFixed(2)}** ✅`;
    }
  }

  // Slope between 2 points: "slope between (1,2) and (3,6)"
  const slopeMatch = t.match(/slope.*?\((-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\).*?\((-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\)/i);
  if (slopeMatch) {
    const [x1, y1, x2, y2] = [slopeMatch[1], slopeMatch[2], slopeMatch[3], slopeMatch[4]].map(Number);
    if (x2 === x1) {
      return `Slope between (${x1}, ${y1}) and (${x2}, ${y2}) is **undefined** (vertical line, x = ${x1}).`;
    }
    const m = Math.round(((y2 - y1) / (x2 - x1)) * 10000) / 10000;
    return `**Slope Formula:** m = (y₂ − y₁) / (x₂ − x₁)\n\n• m = (${y2} − ${y1}) / (${x2} − ${x1}) = ${y2 - y1} / ${x2 - x1} = **${m}** ✅`;
  }

  // Triangle area: "area of triangle base 10 height 6"
  const triMatch = t.match(/area\s+of\s+(?:a\s+)?triangle\s+(?:with\s+)?(?:base\s+)?(\d+(?:\.\d+)?)\s*(?:by|x|×|and|,|\s+height\s+)\s*(\d+(?:\.\d+)?)/i);
  if (triMatch) {
    const b = Number(triMatch[1]);
    const h = Number(triMatch[2]);
    return `**Area of a Triangle**\n\n• Formula: A = ½ × base × height\n• Calculation: 0.5 × ${b} × ${h} = **${Math.round(0.5 * b * h * 1000) / 1000}** square units ✅`;
  }

  // Volume of cube or cylinder
  const cubeMatch = t.match(/volume\s+of\s+(?:a\s+)?cube\s+(?:with\s+)?(?:side\s+)?(\d+(?:\.\d+)?)/i);
  if (cubeMatch) {
    const s = Number(cubeMatch[1]);
    return `**Volume of a Cube** (side = ${s})\n\n• Formula: V = s³\n• Calculation: ${s}³ = **${Math.round(s * s * s * 1000) / 1000}** cubic units ✅`;
  }
  const cylMatch = t.match(/volume\s+of\s+(?:a\s+)?cylinder.*?radius\s*(?:=|is)?\s*(\d+(?:\.\d+)?).*?height\s*(?:=|is)?\s*(\d+(?:\.\d+)?)/i);
  if (cylMatch) {
    const r = Number(cylMatch[1]);
    const h = Number(cylMatch[2]);
    return `**Volume of a Cylinder** (r = ${r}, h = ${h})\n\n• Formula: V = π r² h\n• Calculation: π × ${r}² × ${h} ≈ **${(Math.PI * r * r * h).toFixed(2)}** cubic units ✅`;
  }

  // Exact trig values (sin/cos/tan of standard degree angles)
  const trigMatch = t.match(/\b(sin|cos|tan)\s*\(?\s*(0|30|45|60|90)\s*°?\s*\)?/i);
  if (trigMatch) {
    const fn = trigMatch[1].toLowerCase();
    const deg = trigMatch[2];
    const table: Record<string, Record<string, string>> = {
      sin: { '0': '0', '30': '1/2 (0.5)', '45': '√2/2 (≈0.707)', '60': '√3/2 (≈0.866)', '90': '1' },
      cos: { '0': '1', '30': '√3/2 (≈0.866)', '45': '√2/2 (≈0.707)', '60': '1/2 (0.5)', '90': '0' },
      tan: { '0': '0', '30': '1/√3 (≈0.577)', '45': '1', '60': '√3 (≈1.732)', '90': 'Undefined' },
    };
    return `Exact trig value: **${fn}(${deg}°) = ${table[fn][deg]}** ✅\n\nTip: Remember **SOH-CAH-TOA** for right triangles!`;
  }

  // Quick code snippet helpers
  if (/python.*loop|loop.*python/.test(t.toLowerCase())) {
    return 'Here’s a clean **Python loop** example:\n\n```python\n# Print squares from 1 to 5\nfor i in range(1, 6):\n    print(f"{i} squared is {i * i}")\n```\nTip: `range(1, 6)` stops just before `6`!';
  }
  if (/(javascript|js).*function|function.*(javascript|js)/.test(t.toLowerCase())) {
    return 'Here’s a clean **JavaScript function** example:\n\n```js\nfunction greet(name) {\n  return `Hello, ${name}! Ready to learn?`;\n}\nconsole.log(greet("Friend"));\n```';
  }
  if (/html.*(template|starter|boilerplate|basic)/.test(t.toLowerCase())) {
    return 'Here’s a simple **HTML5 starter**:\n\n```html\n<!DOCTYPE html>\n<html lang="en">\n  <head><meta charset="UTF-8"><title>My Page</title></head>\n  <body>\n    <h1>Hello World!</h1>\n  </body>\n</html>\n```';
  }

  // Plain arithmetic expression inside a question
  const exprMatch = t.match(/([0-9(][0-9+\-*/×÷−^().\s]*(?:\s*[+\-*/×÷−^]\s*[0-9(][0-9+\-*/×÷−^().\s]*)+|sqrt\s*\(\s*\d+(?:\.\d+)?\s*\))/i);
  if (exprMatch) {
    const ans = safeEvalArithmetic(exprMatch[1]);
    if (ans !== null) {
      return `Let’s calculate **${exprMatch[1].trim()}**!\n\nFollowing order of operations (BODMAS / PEMDAS), the result is **${ans}** ✅\n\nWant me to show how to check it or give a trickier one?`;
    }
  }

  return null;
}

function buildStudyPlan(subject: string, grade: string, prompt: string): string {
  const daysMatch = prompt.match(/(\d+)\s*-?\s*day/i);
  const days = Math.max(2, Math.min(7, daysMatch ? Number(daysMatch[1]) : 3));
  const lines = [
    `Awesome—here’s a super doable **${days}-day ${subject} study plan** for ${grade} 📅`,
    '',
  ];
  const focuses = [
    'Review core concepts & write a 1-page cheat sheet',
    'Practice 10–15 problems from easy → medium',
    'Fix weak spots + take a timed mini quiz',
    'Teach the toughest topic out loud to yourself',
    'Do a mixed revision sheet & check mistakes',
    'Flashcards sprint (20 min) + light rest',
    'Final calm review + good sleep before the test',
  ];
  for (let d = 1; d <= days; d++) {
    lines.push(`**Day ${d}:** 25 min focus → 5 min break → 20 min practice. Goal: *${focuses[(d - 1) % focuses.length]}*.`);
  }
  lines.push('', 'Tip: Add these blocks to your **Planner** tab so you stay right on track! Which topic feels hardest?');
  return lines.join('\n');
}

function buildEssayFeedback(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const avgLen = sentences.length ? Math.round(words.length / sentences.length) : words.length;
  return [
    `Nice effort sharing your writing! Here’s friendly feedback (${words.length} words, ${sentences.length} sentence${sentences.length === 1 ? '' : 's'}):`,
    '',
    '• **Strength:** Clear starting idea—keep your natural voice!',
    `• **Flow check:** Average sentence length is **${avgLen} words**. ${avgLen > 24 ? 'Try splitting a few long sentences for easier reading.' : avgLen < 8 ? 'Try linking short ideas together with words like "because", "however", or "therefore".' : 'Great balanced rhythm!'}`,
    '• **Upgrade idea:** Use the **PEEL** trick—*Point → Evidence → Explanation → Link back*—to make every paragraph shine.',
    '• **Quick polish:** Swap generic words ("good", "bad", "very") for vivid ones ("effective", "challenging", "remarkable").',
    '',
    'Paste a paragraph anytime and I can help sharpen it further!',
  ].join('\n');
}

const QUICK_TRANSLATIONS: Record<string, Record<string, string>> = {
  spanish: {
    hello: 'Hola',
    'hello friend': 'Hola amigo',
    'thank you': 'Gracias',
    'good morning': 'Buenos días',
    'good night': 'Buenas noches',
    'how are you': '¿Cómo estás?',
    please: 'Por favor',
    welcome: 'Bienvenido',
    yes: 'Sí',
    no: 'No',
    friend: 'Amigo',
  },
  french: {
    hello: 'Bonjour',
    'hello friend': 'Bonjour mon ami',
    'thank you': 'Merci',
    'good morning': 'Bonjour',
    'good night': 'Bonne nuit',
    'how are you': 'Comment allez-vous ?',
    please: 'S’il vous plaît',
    welcome: 'Bienvenue',
    yes: 'Oui',
    no: 'Non',
    friend: 'Ami',
  },
  hindi: {
    hello: 'नमस्ते (Namaste)',
    'hello friend': 'नमस्ते दोस्त (Namaste dost)',
    'thank you': 'धन्यवाद (Dhanyavaad)',
    'good morning': 'सुप्रभात (Suprabhat)',
    'good night': 'शुभ रात्रि (Shubh ratri)',
    'how are you': 'आप कैसे हैं? (Aap kaise hain?)',
    please: 'कृपया (Kripya)',
    welcome: 'स्वागत है (Swagat hai)',
    yes: 'हाँ (Haan)',
    no: 'नहीं (Nahi)',
    friend: 'दोस्त (Dost)',
  },
  german: {
    hello: 'Hallo',
    'hello friend': 'Hallo Freund',
    'thank you': 'Danke',
    'good morning': 'Guten Morgen',
    'good night': 'Gute Nacht',
    'how are you': 'Wie geht es dir?',
    please: 'Bitte',
    welcome: 'Willkommen',
    yes: 'Ja',
    no: 'Nein',
    friend: 'Freund',
  },
  japanese: {
    hello: 'こんにちは (Konnichiwa)',
    'hello friend': 'こんにちは、友達 (Konnichiwa, tomodachi)',
    'thank you': 'ありがとう (Arigatou)',
    'good morning': 'おはようございます (Ohayou gozaimasu)',
    'good night': 'おやすみなさい (Oyasuminasai)',
    'how are you': 'お元気ですか？ (Ogenki desu ka?)',
    please: 'お願いします (Onegaishimasu)',
    welcome: 'ようこそ (Youkoso)',
    yes: 'はい (Hai)',
    no: 'いいえ (Iie)',
    friend: '友達 (Tomodachi)',
  },
  tamil: {
    hello: 'வணக்கம் (Vanakkam)',
    'hello friend': 'வணக்கம் நண்பா (Vanakkam nanba)',
    'thank you': 'நன்றி (Nandri)',
    'good morning': 'காலை வணக்கம் (Kaalai vanakkam)',
    'good night': 'இனிய இரவு (Iniya iravu)',
    'how are you': 'எப்படி இருக்கீங்க? (Eppadi irukkeenga?)',
    please: 'தயவுசெய்து (Dayavuseydhu)',
    welcome: 'நல்வரவு (Nalvaravu)',
    yes: 'ஆமாம் (Aamaam)',
    no: 'இல்லை (Illai)',
    friend: 'நண்பன் (Nanban)',
  },
  telugu: {
    hello: 'నమస్కారం (Namaskaram)',
    'hello friend': 'నమస్కారం మిత్రమా (Namaskaram mitrama)',
    'thank you': 'ధన్యవాదాలు (Dhanyavaadalu)',
    'good morning': 'శుభోదయం (Shubhodayam)',
    'good night': 'శుభ రాత్రి (Shubha ratri)',
    'how are you': 'మీరు ఎలా ఉన్నారు? (Meeru ela unnaru?)',
    please: 'దయచేసి (Dayachesi)',
    welcome: 'స్వాగతం (Swagatam)',
    yes: 'అవును (Avunu)',
    no: 'కాదు (Kaadu)',
    friend: 'స్నేహితుడు (Snehitudu)',
  },
  kannada: {
    hello: 'ನಮಸ್ಕಾರ (Namaskara)',
    'hello friend': 'ನಮಸ್ಕಾರ ಗೆಳೆಯ (Namaskara geleya)',
    'thank you': 'ಧನ್ಯವಾದಗಳು (Dhanyavaadagalu)',
    'good morning': 'ಶುಭೋದಯ (Shubhodaya)',
    'good night': 'ಶುಭ ರಾತ್ರಿ (Shubha ratri)',
    'how are you': 'ಹೇಗಿದ್ದೀರಾ? (Hegiddira?)',
    please: 'ದಯವಿಟ್ಟು (Dayavittu)',
    welcome: 'ಸ್ವಾಗತ (Swagata)',
    yes: 'ಹೌದು (Haudu)',
    no: 'ಇಲ್ಲ (Illa)',
    friend: 'ಗೆಳೆಯ (Geleya)',
  },
  malayalam: {
    hello: 'നമസ്കാരം (Namaskaram)',
    'thank you': 'നന്ദി (Nandi)',
    'good morning': 'സുപ്രഭാതം (Suprabhatham)',
    'good night': 'ശുഭ രാത്രി (Shubha rathri)',
    'how are you': 'സുഖമാണോ? (Sukhamano?)',
    please: 'ദയവായി (Dayavayi)',
    welcome: 'സ്വാഗതം (Swagatham)',
    yes: 'അതെ (Athe)',
    no: 'അല്ല (Alla)',
    friend: 'സുഹൃത്ത് (Suhruth)',
  },
  bengali: {
    hello: 'নমস্কার (Nomoshkar)',
    'thank you': 'ধন্যবাদ (Dhonnobad)',
    'good morning': 'সুপ্রভাত (Suprobhat)',
    'good night': 'শুভ রাত্রি (Shubho ratri)',
    'how are you': 'কেমন আছেন? (Kemon achhen?)',
    please: 'দয়া করে (Doya kore)',
    welcome: 'স্বাগতম (Swagotom)',
    yes: 'হ্যাঁ (Hyan)',
    no: 'না (Na)',
    friend: 'বন্ধু (Bondhu)',
  },
  marathi: {
    hello: 'नमस्कार (Namaskar)',
    'thank you': 'धन्यवाद (Dhanyawad)',
    'good morning': 'सुप्रभात (Suprabhat)',
    'good night': 'शुभ रात्री (Shubha ratri)',
    'how are you': 'कसे आहात? (Kase ahat?)',
    please: 'कृपया (Kripaya)',
    welcome: 'स्वागत आहे (Swagat aahe)',
    yes: 'हो (Ho)',
    no: 'नाही (Nahi)',
    friend: 'मित्र (Mitra)',
  },
  gujarati: {
    hello: 'નમસ્તે (Namaste)',
    'thank you': 'આભાર (Aabhar)',
    'good morning': 'સુપ્રભાત (Suprabhat)',
    'good night': 'શુભ રાત્રિ (Shubh ratri)',
    'how are you': 'કેમ છો? (Kem cho?)',
    please: 'કૃપા કરીને (Krupa karine)',
    welcome: 'સ્વાગત છે (Swagat chhe)',
    yes: 'હા (Ha)',
    no: 'ના (Na)',
    friend: 'મિત્ર (Mitra)',
  },
  punjabi: {
    hello: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ (Sat Sri Akal)',
    'thank you': 'ਧੰਨਵਾਦ (Dhanwaad)',
    'good morning': 'ਸ਼ੁਭ ਸਵੇਰ (Shubh saver)',
    'good night': 'ਸ਼ੁਭ ਰਾਤ (Shubh raat)',
    'how are you': 'ਤੁਸੀਂ ਕਿਵੇਂ ਹੋ? (Tusi kiven ho?)',
    please: 'ਕਿਰਪਾ ਕਰਕੇ (Kirpa karke)',
    welcome: 'ਜੀ ਆਇਆਂ ਨੂੰ (Ji aayan nu)',
    yes: 'ਹਾਂਜੀ (Haanji)',
    no: 'ਨਹੀਂ (Nahin)',
    friend: 'ਦੋਸਤ (Dost)',
  },
  urdu: {
    hello: 'السلام علیکم / آداب (Assalam-o-Alaikum)',
    'thank you': 'شکریہ (Shukriya)',
    'good morning': 'صبح بخیر (Subah bakhair)',
    'good night': 'شب بخیر (Shab bakhair)',
    'how are you': 'آپ کیسے ہیں؟ (Aap kaise hain?)',
    please: 'براہ مہربانی (Barah-e-meherbani)',
    welcome: 'خوش آمدید (Khush aamdeed)',
    yes: 'جی ہاں (Ji haan)',
    no: 'نہیں (Nahin)',
    friend: 'دوست (Dost)',
  },
  hinglish: {
    hello: 'Namaste / Hey dost!',
    'thank you': 'Shukriya / Thanks yaar!',
    'good morning': 'Good morning, din shubh ho!',
    'good night': 'Shubh ratri, aaram se so jao!',
    'how are you': 'Aap kaise ho? Sab badhiya?',
    friend: 'Dost / Yaar',
  },
};

function buildFreeTranslation(text: string, outputLang: string): string {
  const target = (outputLang || 'Spanish').trim();
  const key = target.toLowerCase();
  const dict = QUICK_TRANSLATIONS[key] ?? QUICK_TRANSLATIONS.spanish;
  const cleaned = text.trim().replace(/^translate\s+/i, '').replace(/[.!?]+$/, '').trim();
  const normalized = cleaned.toLowerCase().replace(/[,!?.]/g, '').replace(/\s+/g, ' ');
  if (dict[normalized]) {
    return `**Translation (${target}):**\n\n"${cleaned}" → **${dict[normalized]}**\n\nNeed another phrase or sentence translated?`;
  }
  const wordByWord = cleaned
    .split(/\s+/)
    .map((w) => {
      const lw = w.toLowerCase().replace(/[^a-z]/g, '');
      return dict[lw] ? `**${dict[lw]}**` : w;
    })
    .join(' ');
  const hasAnyHit = Object.keys(dict).some((k) => normalized.includes(k));
  if (hasAnyHit) {
    return `**Quick ${target} Translation (Built-in Mode):**\n\n${wordByWord}\n\n*(Tip: Connect Gemini Free AI for full natural translations of long sentences!)*`;
  }
  return [
    `**Translation helper → ${target}:**`,
    '',
    `Source phrase: *"${cleaned.slice(0, 180)}"*`,
    `In Built-in Tutor Mode I know common greetings and everyday phrases (like *hello friend, thank you, good morning, please, how are you*).`,
    `Switch to **Gemini Free AI** (auto mode when configured) for full literary translation into **${target}**!`,
  ].join('\n');
}

function buildFreeSummary(text: string, length: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
  const words = cleaned.split(' ').filter(Boolean);
  const maxBullets = length === 'short' ? 2 : length === 'detailed' ? 5 : 3;
  const picked = sentences.slice(0, maxBullets);
  if (picked.length === 0) {
    return 'Paste a paragraph, lesson note, or article snippet and I’ll turn it into crisp bullet takeaways!';
  }
  return [
    `**Summary (${words.length} words → ${picked.length} key point${picked.length === 1 ? '' : 's'}):**`,
    '',
    ...picked.map((s) => `• ${s.trim()}`),
    '',
    length === 'detailed'
      ? `**Study Tip:** Turn each bullet above into a question to test yourself later!`
      : `Want a shorter TL;DR or flashcards from this text?`,
  ].join('\n');
}

function buildFreeCodeDebug(text: string): string {
  const issues: string[] = [];
  if (text.includes('=') && !text.includes('==') && /\bif\s*\([^)]*=[^=)]/.test(text)) {
    issues.push('Possible assignment `=` inside an `if (...)` condition—did you mean `===` or `==`?');
  }
  const openParens = (text.match(/\(/g) ?? []).length;
  const closeParens = (text.match(/\)/g) ?? []).length;
  if (openParens !== closeParens) {
    issues.push(`Unbalanced parentheses: found **${openParens}** ` + '`(' + ` and **${closeParens}** ` + '`)`.');
  }
  const openBraces = (text.match(/\{/g) ?? []).length;
  const closeBraces = (text.match(/\}/g) ?? []).length;
  if (openBraces !== closeBraces) {
    issues.push(`Unbalanced curly braces: found **${openBraces}** ` + '`{' + ` and **${closeBraces}** ` + '`}`.');
  }
  const openBrackets = (text.match(/\[/g) ?? []).length;
  const closeBrackets = (text.match(/\]/g) ?? []).length;
  if (openBrackets !== closeBrackets) {
    issues.push(`Unbalanced brackets: found **${openBrackets}** ` + '`[' + ` and **${closeBrackets}** ` + '`]`.');
  }
  if (/for\s*\([^)]*;\s*[^;]*;\s*\)/.test(text)) {
    issues.push('Your `for` loop has an empty increment section—double-check that the counter changes so it does not loop forever.');
  }
  if (issues.length === 0) {
    return [
      '**Code Check Looks Clean So Far!**',
      '',
      '• Parentheses, braces, and brackets look balanced.',
      '• **Debugging checklist:**',
      '  1. Print/log variable values right before the bug appears.',
      '  2. Test edge cases (`0`, empty string, negative numbers, last array item).',
      '  3. Trace the code line by line like a computer.',
      '',
      'Paste the exact error message too and I’ll help pinpoint it!',
    ].join('\n');
  }
  return [
    '**Code Debug Spot-Check:**',
    '',
    ...issues.map((i) => `• ${i}`),
    '',
    'Fix those first, re-run, and share the new output if anything still looks off!',
  ].join('\n');
}

function buildFreeDebate(topic: string): string {
  const clean = topic.trim().slice(0, 120) || 'this topic';
  return [
    `**Debate Lab: "${clean}"**`,
    '',
    '**Strong Arguments FOR:**',
    '• Highlights practical benefits, efficiency, or positive impact on students and society.',
    '• Encourages innovation, access, and learning new real-world skills.',
    '',
    '**Strong Arguments AGAINST:**',
    '• Raises valid questions about fairness, balance, cost, or over-reliance.',
    '• Reminds us to protect focus, well-being, and human judgment.',
    '',
    '**Your Turn:** Which side do you want to defend? Reply with one point and I’ll play devil’s advocate!',
  ].join('\n');
}

export function generateFreeTutorReply(params: {
  messages: TutorMessage[];
  grade: string;
  subject: string;
  persona: string;
  mode: string;
  length?: string;
  outputLang?: string;
}): string {
  const { messages, grade, subject, persona, mode, length = 'medium', outputLang = 'English' } = params;
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.text ?? '';
  const q = lastUser.toLowerCase().trim();

  // Check if user is answering a previous Quiz Me question in chat
  const prevAssistant = [...messages].reverse().find((m) => m.role === 'assistant')?.text ?? '';
  const quizGuess = q.match(/^([abcd])(?:[).\s]|$)/i);
  if (quizGuess && /reply with a, b, c, or d/i.test(prevAssistant)) {
    const pick = quizGuess[1].toUpperCase();
    const matchedConcept = CONCEPTS.find((c) => c.quiz && prevAssistant.includes(c.quiz.q));
    if (matchedConcept?.quiz) {
      const letters = ['A', 'B', 'C', 'D'];
      const correctLetter = letters[matchedConcept.quiz.ans];
      const right = pick === correctLetter;
      return `${right ? '🎉 Spot on!' : `Almost! The correct answer is **${correctLetter}**.`}\n\n${matchedConcept.quiz.why}\n\nWant another quick quiz question?`;
    }
  }

  // Dedicated mode handlers MUST run before generic greeting detection
  if (mode === 'translate') {
    return buildFreeTranslation(lastUser, outputLang);
  }
  if (mode === 'summarize') {
    return buildFreeSummary(lastUser, length);
  }
  if (mode === 'flashcards') {
    const cards = generateFreeFlashcards(subject, grade, lastUser.slice(0, 80) || subject, length === 'short' ? 3 : 5);
    return [
      `**Flashcards (${subject} — ${grade}):**`,
      '',
      ...cards.map((c, idx) => `**${idx + 1}. Q:** ${c.front}\n   **A:** ${c.back}${c.tip ? `\n   *Tip: ${c.tip}*` : ''}`),
    ].join('\n');
  }
  if (mode === 'code_debug') {
    return buildFreeCodeDebug(lastUser);
  }
  if (mode === 'debate') {
    return buildFreeDebate(lastUser);
  }
  if (mode === 'eli10') {
    const concept = CONCEPTS.find((c) => c.keys.some((k) => q.includes(k)));
    if (concept) {
      return `**${concept.title} (Explained Like You’re 10):**\n\n${concept.simple}\n\nThink of it like this: ${concept.analogy}\n\nPretty cool, right? Want a quick quiz on it?`;
    }
    return `Here’s **"${lastUser.slice(0, 90)}"** explained simply:\n\n1. Picture the everyday version first—skip big jargon words.\n2. Ask *what goes in*, *what happens*, and *what comes out*.\n3. Explain it in 1 sentence to a 10-year-old!\n\nTry sending a topic like *gravity*, *photosynthesis*, *atoms*, or *DNA* for an instant kid-friendly story!`;
  }

  // Greetings (English + Indian languages)
  if (/^(hi|hello|hey|yo|good morning|good afternoon|good evening|hii+|sup|hola|namaste|namaskar|vanakkam|namaskaram|sat sri akal|kem cho|nomoshkar)\b/.test(q) && q.length < 45) {
    const langLower = outputLang.toLowerCase();
    if (langLower === 'hindi') {
      return `नमस्ते दोस्त! बताओ आज ${subject} में या किसी भी सवाल में कैसे मदद करूँ?`;
    }
    if (langLower === 'hinglish') {
      return `Hey dost! Namaste. Batao aaj ${subject} mein kya samjhein ya kis cheez par baat karein?`;
    }
    if (langLower === 'tamil') {
      return `வணக்கம் நண்பா! இன்று ${subject} பற்றி என்ன கற்றுக்கொள்ளலாம்?`;
    }
    if (langLower === 'telugu') {
      return `నమస్కారం మిత్రమా! ఈరోజు ${subject} లో ఏమి నేర్చుకుందాం?`;
    }
    if (langLower === 'kannada') {
      return `ನಮಸ್ಕಾರ ಗೆಳೆಯ! ಇಂದು ${subject} ಬಗ್ಗೆ ಏನು ತಿಳಿದುಕೊಳ್ಳೋಣ?`;
    }
    if (langLower === 'malayalam') {
      return `നമസ്കാരം! ഇന്ന് ${subject} വിഷയത്തിൽ എന്ത് സഹായമാണ് വേണ്ടത്?`;
    }
    if (langLower === 'bengali') {
      return `নমস্কার বন্ধু! আজ ${subject} নিয়ে কী শিখবে বা আলোচনা করবে?`;
    }
    if (langLower === 'marathi') {
      return `नमस्कार मित्रा! आज ${subject} मध्ये काय शिकायचंय किंवा काय मदत हवी आहे?`;
    }
    if (langLower === 'gujarati') {
      return `નમસ્તે મિત્ર! આજે ${subject} માં શું શીખવું છે?`;
    }
    if (langLower === 'punjabi') {
      return `ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਦੋਸਤ! ਅੱਜ ${subject} ਵਿੱਚ ਕੀ ਸਿੱਖਣਾ ਹੈ?`;
    }
    if (langLower === 'urdu') {
      return `آداب دوست! آج ${subject} میں کس سوال یا موضوع پر بات کریں؟`;
    }
    const openers: Record<string, string[]> = {
      bestie: [
        `Heyy! Good to see you 😊 How's your day going so far?`,
        `Hey friend! I'm right here—what's on your mind today? Just wanna chat, brainstorm, or knock out some ${subject}?`,
        `Yo! Welcome back ✨ Got something fun to work on, or just hanging out for a bit?`,
      ],
      chill: [
        `Hey! Honestly glad you popped in. What's going on today?`,
        `Hiii! Grab a seat 😄 How's life treating you right now?`,
        `Hey you! What's the vibe today—chill chat, creative ideas, or tackling something tricky?`,
      ],
      coach: [
        `Hey there! Take a breath—we've got this. What's the one thing you'd feel great finishing today?`,
        `Welcome back! One step at a time, zero stress. What are we working on?`,
      ],
      storyteller: [
        `Hey adventurer! Ready to turn ${subject} into a story you won't forget? What should we jump into first?`,
      ],
      exam_pro: [
        `Hey champ! 🎯 Let's get you feeling super confident about ${subject}. Send me a question, or say "quiz me" to warm up!`,
      ],
      socratic: [
        `Hey thinker! Got a curious question today? Drop it here and we'll puzzle it out together.`,
      ],
      coder: [
        `Hey builder! 💻 Writing code, hunting a bug, or learning something new today?`,
      ],
    };
    const pool = openers[persona] ?? openers.bestie;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // How are you / small talk
  if (/\b(how are you|how r u|how's it going|what's up|wassup|hru)\b/.test(q)) {
    const replies = [
      `I'm doing really good, thanks for asking! Honestly just happy to hang out and help out. How are *you* feeling today?`,
      `Pretty great! Ready for whatever you throw at me—deep talks, math headaches, random ideas, you name it. What's going on with you?`,
      `All good over here! 😊 Tell me about your day—anything exciting or annoying happen?`,
    ];
    return replies[Math.floor(Math.random() * replies.length)];
  }

  // Who are you
  if (/\b(who are you|what is your name|your name|tell me about yourself)\b/.test(q)) {
    return `I'm **NEO**—your friendly study partner, creative buddy, and all-around hangout pal here in MADSSAPP 😊 You can chat with me like a real friend, ask homework stuff, brainstorm ideas, or hop over to the **Image** and **Video** tabs to create up to 3 custom artworks and 3 animated videos every day!`;
  }

  // Feelings: tired / stressed / sad / overwhelmed
  if (/\b(tired|exhausted|stressed|anxious|sad|down|overwhelmed|rough day|bad day|worried|scared)\b/.test(q)) {
    return `Hey, I'm really sorry you're feeling like that right now. That's genuinely heavy, and it's totally okay to take a breather. Drink a little water, drop your shoulders for a second, and tell me what's weighing on you—or we can just distract ourselves with something light or fun if you'd rather not talk about it. I'm right here.`;
  }

  // Feelings: happy / excited / good
  if (/\b(so happy|feeling great|feeling good|excited|best day|passed|aced|yay+|woohoo)\b/.test(q)) {
    return `Okay YES, love that energy! 🎉 Tell me everything—what happened? I wanna celebrate with you!`;
  }

  // Bored / joke
  if (/\b(bored|tell me a joke|make me laugh|funny joke|joke)\b/.test(q)) {
    const jokes = [
      `Why did the math book look so sad? Because it had way too many problems 😅 Want another one, or should we try a quick brain teaser?`,
      `Why don't scientists trust atoms? Because they literally make up everything! Okay, I'll see myself out 😂`,
      `What do you call a fake noodle? An impasta! 🍝 Still bored, or did that earn at least a tiny smirk?`,
      `Why did the scarecrow win an award? He was outstanding in his field! What kind of mood are you in—trivia, art idea, or a wild debate?`,
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  }

  // Compliments
  if (/\b(you're cool|you are cool|you're awesome|you are the best|love you|good job|smart|nice)\b/.test(q) && q.length < 45) {
    return `Aw, stop it—you just made my whole day! 😊 You're pretty awesome yourself. What should we get into next?`;
  }

  // Gratitude / Bye
  if (/^(thanks|thank you|thx|ty|appreciate it|bye|goodbye|see ya|cya|good night|gn)\b/.test(q) && q.length < 40) {
    if (/bye|goodbye|see ya|cya|good night|gn/.test(q)) {
      return `Catch you later! Take good care of yourself, get some rest, and swing by anytime you wanna chat or create something cool 👋✨`;
    }
    return `Anytime! Really happy I could help—you've got this! Holler whenever you need me again 🙌`;
  }

  // Quiz Me mode or explicit quiz prompt
  if (mode === 'quiz_me' || /\bquiz me\b|\bpractice question\b|\btrivia\b/.test(q)) {
    const quizPool = CONCEPTS.filter((c) => c.quiz);
    const subjMatch = quizPool.filter((c) => c.subject.toLowerCase() === subject.toLowerCase());
    const pool = subjMatch.length > 0 ? subjMatch : quizPool;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked?.quiz) {
      const letters = ['A', 'B', 'C', 'D'];
      return [
        `Ooh alright, let's test your brain with a quick **${picked.subject}** one! 🧠`,
        '',
        `**${picked.quiz.q}**`,
        ...picked.quiz.opts.map((o, i) => `${letters[i]}) ${o}`),
        '',
        'Reply with A, B, C, or D—let’s see what you’ve got!',
      ].join('\n');
    }
  }

  // Study plan mode / request
  if (mode === 'plan' || /study plan|revision plan|timetable|schedule|prepare for/i.test(q)) {
    return buildStudyPlan(subject, grade, lastUser);
  }

  // Essay mode with longer text
  if (mode === 'essay' || (/essay|paragraph|proofread|improve my writing/i.test(q) && lastUser.length > 80)) {
    return buildEssayFeedback(lastUser);
  }

  // Exact math solver & unit converter
  const mathReply = trySolveMath(lastUser);
  if (mathReply) return mathReply;

  // Concept explainer (also supports follow-ups referencing previous message)
  const searchText = /simpler|example|summarize|key points/.test(q) && prevAssistant
    ? `${q} ${prevAssistant.toLowerCase()}`
    : q;
  const concept = CONCEPTS.find((c) => c.keys.some((k) => searchText.includes(k)));
  if (concept) {
    if (q.includes('simpler') || mode === 'explain5') {
      return `Gotcha—let's make **${concept.title}** super simple:\n\n${concept.simple}\n\n${concept.analogy}\n\nMake way more sense now?`;
    }
    if (q.includes('example')) {
      return `Here’s a fun real-life way to picture **${concept.title}**:\n\n${concept.analogy}\n\nQuick heads-up though—lots of people trip over this: *${concept.mistake}*`;
    }
    if (q.includes('summarize') || q.includes('key points')) {
      return `Here's the quick cheat-sheet for **${concept.title}**:\n\n${concept.facts.slice(0, 4).map((f) => `• ${f}`).join('\n')}\n\nWanna try a quick quiz on it, or keep exploring?`;
    }
    if (mode === 'hint') {
      return `I won't spoil it—here's a friendly nudge on **${concept.title}**:\n\n• Start with this clue: *${concept.facts[0]}*\n• Watch out for: *${concept.mistake}*\n\nTry putting it in your own words and I'll let you know how close you are!`;
    }
    return [
      `Ooh, good question—let's unpack **${concept.title}** (${concept.subject})!`,
      '',
      concept.detail,
      '',
      `💡 **Easy way to picture it:** ${concept.analogy}`,
      `⚠️ **Easy trap to avoid:** ${concept.mistake}`,
      '',
      `Quick facts worth keeping in your back pocket:\n${concept.facts.map((f) => `• ${f}`).join('\n')}`,
      '',
      `Want me to explain it even simpler or quiz you on it?`,
    ].join('\n');
  }

  // Friendly, natural human-feeling fallback
  const cleanTopic = lastUser.slice(0, 90);
  if (mode === 'hint') {
    return `Let’s untangle **"${cleanTopic}"** together—no rush:\n\n1. Pick out the **key words or numbers** you already know.\n2. Ask yourself: *What is this actually trying to figure out?*\n3. Take a rough first guess (even a messy one counts!).\n\nSend me your try and I'll walk through the rest with you 😊`;
  }
  const warmFallbacks = [
    `Ooh, interesting thought about **"${cleanTopic}"**! I'm in offline hangout mode right now, so I'm sharpest with quick chat, jokes, math like \`2x + 5 = 17\`, unit conversions, science/history/coding explainers, study plans, and quizzes. Tell me a bit more about what you're going for—or hop into the **Image** or **Video** tab to make something visual!`,
    `Hear you on **"${cleanTopic}"**! Right now I'm answering with my built-in brain (zero internet needed), which rocks at math, core school topics, study plans, writing tips, and casual chats. Want to break that down into a keyword, solve an equation, or try a fun "Quiz me"?`,
  ];
  return warmFallbacks[Math.floor(Math.random() * warmFallbacks.length)];
}

export function generateFreeFlashcards(subject: string, grade: string, topic: string, count = 6): TutorFlashcard[] {
  const q = `${topic} ${subject}`.toLowerCase();
  const concept = CONCEPTS.find((c) => c.keys.some((k) => q.includes(k)));
  const cards: TutorFlashcard[] = [];
  if (concept) {
    cards.push(
      {
        id: `fc_${Date.now()}_0`,
        front: `What is ${concept.title} in simple words?`,
        back: concept.simple,
        tip: concept.analogy,
      },
      {
        id: `fc_${Date.now()}_1`,
        front: `Explain the core rule/process behind ${concept.title}`,
        back: concept.detail,
        tip: 'Say it out loud in 2 short sentences!',
      },
      {
        id: `fc_${Date.now()}_2`,
        front: `Common mistake to avoid with ${concept.title}?`,
        back: concept.mistake,
        tip: 'Circle this warning before your test!',
      }
    );
    concept.facts.forEach((fact, i) => {
      if (cards.length < count) {
        cards.push({
          id: `fc_${Date.now()}_f${i}`,
          front: `Key Fact #${i + 1}: ${concept.title}`,
          back: fact,
          tip: `Links to ${concept.subject} (${grade})`,
        });
      }
    });
  }

  const fillers: TutorFlashcard[] = [
    {
      id: `fc_${Date.now()}_g1`,
      front: `Define "${topic}" in your own words`,
      back: `Focus on what ${topic} is, why it matters in ${subject}, and 1 clear example.`,
      tip: 'If you can teach it simply, you know it!',
    },
    {
      id: `fc_${Date.now()}_g2`,
      front: `What are 2 real-life uses of ${topic}?`,
      back: `Think about where you see ${topic} at home, in school, or in nature.`,
      tip: 'Real examples make memory 2× stronger.',
    },
    {
      id: `fc_${Date.now()}_g3`,
      front: `Key question teachers ask about ${topic}`,
      back: `Compare "${topic}" with a related idea from your ${subject} notes.`,
      tip: 'Comparison questions show deep understanding.',
    },
    {
      id: `fc_${Date.now()}_g4`,
      front: `Quick memory hook for ${topic}`,
      back: `Create a 3-word acronym or mini-story linking the main terms of ${topic}.`,
      tip: 'Silly stories stick fastest!',
    },
    {
      id: `fc_${Date.now()}_g5`,
      front: `Common mistake in ${topic} problems`,
      back: `Double-check units, definitions, and what the question actually asks.`,
      tip: 'Slow down on the final line of every answer.',
    },
    {
      id: `fc_${Date.now()}_g6`,
      front: `Explain ${topic} for ${grade} revision`,
      back: `Summarize the idea, write one formula/rule, and solve one practice example.`,
      tip: 'Review again tomorrow for long-term memory.',
    },
  ];

  for (const f of fillers) {
    if (cards.length >= count) break;
    cards.push(f);
  }
  return cards.slice(0, count);
}

function normStem(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function makeShuffledOptions(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = [correct];
  for (const d of distractors) {
    if (unique.length >= 4) break;
    if (d && !unique.includes(d)) unique.push(d);
  }
  while (unique.length < 4) unique.push(`${correct} (${unique.length + 1})`);
  const shuffled = [...unique].sort(() => Math.random() - 0.5);
  return { options: shuffled, correctIndex: shuffled.indexOf(correct) };
}

const EXTRA_FREE_QUESTIONS: Array<{ subject: string; q: string; opts: string[]; ans: number; why: string }> = [
  { subject: 'Science', q: 'Which gas makes up most of Earth’s atmosphere?', opts: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Argon'], ans: 1, why: 'Dry air is roughly 78% nitrogen and 21% oxygen.' },
  { subject: 'Science', q: 'Which organ filters waste from blood to make urine?', opts: ['Liver', 'Kidney', 'Lungs', 'Spleen'], ans: 1, why: 'Your two kidneys filter blood continuously to remove waste.' },
  { subject: 'Science', q: 'What is the hardest naturally occurring mineral?', opts: ['Quartz', 'Diamond', 'Topaz', 'Iron'], ans: 1, why: 'Diamond scores 10 on the Mohs hardness scale.' },
  { subject: 'Science', q: 'Which planet spins on its side compared to others?', opts: ['Mars', 'Uranus', 'Mercury', 'Saturn'], ans: 1, why: 'Uranus has an axial tilt of about 98 degrees.' },
  { subject: 'Science', q: 'Which blood cells help fight infections?', opts: ['Red blood cells', 'White blood cells', 'Platelets', 'Plasma'], ans: 1, why: 'White blood cells defend the body against germs.' },
  { subject: 'Science', q: 'What do herbivores primarily eat?', opts: ['Meat', 'Plants', 'Both plants & meat', 'Insects only'], ans: 1, why: 'Herbivores get their energy from plants.' },
  { subject: 'English', q: 'Which word is an antonym for "ancient"?', opts: ['Old', 'Modern', 'Rusty', 'Classic'], ans: 1, why: '"Modern" means current/new, the opposite of ancient.' },
  { subject: 'English', q: 'Identify the adjective in: "The bright star twinkled."', opts: ['The', 'bright', 'star', 'twinkled'], ans: 1, why: '"bright" describes the noun "star".' },
  { subject: 'English', q: 'Which literary device repeats the same starting consonant sound?', opts: ['Alliteration', 'Hyperbole', 'Irony', 'Simile'], ans: 0, why: 'Alliteration repeats starting sounds, e.g., "busy bees buzz".' },
  { subject: 'English', q: 'What is the plural of "cactus" in standard English?', opts: ['Cactuseses', 'Cacti', 'Cactus', 'Cactii'], ans: 1, why: '"Cacti" is the standard Latin-origin plural (cactuses is also accepted).' },
  { subject: 'History', q: 'Which civilization built Machu Picchu in the Andes?', opts: ['Maya', 'Aztec', 'Inca', 'Olmec'], ans: 2, why: 'The Inca Empire built Machu Picchu in the 15th century.' },
  { subject: 'History', q: 'In which year did the Berlin Wall fall?', opts: ['1979', '1989', '1991', '1995'], ans: 1, why: 'The Berlin Wall fell in November 1989.' },
  { subject: 'History', q: 'Who invented the movable-type printing press in Europe?', opts: ['Johannes Gutenberg', 'Isaac Newton', 'Nikola Tesla', 'Marco Polo'], ans: 0, why: 'Gutenberg introduced the printing press around 1440.' },
  { subject: 'Geography', q: 'Which mountain range separates Europe and Asia?', opts: ['Andes', 'Ural Mountains', 'Alps', 'Rockies'], ans: 1, why: 'The Ural Mountains form the traditional boundary between Europe and Asia.' },
  { subject: 'Geography', q: 'What is the capital city of Japan?', opts: ['Osaka', 'Kyoto', 'Tokyo', 'Nagoya'], ans: 2, why: 'Tokyo has been Japan’s capital since 1868.' },
  { subject: 'Geography', q: 'Which is the smallest continent by land area?', opts: ['Europe', 'Antarctica', 'Australia', 'South America'], ans: 2, why: 'Australia is Earth’s smallest continent.' },
  { subject: 'GK', q: 'How many players are on a standard soccer team on the field?', opts: ['9', '10', '11', '12'], ans: 2, why: 'Each soccer team fields 11 players including the goalkeeper.' },
  { subject: 'GK', q: 'Which musical instrument has 88 keys on a standard full size?', opts: ['Organ', 'Piano', 'Accordion', 'Guitar'], ans: 1, why: 'A standard full-size piano has 88 keys (52 white, 36 black).' },
  { subject: 'GK', q: 'Which country gifted the Statue of Liberty to the USA?', opts: ['United Kingdom', 'France', 'Spain', 'Italy'], ans: 1, why: 'France gifted the Statue of Liberty in 1886.' },
  { subject: 'Chemistry', q: 'Which element has the chemical symbol "Fe"?', opts: ['Fluorine', 'Iron', 'Gold', 'Lead'], ans: 1, why: 'Fe comes from the Latin word "ferrum", meaning iron.' },
  { subject: 'Chemistry', q: 'What is table salt’s chemical formula?', opts: ['H₂O', 'NaCl', 'CO₂', 'HCl'], ans: 1, why: 'Table salt is sodium chloride (NaCl).' },
  { subject: 'Physics', q: 'What unit is used to measure electric resistance?', opts: ['Volt', 'Ampere', 'Ohm', 'Watt'], ans: 2, why: 'Resistance is measured in Ohms (Ω).' },
  { subject: 'Physics', q: 'Which color of visible light has the longest wavelength?', opts: ['Violet', 'Green', 'Blue', 'Red'], ans: 3, why: 'Red light has the longest wavelength (~700 nm) in the visible spectrum.' },
  { subject: 'Coding', q: 'Which data structure follows Last-In, First-Out (LIFO)?', opts: ['Queue', 'Stack', 'Tree', 'Array'], ans: 1, why: 'A stack pops the most recently pushed item first.' },
  { subject: 'Coding', q: 'Which HTTP status code means "Not Found"?', opts: ['200', '301', '404', '500'], ans: 2, why: '404 indicates the requested resource could not be found.' },
  { subject: 'Biology', q: 'Which blood vessel carries oxygen-rich blood away from the heart to the body?', opts: ['Vein', 'Capillary', 'Aorta (artery)', 'Bronchus'], ans: 2, why: 'The aorta is the main artery pumping oxygenated blood to the body.' },
  { subject: 'Biology', q: 'Which green pigment absorbs light energy inside plant chloroplasts?', opts: ['Melanin', 'Hemoglobin', 'Chlorophyll', 'Keratin'], ans: 2, why: 'Chlorophyll captures sunlight for photosynthesis.' },
  { subject: 'Biology', q: 'Roughly what percentage of energy transfers from one trophic level to the next?', opts: ['10%', '50%', '75%', '90%'], ans: 0, why: 'The 10% Rule says most energy is lost as heat at each food-web step.' },
  { subject: 'Computer Science', q: 'Which data structure follows First-In, First-Out (FIFO)?', opts: ['Stack', 'Queue', 'Binary Tree', 'Hash Set'], ans: 1, why: 'A queue serves the earliest inserted item first, like a line.' },
  { subject: 'Computer Science', q: 'What is the maximum number of steps binary search needs for 1,024 sorted items?', opts: ['10', '64', '512', '1,024'], ans: 0, why: 'log₂(1024) = 10 halving steps.' },
  { subject: 'Computer Science', q: 'Which protocol encrypts web traffic over HTTPS?', opts: ['FTP', 'TLS/SSL', 'ICMP', 'SMTP'], ans: 1, why: 'TLS encrypts data between browser and server in HTTPS.' },
  { subject: 'Astronomy', q: 'What is the name of the galaxy containing our Solar System?', opts: ['Andromeda', 'Whirlpool', 'Milky Way', 'Sombrero'], ans: 2, why: 'We live in a spiral arm of the Milky Way galaxy.' },
  { subject: 'Astronomy', q: 'About how long does the Moon take to complete one full cycle of phases?', opts: ['7 days', '14 days', '29.5 days', '60 days'], ans: 2, why: 'One synodic lunar month is roughly 29.5 days.' },
  { subject: 'Astronomy', q: 'Which planet has the most prominent ring system?', opts: ['Jupiter', 'Saturn', 'Uranus', 'Mars'], ans: 1, why: 'Saturn’s wide, bright icy rings are the most visible in our solar system.' },
  { subject: 'Economics', q: 'When demand rises while supply stays fixed, prices usually:', opts: ['Fall', 'Stay zero', 'Rise', 'Vanish'], ans: 2, why: 'Higher demand chasing limited supply pushes market price upward.' },
  { subject: 'Economics', q: 'What does GDP stand for?', opts: ['Global Debt Plan', 'Gross Domestic Product', 'General Data Price', 'Gov Dollar Pool'], ans: 1, why: 'GDP measures the total value of goods and services produced in a country.' },
  { subject: 'Economics', q: 'A general rise in prices over time reducing purchasing power is called:', opts: ['Deflation', 'Inflation', 'Barters', 'Subsidy'], ans: 1, why: 'Inflation raises average price levels over time.' },
  { subject: 'Civics', q: 'Which branch of government makes and passes laws?', opts: ['Judicial', 'Executive', 'Legislative', 'Military'], ans: 2, why: 'The Legislative branch (parliament/congress) drafts and passes laws.' },
  { subject: 'Civics', q: 'What principle ensures even leaders must obey the same laws as citizens?', opts: ['Monarchy', 'Rule of law', 'Censorship', 'Monopoly'], ans: 1, why: 'Rule of law means nobody is above the law.' },
  { subject: 'Civics', q: 'Which document typically serves as the supreme law of a democratic nation?', opts: ['Novel', 'Constitution', 'Newspaper', 'Receipt'], ans: 1, why: 'A constitution defines government powers and protects citizen rights.' },
  { subject: 'Art & Music', q: 'Mixing blue and yellow paint creates which secondary color?', opts: ['Purple', 'Orange', 'Green', 'Brown'], ans: 2, why: 'In subtractive paint mixing, blue + yellow = green.' },
  { subject: 'Art & Music', q: 'What musical term describes the speed of a song’s beat?', opts: ['Timbre', 'Tempo', 'Harmony', 'Clef'], ans: 1, why: 'Tempo (measured in BPM) tells how fast or slow the music moves.' },
  { subject: 'Art & Music', q: 'Which color family generally creates a calm, watery mood?', opts: ['Cool colors', 'Neon colors', 'Metallic reds', 'Blacks only'], ans: 0, why: 'Blue, green, and violet are cool colors linked with calm feelings.' },
  { subject: 'Logic & Puzzles', q: 'If all roses are flowers and some flowers fade quickly, which MUST be true?', opts: ['All roses fade quickly', 'All flowers are roses', 'Some flowers exist', 'No roses fade'], ans: 2, why: 'Only the existence of flowers is strictly guaranteed by the premises.' },
  { subject: 'Logic & Puzzles', q: 'Which number is the odd one out: 2, 3, 5, 7, 9, 11?', opts: ['2', '5', '9', '11'], ans: 2, why: '9 is composite (3 × 3); the rest are prime numbers.' },
  { subject: 'World Languages', q: 'What does "Gracias" mean in Spanish?', opts: ['Hello', 'Sorry', 'Thank you', 'Please'], ans: 2, why: '"Gracias" means "Thank you" in Spanish.' },
  { subject: 'World Languages', q: 'What does "Konnichiwa" mean in Japanese?', opts: ['Good afternoon / Hello', 'Goodbye', 'Water', 'Friend'], ans: 0, why: '"Konnichiwa" is a polite Japanese greeting.' },
  { subject: 'World Languages', q: 'In German, "Danke" means:', opts: ['Welcome', 'Thank you', 'No', 'Morning'], ans: 1, why: '"Danke" means "Thank you" in German.' },
];

function generateProceduralQuestion(subject: string, grade: string, salt: number): TutorQuizQuestion | null {
  const s = subject.toLowerCase();
  const id = `proc_${Date.now()}_${salt}_${Math.floor(Math.random() * 9999)}`;

  if (s === 'math') {
    const isYoung = /1-2|3-4/.test(grade);
    const isMid = /5-6|7-8/.test(grade);
    const pick = Math.floor(Math.random() * 3);
    if (isYoung) {
      if (pick === 0) {
        const a = 5 + Math.floor(Math.random() * 25);
        const b = 3 + Math.floor(Math.random() * 19);
        const ans = a + b;
        const { options, correctIndex } = makeShuffledOptions(String(ans), [String(ans + 2), String(ans - 1), String(ans + 5)]);
        return { id, subject: 'Math', grade, question: `What is ${a} + ${b}?`, options, correctIndex, explanation: `${a} plus ${b} equals ${ans}.` };
      }
      const a = 3 + Math.floor(Math.random() * 11);
      const b = 2 + Math.floor(Math.random() * 9);
      const ans = a * b;
      const { options, correctIndex } = makeShuffledOptions(String(ans), [String(ans + b), String(Math.max(1, ans - a)), String(ans + 3)]);
      return { id, subject: 'Math', grade, question: `What is ${a} × ${b}?`, options, correctIndex, explanation: `${a} groups of ${b} equals ${ans}.` };
    }
    if (isMid) {
      if (pick === 0) {
        const x = 2 + Math.floor(Math.random() * 12);
        const m = 2 + Math.floor(Math.random() * 6);
        const b = 1 + Math.floor(Math.random() * 15);
        const rhs = m * x + b;
        const { options, correctIndex } = makeShuffledOptions(`x = ${x}`, [`x = ${x + 1}`, `x = ${Math.max(0, x - 1)}`, `x = ${x + 3}`]);
        return { id, subject: 'Math', grade, question: `Solve for x: ${m}x + ${b} = ${rhs}`, options, correctIndex, explanation: `Subtract ${b} (${m}x = ${rhs - b}), then divide by ${m} to get x = ${x}.` };
      }
      if (pick === 1) {
        const pct = [10, 20, 25, 30, 40, 50, 75][Math.floor(Math.random() * 7)];
        const base = (2 + Math.floor(Math.random() * 12)) * 20;
        const ans = (pct / 100) * base;
        const { options, correctIndex } = makeShuffledOptions(String(ans), [String(ans + 10), String(Math.max(1, ans - 10)), String(ans + 20)]);
        return { id, subject: 'Math', grade, question: `What is ${pct}% of ${base}?`, options, correctIndex, explanation: `${pct}/100 × ${base} = ${ans}.` };
      }
      const w = 3 + Math.floor(Math.random() * 12);
      const h = 3 + Math.floor(Math.random() * 12);
      const ans = w * h;
      const { options, correctIndex } = makeShuffledOptions(`${ans} cm²`, [`${2 * (w + h)} cm²`, `${ans + w} cm²`, `${Math.max(1, ans - h)} cm²`]);
      return { id, subject: 'Math', grade, question: `Find the area of a rectangle ${w} cm by ${h} cm.`, options, correctIndex, explanation: `Area = length × width = ${w} × ${h} = ${ans} cm².` };
    }
    if (pick === 0) {
      const base = 2 + Math.floor(Math.random() * 7);
      const exp = 2 + (salt % 2);
      const offset = 1 + Math.floor(Math.random() * 9);
      const ans = Math.pow(base, exp) + offset;
      const { options, correctIndex } = makeShuffledOptions(String(ans), [String(ans + base), String(Math.max(1, ans - base)), String(base * exp + offset)]);
      return { id, subject: 'Math', grade, question: `Evaluate: ${base}^${exp} + ${offset}`, options, correctIndex, explanation: `${base}^${exp} = ${Math.pow(base, exp)}, plus ${offset} = ${ans}.` };
    }
    const r = 1 + Math.floor(Math.random() * 6);
    const k = 2 + Math.floor(Math.random() * 8);
    const { options, correctIndex } = makeShuffledOptions(`${2 * r}x + ${k}`, [`${r}x + ${k}`, `${2 * r}x² + ${k}`, `${k}x + ${2 * r}`]);
    return { id, subject: 'Math', grade, question: `Find the derivative of f(x) = ${r}x² + ${k}x.`, options, correctIndex, explanation: `Using the power rule: d/dx(${r}x² + ${k}x) = ${2 * r}x + ${k}.` };
  }

  if (s === 'physics') {
    const pick = Math.floor(Math.random() * 3);
    if (pick === 0) {
      const i = 2 + Math.floor(Math.random() * 8);
      const r = 3 + Math.floor(Math.random() * 10);
      const v = i * r;
      const { options, correctIndex } = makeShuffledOptions(`${v} V`, [`${v + r} V`, `${i + r} V`, `${Math.max(1, v - i)} V`]);
      return { id, subject: 'Physics', grade, question: `A circuit has current ${i} A and resistance ${r} Ω. What is the voltage?`, options, correctIndex, explanation: `Ohm’s Law: V = I × R = ${i} × ${r} = ${v} V.` };
    }
    if (pick === 1) {
      const m = 2 + Math.floor(Math.random() * 9);
      const a = 2 + Math.floor(Math.random() * 7);
      const f = m * a;
      const { options, correctIndex } = makeShuffledOptions(`${f} N`, [`${m + a} N`, `${f + m} N`, `${Math.max(1, f - a)} N`]);
      return { id, subject: 'Physics', grade, question: `What force accelerates a ${m} kg mass at ${a} m/s²?`, options, correctIndex, explanation: `Newton’s 2nd Law: F = m × a = ${m} × ${a} = ${f} N.` };
    }
    const speed = 10 + Math.floor(Math.random() * 8) * 5;
    const hrs = 2 + Math.floor(Math.random() * 5);
    const dist = speed * hrs;
    const { options, correctIndex } = makeShuffledOptions(`${dist} km`, [`${dist + speed} km`, `${speed + hrs} km`, `${Math.max(10, dist - 20)} km`]);
    return { id, subject: 'Physics', grade, question: `A car travels at ${speed} km/h for ${hrs} hours. How far does it go?`, options, correctIndex, explanation: `Distance = Speed × Time = ${speed} × ${hrs} = ${dist} km.` };
  }

  if (s === 'chemistry') {
    const elements: Array<[string, string, number]> = [
      ['H', 'Hydrogen', 1], ['He', 'Helium', 2], ['C', 'Carbon', 6], ['N', 'Nitrogen', 7],
      ['O', 'Oxygen', 8], ['Na', 'Sodium', 11], ['Mg', 'Magnesium', 12], ['Al', 'Aluminum', 13],
      ['Si', 'Silicon', 14], ['P', 'Phosphorus', 15], ['S', 'Sulfur', 16], ['Cl', 'Chlorine', 17],
      ['K', 'Potassium', 19], ['Ca', 'Calcium', 20], ['Fe', 'Iron', 26], ['Cu', 'Copper', 29],
      ['Ag', 'Silver', 47], ['Au', 'Gold', 79],
    ];
    const picked = elements[Math.floor(Math.random() * elements.length)];
    const otherNames = elements.filter((e) => e[0] !== picked[0]).sort(() => Math.random() - 0.5).slice(0, 3).map((e) => e[1]);
    if (salt % 2 === 0) {
      const { options, correctIndex } = makeShuffledOptions(picked[1], otherNames);
      return { id, subject: 'Chemistry', grade, question: `Which element has the chemical symbol "${picked[0]}"?`, options, correctIndex, explanation: `${picked[0]} represents ${picked[1]} (atomic number ${picked[2]}).` };
    }
    const { options, correctIndex } = makeShuffledOptions(String(picked[2]), [String(picked[2] + 1), String(picked[2] + 3), String(Math.max(1, picked[2] - 2))]);
    return { id, subject: 'Chemistry', grade, question: `What is the atomic number (proton count) of ${picked[1]} (${picked[0]})?`, options, correctIndex, explanation: `${picked[1]} has ${picked[2]} protons in its nucleus.` };
  }

  if (s === 'coding') {
    const n = 5 + Math.floor(Math.random() * 26);
    const bin = n.toString(2);
    if (salt % 2 === 0) {
      const { options, correctIndex } = makeShuffledOptions(String(n), [String(n + 1), String(n + 2), String(Math.max(1, n - 1))]);
      return { id, subject: 'Coding', grade, question: `What decimal number equals binary ${bin}?`, options, correctIndex, explanation: `Binary ${bin} converts to decimal ${n}.` };
    }
    const { options, correctIndex } = makeShuffledOptions(bin, [(n + 1).toString(2), (n + 2).toString(2), Math.max(1, n - 1).toString(2)]);
    return { id, subject: 'Coding', grade, question: `What is the binary representation of decimal ${n}?`, options, correctIndex, explanation: `Decimal ${n} in base-2 (binary) is ${bin}.` };
  }

  if (s === 'computer science') {
    const n = 10 + Math.floor(Math.random() * 54);
    const bin = n.toString(2);
    if (salt % 2 === 0) {
      const { options, correctIndex } = makeShuffledOptions(`0x${n.toString(16).toUpperCase()}`, [
        `0x${(n + 1).toString(16).toUpperCase()}`,
        `0x${(n + 3).toString(16).toUpperCase()}`,
        `0x${Math.max(1, n - 2).toString(16).toUpperCase()}`,
      ]);
      return { id, subject: 'Computer Science', grade, question: `Convert decimal ${n} to hexadecimal:`, options, correctIndex, explanation: `Decimal ${n} in base-16 (hex) is 0x${n.toString(16).toUpperCase()}.` };
    }
    const { options, correctIndex } = makeShuffledOptions(bin, [(n + 1).toString(2), (n + 2).toString(2), Math.max(1, n - 1).toString(2)]);
    return { id, subject: 'Computer Science', grade, question: `What is decimal ${n} in binary (base-2)?`, options, correctIndex, explanation: `${n} in binary is ${bin}.` };
  }

  if (s === 'logic & puzzles') {
    const a = 2 + Math.floor(Math.random() * 8);
    const step = 3 + Math.floor(Math.random() * 6);
    const seq = [a, a + step, a + step * 2, a + step * 3];
    const ans = a + step * 4;
    const { options, correctIndex } = makeShuffledOptions(String(ans), [String(ans + step), String(ans + 1), String(Math.max(1, ans - 2))]);
    return { id, subject: 'Logic & Puzzles', grade, question: `What comes next in the sequence: ${seq.join(', ')}, __?`, options, correctIndex, explanation: `Each term adds ${step}, so ${seq[3]} + ${step} = ${ans}.` };
  }

  if (s === 'economics') {
    const P = (1 + Math.floor(Math.random() * 10)) * 500;
    const R = [4, 5, 6, 8, 10][Math.floor(Math.random() * 5)];
    const T = 1 + Math.floor(Math.random() * 4);
    const SI = (P * R * T) / 100;
    const { options, correctIndex } = makeShuffledOptions(`${SI}`, [`${SI + 50}`, `${SI * 2}`, `${Math.max(10, SI - 25)}`]);
    return { id, subject: 'Economics', grade, question: `Find the Simple Interest on ${P} at ${R}% per year for ${T} year(s).`, options, correctIndex, explanation: `SI = (${P} × ${R} × ${T}) ÷ 100 = ${SI}.` };
  }

  return null;
}

export function generateFreeQuiz(
  subject: string,
  grade: string,
  topic: string,
  count = 5,
  excludeQuestions: string[] = []
): TutorQuizQuestion[] {
  const excluded = new Set(excludeQuestions.map(normStem).filter(Boolean));
  const used = new Set<string>();
  const qs: TutorQuizQuestion[] = [];

  // 1) Try infinite procedural questions first for Math / Physics / Chemistry / Coding / CS / Logic / Economics
  if (/^(math|physics|chemistry|coding|computer science|logic & puzzles|economics)$/i.test(subject)) {
    let attempts = 0;
    while (qs.length < count && attempts < count * 8) {
      attempts++;
      const q = generateProceduralQuestion(subject, grade, attempts);
      if (!q) break;
      const stem = normStem(q.question);
      if (excluded.has(stem) || used.has(stem)) continue;
      used.add(stem);
      qs.push(q);
    }
  }

  // 2) Pull concept + extra bank items, shuffled & filtered against excluded stems
  const subjLow = subject.toLowerCase();
  const conceptItems: TutorQuizQuestion[] = CONCEPTS.filter((c) => c.quiz).map((c, i) => ({
    id: `free_c_${Date.now()}_${i}`,
    subject: c.subject,
    grade,
    question: c.quiz!.q,
    options: c.quiz!.opts,
    correctIndex: c.quiz!.ans,
    explanation: c.quiz!.why,
  }));
  const extraItems: TutorQuizQuestion[] = EXTRA_FREE_QUESTIONS.map((x, i) => ({
    id: `free_x_${Date.now()}_${i}`,
    subject: x.subject,
    grade,
    question: x.q,
    options: x.opts,
    correctIndex: x.ans,
    explanation: x.why,
  }));

  const combined = [...conceptItems, ...extraItems];
  const topicLow = topic.toLowerCase().trim();
  const matching = combined
    .filter((item) => item.subject.toLowerCase() === subjLow || (topicLow && item.question.toLowerCase().includes(topicLow)))
    .sort(() => Math.random() - 0.5);
  const others = combined
    .filter((item) => !matching.includes(item))
    .sort(() => Math.random() - 0.5);

  // First pass: strictly fresh (not in excluded)
  for (const item of [...matching, ...others]) {
    if (qs.length >= count) break;
    const stem = normStem(item.question);
    if (excluded.has(stem) || used.has(stem)) continue;
    used.add(stem);
    qs.push({ ...item, subject, grade });
  }

  // Second pass only if pool is fully exhausted
  if (qs.length < count) {
    for (const item of [...matching, ...others]) {
      if (qs.length >= count) break;
      const stem = normStem(item.question);
      if (used.has(stem)) continue;
      used.add(stem);
      qs.push({ ...item, id: `${item.id}_r`, subject, grade });
    }
  }

  return qs.slice(0, count);
}

export function generateFreeVisualPlan(prompt: string, kind: 'poster' | 'video') {
  const clean = prompt.trim().slice(0, 60) || 'Study Focus';
  if (kind === 'video') {
    return {
      paletteId: 'indigo',
      scenes: [
        {
          id: `sc_${Date.now()}_0`,
          title: 'Big Question',
          caption: `Let’s explore ${clean}!`,
          narration: `Hey everyone! Today we are breaking down ${clean} in under 15 seconds.`,
          emoji: '✨',
          durationSec: 3,
        },
        {
          id: `sc_${Date.now()}_1`,
          title: 'Core Idea',
          caption: `Understand the main rule behind ${clean}`,
          narration: `Focus on the single biggest pattern behind ${clean} first.`,
          emoji: '💡',
          durationSec: 4,
        },
        {
          id: `sc_${Date.now()}_2`,
          title: 'Real Example',
          caption: `Spot ${clean} in everyday life`,
          narration: `Connecting ${clean} to real life makes it super easy to remember.`,
          emoji: '🌍',
          durationSec: 4,
        },
        {
          id: `sc_${Date.now()}_3`,
          title: 'Quick Recap',
          caption: `Review, practice, and share!`,
          narration: `Nice work! Try one quick practice question on ${clean} right now.`,
          emoji: '🏆',
          durationSec: 3,
        },
      ],
    };
  }
  return {
    badge: 'STUDY POSTER',
    headline: clean,
    subtitle: 'Key ideas to remember at a glance',
    bullets: [
      'Start with the core definition first',
      'Link each concept to a real-life example',
      'Quiz yourself once before the exam',
    ],
    emoji: '📘',
    paletteId: 'teal',
  };
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pickArtTheme(prompt: string, style: string) {
  const low = `${prompt} ${style}`.toLowerCase();
  if (/neon|cyber|synth|gaming|future|electric/.test(low)) {
    return { bg1: '#090720', bg2: '#2e1065', bg3: '#06b6d4', accent: '#f472b6', accent2: '#22d3ee', text: '#ffffff', emoji: '⚡' };
  }
  if (/space|galaxy|star|moon|planet|rocket|cosmos|orbit/.test(low)) {
    return { bg1: '#0b1026', bg2: '#1e1b4b', bg3: '#4338ca', accent: '#fde047', accent2: '#38bdf8', text: '#ffffff', emoji: '🚀' };
  }
  if (/forest|nature|plant|leaf|tree|mountain|earth|garden|eco/.test(low)) {
    return { bg1: '#052e16', bg2: '#065f46', bg3: '#10b981', accent: '#fde68a', accent2: '#6ee7b7', text: '#ffffff', emoji: '🌿' };
  }
  if (/ocean|sea|water|wave|beach|rain|sky|blue/.test(low)) {
    return { bg1: '#082f49', bg2: '#0369a1', bg3: '#14b8a6', accent: '#bae6fd', accent2: '#fde047', text: '#ffffff', emoji: '🌊' };
  }
  if (/sunset|fire|warm|autumn|sun|beach|desert|orange|gold/.test(low)) {
    return { bg1: '#450a0a', bg2: '#be185d', bg3: '#f59e0b', accent: '#fef08a', accent2: '#fda4af', text: '#ffffff', emoji: '🌅' };
  }
  if (/minimal|clean|pastel|soft|calm/.test(low)) {
    return { bg1: '#f8fafc', bg2: '#e0e7ff', bg3: '#ccfbf1', accent: '#4f46e5', accent2: '#0d9488', text: '#0f172a', emoji: '✨' };
  }
  return { bg1: '#1e1b4b', bg2: '#4f46e5', bg3: '#0d9488', accent: '#fbbf24', accent2: '#67e8f9', text: '#ffffff', emoji: '🎨' };
}

export function generateFreeSvgArtwork(
  prompt: string,
  style = 'illustrated',
  aspectRatio = '1:1'
): { svg: string; title: string; caption: string } {
  const cleanPrompt = prompt.trim().slice(0, 90) || 'Dreamy Horizon';
  const title = cleanPrompt
    .split(/\s+/)
    .slice(0, 6)
    .join(' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const dims =
    aspectRatio === '16:9'
      ? { w: 960, h: 540 }
      : aspectRatio === '9:16'
        ? { w: 540, h: 960 }
        : { w: 720, h: 720 };
  const w = dims.w;
  const h = dims.h;
  const low = `${cleanPrompt} ${style}`.toLowerCase();
  const t = pickArtTheme(cleanPrompt, style);
  const cx = w / 2;
  const cy = h * 0.42;
  const rMain = Math.min(w, h) * 0.2;
  const seed = cleanPrompt.split('').reduce((a, c) => a + c.charCodeAt(0), 17);

  const stars = Array.from({ length: 28 }, (_, i) => {
    const sx = Math.round((((i * 97 + seed * 31) % 94) + 3) * (w / 100));
    const sy = Math.round((((i * 53 + i * i * 7 + seed) % 62) + 3) * (h / 100));
    const sr = i % 5 === 0 ? 2.8 : i % 3 === 0 ? 1.8 : 1.1;
    const op = (0.3 + (i % 5) * 0.14).toFixed(2);
    return `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#ffffff" opacity="${op}"/>`;
  }).join('');

  let sceneLayer = '';
  if (/neon|cyber|synth|gaming|future|city|car|electric/.test(low)) {
    const horizon = h * 0.62;
    const stripes = Array.from({ length: 5 }, (_, i) => {
      const sy = cy + rMain * (0.1 + i * 0.19);
      return `<rect x="${cx - rMain}" y="${sy}" width="${rMain * 2}" height="${5 + i * 2}" fill="${t.bg1}" opacity="0.65"/>`;
    }).join('');
    const gridLines = Array.from({ length: 9 }, (_, i) => {
      const bx = ((i - 4) / 4) * w * 0.95 + cx;
      return `<line x1="${cx}" y1="${horizon}" x2="${bx}" y2="${h}" stroke="${t.accent2}" stroke-width="1.6" opacity="0.45"/>`;
    }).join('');
    const hLines = Array.from({ length: 6 }, (_, i) => {
      const ly = horizon + Math.pow((i + 1) / 6, 1.55) * (h - horizon);
      return `<line x1="0" y1="${ly.toFixed(1)}" x2="${w}" y2="${ly.toFixed(1)}" stroke="${t.accent2}" stroke-width="1.4" opacity="${(0.2 + i * 0.08).toFixed(2)}"/>`;
    }).join('');
    const towers = Array.from({ length: 12 }, (_, i) => {
      const bw = Math.round(w / 13);
      const bh = Math.round(h * (0.08 + ((i * 37 + seed) % 16) * 0.012));
      const bx = Math.round(i * (w / 12));
      return `<rect x="${bx}" y="${horizon - bh}" width="${bw}" height="${bh + 4}" fill="${t.bg1}" opacity="0.9"/><rect x="${bx + 6}" y="${horizon - bh + 12}" width="6" height="4" fill="${t.accent}" opacity="0.8"/><rect x="${bx + bw - 14}" y="${horizon - bh + 24}" width="6" height="4" fill="${t.accent2}" opacity="0.7"/>`;
    }).join('');
    sceneLayer = `${stars}
      <circle cx="${cx}" cy="${cy + 16}" r="${rMain}" fill="url(#sunGrad)"/>
      ${stripes}
      ${towers}
      <rect x="0" y="${horizon}" width="${w}" height="${h - horizon}" fill="${t.bg1}" opacity="0.88"/>
      ${gridLines}${hLines}`;
  } else if (/space|galaxy|star|moon|planet|rocket|cosmos|orbit/.test(low)) {
    sceneLayer = `${stars}
      <ellipse cx="${cx - w * 0.14}" cy="${cy + h * 0.08}" rx="${rMain * 1.9}" ry="${rMain * 0.5}" fill="${t.accent2}" opacity="0.16" transform="rotate(-18 ${cx} ${cy})"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rMain * 1.9}" ry="${rMain * 0.42}" fill="none" stroke="${t.accent}" stroke-width="8" opacity="0.45" transform="rotate(-18 ${cx} ${cy})"/>
      <circle cx="${cx}" cy="${cy}" r="${rMain * 0.88}" fill="url(#sunGrad)"/>
      <circle cx="${cx - rMain * 0.25}" cy="${cy - rMain * 0.22}" r="${rMain * 0.24}" fill="#ffffff" opacity="0.16"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rMain * 1.9}" ry="${rMain * 0.42}" fill="none" stroke="${t.accent}" stroke-width="3" opacity="0.85" transform="rotate(-18 ${cx} ${cy})" stroke-dasharray="140 80"/>
      <circle cx="${w * 0.79}" cy="${h * 0.24}" r="${rMain * 0.26}" fill="${t.accent2}" opacity="0.85"/>
      <path d="M ${w * 0.2} ${h * 0.72} Q ${w * 0.42} ${h * 0.56} ${w * 0.68} ${h * 0.34}" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.55" stroke-dasharray="6 8"/>
      <path d="M 0 ${h * 0.82} Q ${w * 0.32} ${h * 0.72} ${w * 0.66} ${h * 0.84} T ${w} ${h * 0.78} L ${w} ${h} L 0 ${h} Z" fill="${t.bg1}" opacity="0.9"/>`;
  } else if (/ocean|sea|water|wave|beach|rain/.test(low)) {
    const rays = Array.from({ length: 5 }, (_, i) => {
      const rx = cx + (i - 2) * (w * 0.14);
      return `<polygon points="${cx},${cy - 40} ${rx - 32},${h * 0.72} ${rx + 32},${h * 0.72}" fill="#ffffff" opacity="0.06"/>`;
    }).join('');
    sceneLayer = `${rays}
      <circle cx="${cx}" cy="${h * 0.48}" r="${rMain * 0.9}" fill="url(#sunGrad)" opacity="0.92"/>
      <path d="M 0 ${h * 0.56} Q ${w * 0.25} ${h * 0.51} ${w * 0.5} ${h * 0.56} T ${w} ${h * 0.54} L ${w} ${h} L 0 ${h} Z" fill="${t.bg2}" opacity="0.72"/>
      <path d="M 0 ${h * 0.64} Q ${w * 0.22} ${h * 0.58} ${w * 0.48} ${h * 0.65} T ${w} ${h * 0.62} L ${w} ${h} L 0 ${h} Z" fill="${t.accent2}" opacity="0.4"/>
      <path d="M 0 ${h * 0.72} Q ${w * 0.3} ${h * 0.66} ${w * 0.62} ${h * 0.73} T ${w} ${h * 0.69} L ${w} ${h} L 0 ${h} Z" fill="${t.bg1}" opacity="0.88"/>
      <rect x="${cx - rMain * 0.55}" y="${h * 0.6}" width="${rMain * 1.1}" height="4" rx="2" fill="#ffffff" opacity="0.45"/>
      <rect x="${cx - rMain * 0.35}" y="${h * 0.65}" width="${rMain * 0.7}" height="3" rx="2" fill="#ffffff" opacity="0.35"/>`;
  } else if (/forest|nature|plant|leaf|tree|mountain|earth|garden|eco/.test(low)) {
    const pines = Array.from({ length: 14 }, (_, i) => {
      const px = Math.round((i / 13) * w);
      const ph = 42 + ((i * 29 + seed) % 38);
      return `<polygon points="${px},${h * 0.8 - ph} ${px - 22},${h * 0.84} ${px + 22},${h * 0.84}" fill="${t.bg1}" opacity="0.92"/>`;
    }).join('');
    sceneLayer = `${stars}
      <circle cx="${cx}" cy="${cy}" r="${rMain * 0.86}" fill="url(#sunGrad)" opacity="0.92"/>
      <polygon points="0,${h * 0.76} ${w * 0.26},${h * 0.44} ${w * 0.52},${h * 0.76}" fill="${t.bg2}" opacity="0.82"/>
      <polygon points="${w * 0.26},${h * 0.44} ${w * 0.38},${h * 0.6} ${w * 0.18},${h * 0.59}" fill="#ffffff" opacity="0.22"/>
      <polygon points="${w * 0.28},${h * 0.78} ${w * 0.6},${h * 0.38} ${w * 0.96},${h * 0.78}" fill="${t.bg1}" opacity="0.88"/>
      <polygon points="${w * 0.6},${h * 0.38} ${w * 0.7},${h * 0.51} ${w * 0.53},${h * 0.5}" fill="${t.accent}" opacity="0.25"/>
      ${pines}
      <rect x="0" y="${h * 0.79}" width="${w}" height="${h * 0.22}" fill="${t.bg1}"/>`;
  } else {
    sceneLayer = `${stars}
      <circle cx="${cx}" cy="${cy}" r="${rMain * 1.45}" fill="none" stroke="${t.accent2}" stroke-width="1.8" stroke-dasharray="8 10" opacity="0.5"/>
      <polygon points="${cx},${cy - rMain * 1.05} ${cx + rMain * 0.95},${cy} ${cx},${cy + rMain * 1.05} ${cx - rMain * 0.95},${cy}" fill="${t.accent2}" opacity="0.16" stroke="${t.accent2}" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="${rMain * 0.74}" fill="url(#sunGrad)"/>
      <path d="M 0 ${h * 0.66} C ${w * 0.25} ${h * 0.52}, ${w * 0.5} ${h * 0.74}, ${w} ${h * 0.58} L ${w} ${h} L 0 ${h} Z" fill="url(#hill1)"/>
      <path d="M 0 ${h * 0.76} C ${w * 0.32} ${h * 0.68}, ${w * 0.68} ${h * 0.84}, ${w} ${h * 0.72} L ${w} ${h} L 0 ${h} Z" fill="${t.bg1}" opacity="0.82"/>`;
  }

  const safeTitle = escapeXml(title.slice(0, 34));
  const safeStyle = escapeXml(style.toUpperCase());
  const safeSub = escapeXml(cleanPrompt.length > 52 ? `${cleanPrompt.slice(0, 51)}…` : cleanPrompt);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="52%" stop-color="${t.bg2}"/>
      <stop offset="100%" stop-color="${t.bg3}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="40%" r="48%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.52"/>
      <stop offset="60%" stop-color="${t.accent2}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="sunGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="35%" stop-color="${t.accent}"/>
      <stop offset="100%" stop-color="${t.accent2}"/>
    </linearGradient>
    <linearGradient id="hill1" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${t.accent2}" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="${t.bg1}" stop-opacity="0.94"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <circle cx="${cx}" cy="${cy}" r="${rMain * 2.2}" fill="url(#glow)"/>
  ${sceneLayer}
  <rect x="${w * 0.06}" y="${h * 0.05}" width="114" height="28" rx="14" fill="#000000" fill-opacity="0.34"/>
  <text x="${w * 0.06 + 57}" y="${h * 0.05 + 18}" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="11" font-weight="800" letter-spacing="1.4">${safeStyle}</text>
  <rect x="${w * 0.08}" y="${h * 0.8}" width="${w * 0.84}" height="${h * 0.16}" rx="18" fill="#000000" fill-opacity="0.36"/>
  <text x="${cx}" y="${h * 0.865}" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="${w > 700 ? 28 : 24}" font-weight="800">${safeTitle}</text>
  <text x="${cx}" y="${h * 0.922}" text-anchor="middle" fill="#e2e8f0" opacity="0.9" font-family="system-ui, sans-serif" font-size="13">${safeSub}</text>
</svg>`;

  return {
    svg,
    title,
    caption: `NEO Artwork (${style}) · "${cleanPrompt}"`,
  };
}

export interface FreeVideoScene {
  id: string;
  title: string;
  caption: string;
  narration: string;
  emoji: string;
  visualMotif: 'orbs' | 'waves' | 'stars' | 'grid' | 'rays';
  bgStart: string;
  bgEnd: string;
  accent: string;
  durationSec: number;
}

export function generateFreeVideoStoryboard(prompt: string, style = 'cinematic'): {
  title: string;
  style: string;
  scenes: FreeVideoScene[];
} {
  const clean = prompt.trim().slice(0, 70) || 'Your Creative Story';
  const shortTitle = clean
    .split(/\s+/)
    .slice(0, 5)
    .join(' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const low = `${clean} ${style}`.toLowerCase();
  const palettes: Array<[string, string, string]> = /space|galaxy|star|moon/.test(low)
    ? [
        ['#090d24', '#312e81', '#fde047'],
        ['#1e1b4b', '#0e7490', '#38bdf8'],
        ['#0f172a', '#6d28d9', '#f472b6'],
        ['#020617', '#1d4ed8', '#67e8f9'],
      ]
    : /forest|nature|plant|green|eco/.test(low)
      ? [
          ['#052e16', '#047857', '#fde68a'],
          ['#064e3b', '#0d9488', '#6ee7b7'],
          ['#14532d', '#0284c7', '#bef264'],
          ['#0f172a', '#059669', '#a7f3d0'],
        ]
      : /neon|cyber|tech|future|code/.test(low)
        ? [
            ['#090720', '#581c87', '#22d3ee'],
            ['#172554', '#be185d', '#facc15'],
            ['#0f172a', '#0e7490', '#f472b6'],
            ['#1e1b4b', '#0284c7', '#4ade80'],
          ]
        : [
            ['#1e1b4b', '#4f46e5', '#fbbf24'],
            ['#0f172a', '#0d9488', '#67e8f9'],
            ['#4c1d95', '#db2777', '#fde047'],
            ['#0c4a6e', '#2563eb', '#99f6e4'],
          ];

  const motifs: FreeVideoScene['visualMotif'][] = /neon|cyber|future|tech/.test(low)
    ? ['grid', 'stars', 'rays', 'orbs']
    : ['stars', 'waves', 'orbs', 'rays'];
  const stamp = Date.now();
  return {
    title: shortTitle,
    style,
    scenes: [
      {
        id: `nv_${stamp}_0`,
        title: shortTitle,
        caption: `Stepping into ${clean}`,
        narration: `Let's jump right into ${clean}.`,
        emoji: '✨',
        visualMotif: motifs[0],
        bgStart: palettes[0][0],
        bgEnd: palettes[0][1],
        accent: palettes[0][2],
        durationSec: 2,
      },
      {
        id: `nv_${stamp}_1`,
        title: 'The Core Vision',
        caption: `Bold mood, motion, and energy in frame`,
        narration: `Picture the atmosphere behind ${clean}.`,
        emoji: '💡',
        visualMotif: motifs[1],
        bgStart: palettes[1][0],
        bgEnd: palettes[1][1],
        accent: palettes[1][2],
        durationSec: 2,
      },
      {
        id: `nv_${stamp}_2`,
        title: 'In Full Motion',
        caption: `Every detail blends into one sleek reel`,
        narration: `Colors and rhythm bring it straight to life.`,
        emoji: '🎬',
        visualMotif: motifs[2],
        bgStart: palettes[2][0],
        bgEnd: palettes[2][1],
        accent: palettes[2][2],
        durationSec: 2,
      },
      {
        id: `nv_${stamp}_3`,
        title: 'That’s A Wrap!',
        caption: `NEO Video Studio · Ready to replay`,
        narration: `All done! Replay or download anytime.`,
        emoji: '🚀',
        visualMotif: motifs[3],
        bgStart: palettes[3][0],
        bgEnd: palettes[3][1],
        accent: palettes[3][2],
        durationSec: 2,
      },
    ],
  };
}
