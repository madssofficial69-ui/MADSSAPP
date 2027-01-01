export type LabDiscipline = 'physics' | 'chemistry' | 'biology';
export type GradeBand = 'g1_3' | 'g4_5' | 'g6_8' | 'g9_10' | 'g11_12';

export function gradeNumberToBand(gradeNum: number): GradeBand {
  if (gradeNum <= 3) return 'g1_3';
  if (gradeNum <= 5) return 'g4_5';
  if (gradeNum <= 8) return 'g6_8';
  if (gradeNum <= 10) return 'g9_10';
  return 'g11_12';
}

export interface LetterGradeInfo {
  letter: string;
  gpa: number;
  badgeClass: string;
  summary: string;
}

export function getLetterGrade(pct: number): LetterGradeInfo {
  const safe = Math.max(0, Math.min(100, Math.round(pct)));
  if (safe >= 96) {
    return {
      letter: 'A+',
      gpa: 4.0,
      badgeClass: 'bg-emerald-500 text-white',
      summary: 'Mastery Honors',
    };
  }
  if (safe >= 90) {
    return {
      letter: 'A',
      gpa: 4.0,
      badgeClass: 'bg-emerald-600 text-white',
      summary: 'Excellent Work',
    };
  }
  if (safe >= 85) {
    return {
      letter: 'A-',
      gpa: 3.7,
      badgeClass: 'bg-teal-600 text-white',
      summary: 'Strong Understanding',
    };
  }
  if (safe >= 80) {
    return {
      letter: 'B+',
      gpa: 3.3,
      badgeClass: 'bg-blue-600 text-white',
      summary: 'Proficient Lab Skill',
    };
  }
  if (safe >= 73) {
    return {
      letter: 'B',
      gpa: 3.0,
      badgeClass: 'bg-indigo-600 text-white',
      summary: 'Solid Progress',
    };
  }
  if (safe >= 65) {
    return {
      letter: 'C+',
      gpa: 2.5,
      badgeClass: 'bg-amber-500 text-slate-950',
      summary: 'Developing Mastery',
    };
  }
  if (safe >= 55) {
    return {
      letter: 'C',
      gpa: 2.0,
      badgeClass: 'bg-amber-600 text-white',
      summary: 'Passing Benchmark',
    };
  }
  return {
    letter: 'D',
    gpa: 1.0,
    badgeClass: 'bg-rose-600 text-white',
    summary: 'Needs More Lab Practice',
  };
}

export interface DisciplineGradeRecord {
  actionsDone: number;
  quizScorePct: number | null;
  quizAttempts: number;
  lastUpdatedAt: number;
}

export type LabGradebook = Record<LabDiscipline, DisciplineGradeRecord>;

const GRADEBOOK_KEY = 'madss_lab_gradebook_v1';

export function emptyLabGradebook(): LabGradebook {
  return {
    chemistry: { actionsDone: 0, quizScorePct: null, quizAttempts: 0, lastUpdatedAt: 0 },
    physics: { actionsDone: 0, quizScorePct: null, quizAttempts: 0, lastUpdatedAt: 0 },
    biology: { actionsDone: 0, quizScorePct: null, quizAttempts: 0, lastUpdatedAt: 0 },
  };
}

export function loadLabGradebook(): LabGradebook {
  if (typeof window === 'undefined') return emptyLabGradebook();
  try {
    const raw = window.localStorage.getItem(GRADEBOOK_KEY);
    if (!raw) return emptyLabGradebook();
    const parsed = JSON.parse(raw) as Partial<LabGradebook>;
    const base = emptyLabGradebook();
    (['chemistry', 'physics', 'biology'] as LabDiscipline[]).forEach((k) => {
      if (parsed[k]) {
        base[k] = {
          actionsDone: Math.max(0, Number(parsed[k]?.actionsDone) || 0),
          quizScorePct:
            typeof parsed[k]?.quizScorePct === 'number'
              ? Math.max(0, Math.min(100, Number(parsed[k]?.quizScorePct)))
              : null,
          quizAttempts: Math.max(0, Number(parsed[k]?.quizAttempts) || 0),
          lastUpdatedAt: Number(parsed[k]?.lastUpdatedAt) || 0,
        };
      }
    });
    return base;
  } catch {
    return emptyLabGradebook();
  }
}

export function saveLabGradebook(book: LabGradebook): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GRADEBOOK_KEY, JSON.stringify(book));
  } catch {
    // ignore
  }
}

export function computeDisciplinePercent(rec: DisciplineGradeRecord): number | null {
  if (rec.quizScorePct === null && rec.actionsDone === 0) return null;
  // Lab practical actions earn up to 25 points (4 experiments = full 25% practical credit),
  // Practical Quiz earns up to 75 points. If quiz not taken yet, grade reflects practical completion only when >= 1 action.
  const practicalPts = Math.min(25, rec.actionsDone * 6.25);
  if (rec.quizScorePct === null) {
    return Math.round(Math.min(72, 45 + rec.actionsDone * 6));
  }
  return Math.round(Math.min(100, practicalPts + rec.quizScorePct * 0.75));
}

export interface LabPracticalQuestion {
  q: string;
  options: [string, string, string, string];
  correctIdx: number;
  explanation: string;
}

const LAB_QUIZ_BANK: Record<LabDiscipline, Record<GradeBand, LabPracticalQuestion[]>> = {
  chemistry: {
    g1_3: [
      {
        q: 'What happens when you mix Vinegar and Baking Soda in the beaker?',
        options: ['It freezes solid', 'Fizzy CO₂ gas bubbles zoom up', 'Oil floats silently on top', 'Nothing changes at all'],
        correctIdx: 1,
        explanation: 'Baking soda and vinegar make fizzy carbon dioxide gas bubbles right away!',
      },
      {
        q: 'When you pour Cooking Oil into Water, what happens?',
        options: ['Oil dissolves cleanly', 'Oil turns blue', 'Oil floats as a layer on top', 'Water sparks'],
        correctIdx: 2,
        explanation: 'Oil and water do not mix — oil floats in its own golden top layer.',
      },
      {
        q: 'Which everyday helper lets soap trap greasy oil droplets so water washes them away?',
        options: ['Liquid Soap', 'Table Salt', 'Pure Water', 'Vinegar'],
        correctIdx: 0,
        explanation: 'Soap grabs oil in tiny droplets so water can rinse dirt cleanly!',
      },
    ],
    g4_5: [
      {
        q: 'In the Vinegar + Baking Soda reaction, what happens to the beaker temperature?',
        options: ['It rises by +30°C', 'It cools slightly down', 'It boils immediately', 'It drops to −50°C'],
        correctIdx: 1,
        explanation: 'This fizzy reaction absorbs heat energy (endothermic), so the glass feels cooler.',
      },
      {
        q: 'What happens when Table Salt (NaCl) dissolves in Water?',
        options: ['It sinks as giant rocks forever', 'It bursts into flames', 'The crystals spread evenly as an aqueous solution', 'It forms two oil layers'],
        correctIdx: 2,
        explanation: 'Salt crystals dissolve into evenly distributed ions throughout the water.',
      },
      {
        q: 'How many electrons ring around a Carbon (C) atom with atomic number 6?',
        options: ['2 electrons', '6 electrons', '12 electrons', '16 electrons'],
        correctIdx: 1,
        explanation: 'Carbon (#6) has 6 electrons arranged in shells of 2 and 4.',
      },
    ],
    g6_8: [
      {
        q: 'When strong acid HCl neutralizes strong base NaOH, what is the balanced pH of the resulting NaCl + H₂O?',
        options: ['pH 1.0 (strongly acidic)', 'pH 7.0 (neutral)', 'pH 13.5 (strongly basic)', 'pH 0.0'],
        correctIdx: 1,
        explanation: 'Complete acid–base neutralization balances H⁺ and OH⁻ ions to neutral pH 7.0.',
      },
      {
        q: 'When Iron (Fe) is placed into blue Copper Sulfate (CuSO₄), why does orange copper plate out?',
        options: ['Copper melts from heat', 'Iron is more reactive and displaces Cu²⁺ ions', 'Water evaporates instantly', 'Sulfur turns orange'],
        correctIdx: 1,
        explanation: 'Iron is higher on the reactivity series than copper, so it displaces Cu from solution.',
      },
      {
        q: 'Which gas pops when Magnesium (Mg) strip reacts with Hydrochloric Acid (HCl)?',
        options: ['Oxygen gas (O₂)', 'Hydrogen gas (H₂)', 'Nitrogen gas (N₂)', 'Helium gas (He)'],
        correctIdx: 1,
        explanation: 'Active metals reacting with acids liberate flammable H₂(g) bubbles.',
      },
    ],
    g9_10: [
      {
        q: 'Mixing clear Silver Nitrate (AgNO₃) and Table Salt (NaCl) instantly forms white snowy solid:',
        options: ['AgCl↓ precipitate', 'NaNO₃↓ metal crystal', 'O₂ gas foam', 'Pure silver bar'],
        correctIdx: 0,
        explanation: 'Double displacement produces insoluble silver chloride: Ag⁺(aq) + Cl⁻(aq) → AgCl(s).',
      },
      {
        q: 'Adding NaOH to Copper(II) Sulfate (CuSO₄) forms a deep blue precipitate with formula:',
        options: ['CuCl₂', 'Cu(OH)₂↓', 'Na₂O', 'CuO₂'],
        correctIdx: 1,
        explanation: 'Copper(II) ions combine with hydroxide ions to form insoluble Cu(OH)₂↓.',
      },
      {
        q: 'Which Periodic Explorer group contains Silicon (Si, 2·8·4) used in chips and solar cells?',
        options: ['Noble Gas', 'Alkali Metal', 'Metalloid', 'Halogen'],
        correctIdx: 2,
        explanation: 'Silicon is a classic semiconductor metalloid with 4 valence electrons.',
      },
    ],
    g11_12: [
      {
        q: 'Why does elemental Sodium (Na) explode with +34°C enthalpy spike in water?',
        options: ['High ionization energy resists reaction', 'Low 1st ionization energy (496 kJ/mol) drives rapid H₂ redox evolution', 'Endothermic lattice hydration dominates', 'Hydrogen bonding stops electron transfer'],
        correctIdx: 1,
        explanation: 'Sodium’s low ionization energy (E° = −2.71 V) violently reduces water and ignites evolved H₂.',
      },
      {
        q: 'Why does Magnesium react very slowly with cold water compared to Sodium?',
        options: ['Passivating insoluble Mg(OH)₂ surface film slows cold-water kinetics', 'Mg is a noble gas', 'Mg has higher density than gold', 'Cold water freezes Mg²⁺'],
        correctIdx: 0,
        explanation: 'A thin Mg(OH)₂ film passivates the metal surface in cold water.',
      },
      {
        q: 'Adding excess HCl to Liquid Soap (R-COONa) yields cloudy flakes because:',
        options: ['Sodium metal precipitates', 'Protonation converts carboxylate salt into poorly soluble carboxylic acid (R-COOH)', 'Micelles ionize into gas', 'Soap turns into NaOH'],
        correctIdx: 1,
        explanation: 'Acid protonates R-COO⁻ into insoluble fatty acid precipitates.',
      },
    ],
  },
  physics: {
    g1_3: [
      {
        q: 'Where does a tossed ball travel farthest if you throw it with the same push?',
        options: ['On Jupiter', 'On Earth', 'On the Moon', 'Nowhere'],
        correctIdx: 2,
        explanation: 'The Moon has gentle gravity (1.62 m/s²), so the ball stays in the air much longer!',
      },
      {
        q: 'What happens to a sound wave when you pull its Wave Height (Amplitude) taller?',
        options: ['The sound gets louder', 'The sound disappears', 'The pendulum stops', 'Gravity drops'],
        correctIdx: 0,
        explanation: 'Taller waves carry more push and make louder sounds!',
      },
      {
        q: 'Which swings back and forth faster: a very short playground swing string or a very long one?',
        options: ['Long string swings faster', 'Short string swings faster', 'Both are stuck', 'Neither swings'],
        correctIdx: 1,
        explanation: 'A shorter pendulum string finishes each back-and-forth swing quicker.',
      },
    ],
    g4_5: [
      {
        q: 'During a pendulum swing, at which point is Kinetic Energy (speed) highest?',
        options: ['At the highest top corner', 'At the bottom middle of the swing', 'Only when stopped', 'Halfway off the beam'],
        correctIdx: 1,
        explanation: 'At the bottom center, stored height energy has turned into maximum speed!',
      },
      {
        q: 'In the Circuit Lab, what does increasing Resistance (Ω) do to current flow?',
        options: ['Speeds flow up infinitely', 'Squeezes flow down and dims bulb', 'Reverses battery polarity', 'Increases voltage'],
        correctIdx: 1,
        explanation: 'Higher resistance opposes electric current flow.',
      },
      {
        q: 'Increasing sound wave frequency (waves per second) changes what property?',
        options: ['Higher musical pitch', 'Heavier cannonball', 'Lower gravity', 'Shorter string'],
        correctIdx: 0,
        explanation: 'More waves per second produce a higher-pitched note.',
      },
    ],
    g6_8: [
      {
        q: 'With a 12 V battery and a 6 Ω resistor, what current I flows through the circuit (Ohm’s Law)?',
        options: ['72 A', '0.5 A', '2.0 A', '18 A'],
        correctIdx: 2,
        explanation: 'Ohm’s Law gives I = V / R = 12 V / 6 Ω = 2.0 A.',
      },
      {
        q: 'On flat ground with no air drag, which launch angle maximizes horizontal projectile range?',
        options: ['15°', '45°', '75°', '89°'],
        correctIdx: 1,
        explanation: '45° balances upward flight time and forward horizontal velocity equally.',
      },
      {
        q: 'If fundamental frequency is 2.0 Hz, what is the 2nd harmonic shown in gold on the Wave Scope?',
        options: ['1.0 Hz', '2.0 Hz', '4.0 Hz', '8.0 Hz'],
        correctIdx: 2,
        explanation: 'The 2nd harmonic oscillates at double the fundamental frequency (2 × 2.0 = 4.0 Hz).',
      },
    ],
    g9_10: [
      {
        q: 'In the pendulum formula T = 2π√(L / g), what barely affects the small-angle period T?',
        options: ['String length L', 'Gravity g', 'Starting swing angle / bob mass', 'Both L and g'],
        correctIdx: 2,
        explanation: 'Small-angle SHM period depends only on length L and local gravity g.',
      },
      {
        q: 'A 18 V source across a 4 Ω resistor draws 4.5 A. What thermal power P = V·I is dissipated?',
        options: ['4.5 W', '22 W', '81 W', '36 W'],
        correctIdx: 2,
        explanation: 'Electrical power P = V · I = 18 V × 4.5 A = 81 W (overheating past 4 A!).',
      },
      {
        q: 'For a 4.0 Hz wave, what is its wave period T = 1 / f?',
        options: ['4.0 s', '0.50 s', '0.25 s', '2.0 s'],
        correctIdx: 2,
        explanation: 'Period is the reciprocal of frequency: T = 1 / 4.0 Hz = 0.25 s.',
      },
    ],
    g11_12: [
      {
        q: 'In projectile kinematics R = (v²·sin 2θ) / g, launching on Jupiter (g = 24.79 m/s²) vs Earth (9.81) does what to range?',
        options: ['Increases range ~2.5×', 'Reduces range by factor ~2.53×', 'Keeps range identical', 'Makes flight time infinite'],
        correctIdx: 1,
        explanation: 'Since R ∝ 1/g, 24.79/9.81 ≈ 2.53× higher gravity cuts horizontal range accordingly.',
      },
      {
        q: 'How does acoustic intensity I scale with amplitude A and angular frequency ω?',
        options: ['I ∝ A · ω', 'I ∝ A² · ω²', 'I ∝ 1 / A', 'I is independent of A'],
        correctIdx: 1,
        explanation: 'Harmonic wave energy density and intensity are proportional to A²·ω².',
      },
      {
        q: 'What is the angular frequency ω of a simple pendulum of length L under gravity g?',
        options: ['ω = g · L', 'ω = √(L / g)', 'ω = √(g / L)', 'ω = 2π / g'],
        correctIdx: 2,
        explanation: 'From θ″ + (g/L)sinθ ≈ 0, natural angular frequency is ω = √(g / L).',
      },
    ],
  },
  biology: {
    g1_3: [
      {
        q: 'Which green cell part acts like tiny solar panels turning sunlight into plant food?',
        options: ['Chloroplast', 'Vacuole', 'Nucleoid', 'Plasmid'],
        correctIdx: 0,
        explanation: 'Chloroplasts give leaves their green color and capture sunlight!',
      },
      {
        q: 'Which organelle is the powerhouse battery turning food into cell energy?',
        options: ['Golgi Body', 'Mitochondria', 'Cell Wall', 'Flagellum'],
        correctIdx: 1,
        explanation: 'Mitochondria are the powerhouse of the cell!',
      },
      {
        q: 'What happens to your heartbeat when you switch from Sleep to Sprint?',
        options: ['It slows down to 20 bpm', 'It beats much faster to pump oxygen', 'It freezes', 'It stays the exact same'],
        correctIdx: 1,
        explanation: 'Moving fast needs extra fuel & oxygen, so your heart beats faster!',
      },
    ],
    g4_5: [
      {
        q: 'Why does a plant cell have a huge water-filled Vacuole while animal cells do not?',
        options: ['To swim in oceans', 'To hold water pressure so plant stems stand tall', 'To hide DNA outside', 'To make electricity'],
        correctIdx: 1,
        explanation: 'The large central vacuole stores water and keeps plant stems firm.',
      },
      {
        q: 'In DNA letter pairing, which letter ALWAYS pairs with A (Adenine)?',
        options: ['C', 'G', 'T', 'U only in skin'],
        correctIdx: 2,
        explanation: 'In double-stranded DNA, A pairs with T and G pairs with C.',
      },
      {
        q: 'If Sunlight is set to 90% and Water to 80%, but CO₂ is only 15%, which factor limits O₂ bubbles?',
        options: ['Sunlight', 'Water', 'CO₂ Air', 'Soil salt'],
        correctIdx: 2,
        explanation: 'The lowest available ingredient acts as the bottleneck limiting output.',
      },
    ],
    g6_8: [
      {
        q: 'How is a Bacteria cell structurally different from Plant and Animal cells?',
        options: ['Bacteria have no ribosomes', 'Bacteria DNA floats freely in a Nucleoid without a nucleus', 'Bacteria contain giant chloroplasts', 'Bacteria have no DNA'],
        correctIdx: 1,
        explanation: 'Prokaryotic bacteria keep circular DNA in an unbound nucleoid region.',
      },
      {
        q: 'When transcribing DNA into single-strand mRNA, base T is replaced by:',
        options: ['C', 'G', 'U (Uracil)', 'A'],
        correctIdx: 2,
        explanation: 'RNA uses Uracil (U) paired with Adenine (A) instead of Thymine (T).',
      },
      {
        q: 'Which organelle modifies, tags, and ships finished proteins around the cell?',
        options: ['Golgi Body', 'Vacuole', 'Plasmid Ring', 'Membrane pore'],
        correctIdx: 0,
        explanation: 'The Golgi body acts as the cell’s protein-packaging and shipping hub.',
      },
    ],
    g9_10: [
      {
        q: 'Where do oxidative phosphorylation and the Krebs cycle generate bulk ATP?',
        options: ['Mitochondria inner cristae', 'Ribosome tunnel', 'Central vacuole', 'Plasmid ring'],
        correctIdx: 0,
        explanation: 'Mitochondria inner cristae host the electron transport chain & ATP synthase.',
      },
      {
        q: 'What cardiac pacemaker speeds up heart rate from 58 bpm to 172 bpm during exercise?',
        options: ['Sinoatrial (SA) node', 'Bronchiole valve', 'Golgi cisternae', 'Alveoli wall'],
        correctIdx: 0,
        explanation: 'Sympathetic nervous output accelerates firing of the SA node pacemaker.',
      },
      {
        q: 'How many mRNA nucleotides form one codon read by ribosomes?',
        options: ['1 base', '2 bases', '3 bases', '6 bases'],
        correctIdx: 2,
        explanation: 'Each triplet codon of 3 RNA bases specifies a specific amino acid or Stop signal.',
      },
    ],
    g11_12: [
      {
        q: 'Under Blackman’s Law of Limiting Factors, if Sunlight = 55%, CO₂ = 45%, Water = 70%, net O₂ rate equals:',
        options: ['70% (Water)', '56.7% (Mean)', '45% (CO₂ bottleneck)', '100%'],
        correctIdx: 2,
        explanation: 'Net rate is strictly bounded by the most limiting resource: min(55, 45, 70) = 45%.',
      },
      {
        q: 'At 172 bpm during sprint exertion, what is the approximate R–R / QRS cardiac cycle period?',
        options: ['1.03 s', '0.35 s', '2.86 s', '0.12 s'],
        correctIdx: 1,
        explanation: 'Period = 60 s / 172 beats ≈ 0.35 seconds per beat.',
      },
      {
        q: 'Which mRNA sequence always codes for Met (Start) to initiate ribosomal translation?',
        options: ['UAA', 'AUG', 'GGC', 'UUU'],
        correctIdx: 1,
        explanation: 'AUG is the universal eukaryotic/prokaryotic start codon encoding Methionine.',
      },
    ],
  },
};

export function getLabQuestions(discipline: LabDiscipline, band: GradeBand): LabPracticalQuestion[] {
  return LAB_QUIZ_BANK[discipline][band];
}
