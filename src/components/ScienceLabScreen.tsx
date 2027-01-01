import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Atom,
  Award,
  Beaker,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Dna,
  FlaskConical,
  GraduationCap,
  Leaf,
  Microscope,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Waves,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { playCorrect, playSwitch, playTap, playVictory, playWrong } from '../lib/sounds';
import {
  computeDisciplinePercent,
  emptyLabGradebook,
  getLabQuestions,
  getLetterGrade,
  gradeNumberToBand,
  loadLabGradebook,
  saveLabGradebook,
  type GradeBand,
  type LabDiscipline,
  type LabGradebook,
} from '../lib/labGrading';
import { Chemistry3DChamber } from './Chemistry3DChamber';

interface ScienceLabScreenProps {
  onAskMork: (prompt: string) => void;
}

const GRADE_STORAGE_KEY = 'madss_lab_grade_band';
const GRADE_NUM_STORAGE_KEY = 'madss_lab_grade_number';

const GRADE_OPTIONS: Array<{ id: GradeBand; label: string; short: string; focus: string; kitName: string }> = [
  { id: 'g1_3', label: 'Grades 1–3', short: 'G1–3', focus: 'Fun visuals & simple discoveries', kitName: 'Kitchen Magic Kit' },
  { id: 'g4_5', label: 'Grades 4–5', short: 'G4–5', focus: 'Cause, effect & everyday science', kitName: 'Everyday Discovery Kit' },
  { id: 'g6_8', label: 'Grades 6–8', short: 'G6–8', focus: 'Core laws, pH & balanced clues', kitName: 'Middle Lab Kit' },
  { id: 'g9_10', label: 'Grades 9–10', short: 'G9–10', focus: 'Equations, ΔT & limiting factors', kitName: 'High School Reagent Kit' },
  { id: 'g11_12', label: 'Grades 11–12', short: 'G11–12', focus: 'Full mechanisms & formulas', kitName: 'Senior Synthesis Kit' },
];

const GRADE_SUBSTANCE_IDS: Record<GradeBand, string[]> = {
  g1_3: ['water', 'vinegar', 'soda', 'lemon', 'soap', 'oil'],
  g4_5: ['water', 'vinegar', 'soda', 'lemon', 'soap', 'oil', 'nacl', 'fe'],
  g6_8: ['water', 'vinegar', 'soda', 'lemon', 'soap', 'oil', 'nacl', 'fe', 'hcl', 'naoh', 'mg', 'cuso4'],
  g9_10: ['water', 'vinegar', 'soda', 'lemon', 'soap', 'oil', 'nacl', 'fe', 'hcl', 'naoh', 'mg', 'cuso4', 'agno3'],
  g11_12: ['water', 'vinegar', 'soda', 'lemon', 'soap', 'oil', 'nacl', 'fe', 'hcl', 'naoh', 'mg', 'cuso4', 'agno3', 'na'],
};

const GRADE_ELEMENT_LIMIT: Record<GradeBand, number> = {
  g1_3: 6,
  g4_5: 10,
  g6_8: 14,
  g9_10: 17,
  g11_12: 20,
};

function gradeValue<T>(
  grade: GradeBand,
  levels: { g1_3: T; g4_5: T; g6_8: T; g9_10: T; g11_12: T }
): T {
  return levels[grade];
}

function gradeExplain(
  grade: GradeBand,
  copy: {
    g1_3?: string;
    g4_5?: string;
    g6_8?: string;
    g9_10?: string;
    g11_12?: string;
    simple: string;
    mid: string;
    advanced: string;
  }
): string {
  switch (grade) {
    case 'g1_3':
      return copy.g1_3 ?? `🌟 Fun Discovery: ${copy.simple}`;
    case 'g4_5':
      return copy.g4_5 ?? `🔎 Cause & Effect: ${copy.simple} (${copy.mid.split('.')[0]}.)`;
    case 'g6_8':
      return copy.g6_8 ?? copy.mid;
    case 'g9_10':
      return copy.g9_10 ?? `${copy.mid} · Formula: ${copy.advanced}`;
    case 'g11_12':
      return copy.g11_12 ?? copy.advanced;
  }
}

// =========================================================================
// CHEMISTRY: MIX-ANYTHING SANDBOX DATA (14 REAL SUBSTANCES)
// =========================================================================
interface Substance {
  id: string;
  name: string;
  formula: string;
  color: string;
  ph: number;
  kind: 'liquid' | 'acid' | 'base' | 'salt' | 'metal' | 'everyday';
  emoji: string;
}

const SUBSTANCES: Substance[] = [
  { id: 'water', name: 'Water', formula: 'H₂O', color: '#38bdf8', ph: 7, kind: 'liquid', emoji: '💧' },
  { id: 'vinegar', name: 'Vinegar', formula: 'CH₃COOH', color: '#fde68a', ph: 2.8, kind: 'acid', emoji: '🍶' },
  { id: 'soda', name: 'Baking Soda', formula: 'NaHCO₃', color: '#f8fafc', ph: 8.4, kind: 'base', emoji: '🧂' },
  { id: 'hcl', name: 'Hydrochloric Acid', formula: 'HCl', color: '#fef08a', ph: 1.0, kind: 'acid', emoji: '⚗️' },
  { id: 'naoh', name: 'Sodium Hydroxide', formula: 'NaOH', color: '#c4b5fd', ph: 13.5, kind: 'base', emoji: '🧪' },
  { id: 'lemon', name: 'Lemon Juice', formula: 'C₆H₈O₇', color: '#facc15', ph: 2.2, kind: 'acid', emoji: '🍋' },
  { id: 'soap', name: 'Liquid Soap', formula: 'R-COONa', color: '#67e8f9', ph: 9.2, kind: 'everyday', emoji: '🧼' },
  { id: 'oil', name: 'Cooking Oil', formula: 'Lipid', color: '#fbbf24', ph: 7, kind: 'everyday', emoji: '🛢️' },
  { id: 'nacl', name: 'Table Salt', formula: 'NaCl', color: '#e2e8f0', ph: 7, kind: 'salt', emoji: '🧂' },
  { id: 'agno3', name: 'Silver Nitrate', formula: 'AgNO₃', color: '#cbd5e1', ph: 6.2, kind: 'salt', emoji: '✨' },
  { id: 'cuso4', name: 'Copper Sulfate', formula: 'CuSO₄', color: '#2563eb', ph: 4.8, kind: 'salt', emoji: '💎' },
  { id: 'fe', name: 'Iron Filings', formula: 'Fe', color: '#64748b', ph: 7, kind: 'metal', emoji: '🧲' },
  { id: 'na', name: 'Sodium Metal', formula: 'Na', color: '#94a3b8', ph: 7, kind: 'metal', emoji: '⚡' },
  { id: 'mg', name: 'Magnesium Strip', formula: 'Mg', color: '#f1f5f9', ph: 7, kind: 'metal', emoji: '🔥' },
];

type RxnEffect = 'fizz' | 'sparks' | 'precipitate' | 'layers' | 'foam' | 'glow' | 'smoke' | 'calm';

interface MixOutcome {
  title: string;
  equation: string;
  color: string;
  layerColor?: string;
  particleColor: string;
  effect: RxnEffect;
  tempDelta: number; // °C change from 22°C
  ph: number;
  tag: string;
  simple: string;
  mid: string;
  advanced: string;
}

function getPhColor(ph: number): string {
  if (ph <= 2.5) return '#ef4444';
  if (ph <= 4.5) return '#f97316';
  if (ph <= 6.2) return '#eab308';
  if (ph <= 7.8) return '#22c55e';
  if (ph <= 10.2) return '#3b82f6';
  return '#9333ea';
}

function mixSubstances(a: Substance, b: Substance): MixOutcome {
  if (a.id === b.id) {
    return {
      title: `Pure ${a.name}`,
      equation: `${a.formula} + ${a.formula} → ${a.formula} (no reaction)`,
      color: a.color,
      particleColor: '#ffffff',
      effect: 'calm',
      tempDelta: 0,
      ph: a.ph,
      tag: 'No Change',
      simple: `Mixing ${a.name} with itself just makes more ${a.name}!`,
      mid: `Identical substances do not react chemically — you just increased the volume.`,
      advanced: `Homogeneous single-component sample (${a.formula}); ΔH = 0 kJ/mol, pH remains ${a.ph.toFixed(1)}.`,
    };
  }

  const key = [a.id, b.id].sort().join('+');

  const known: Record<string, MixOutcome> = {
    'hcl+naoh': {
      title: 'Acid + Base Neutralization',
      equation: 'HCl + NaOH → NaCl + H₂O + heat',
      color: '#10b981',
      particleColor: '#a7f3d0',
      effect: 'smoke',
      tempDelta: 14,
      ph: 7.0,
      tag: 'Exothermic',
      simple: 'A strong acid and strong base cancel each other out into warm salt water!',
      mid: 'Neutralization forms neutral salt (NaCl) and water, releasing heat energy.',
      advanced: 'H⁺(aq) + OH⁻(aq) → H₂O(l); ΔH° ≈ −57.3 kJ/mol. Equivalence point hits pH 7.0.',
    },
    'soda+vinegar': {
      title: 'Volcano Fizz Reaction',
      equation: 'NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑',
      color: '#f59e0b',
      particleColor: '#fef08a',
      effect: 'fizz',
      tempDelta: -5,
      ph: 6.4,
      tag: 'Endothermic Fizz',
      simple: 'Bubbles zoom up like a volcano! It feels cooler when you touch the glass.',
      mid: 'Baking soda and vinegar release rapid carbon dioxide gas bubbles and absorb heat.',
      advanced: 'Proton transfer generates unstable H₂CO₃, decomposing to CO₂(g) + H₂O(l); ΔH > 0 (cools solution).',
    },
    'lemon+soda': {
      title: 'Citrus Fizz Pop',
      equation: '3NaHCO₃ + C₆H₈O₇ → Na₃C₆H₅O₇ + 3H₂O + 3CO₂↑',
      color: '#facc15',
      particleColor: '#fef9c3',
      effect: 'fizz',
      tempDelta: -4,
      ph: 6.1,
      tag: 'Gas Evolution',
      simple: 'Lemon juice and baking soda make tangy fizzy bubbles — just like fizzy soda pop!',
      mid: 'Citric acid reacts with bicarbonate to create CO₂ gas bubbles.',
      advanced: 'Triprotic citric acid donates 3 H⁺ equivalents per mole to neutralize 3 moles of HCO₃⁻.',
    },
    'hcl+soda': {
      title: 'Rapid Acid Effervescence',
      equation: 'NaHCO₃ + HCl → NaCl + H₂O + CO₂↑',
      color: '#fb923c',
      particleColor: '#fed7aa',
      effect: 'foam',
      tempDelta: -2,
      ph: 5.5,
      tag: 'Vigorous Fizz',
      simple: 'WHOOSH! Huge foamy bubbles shoot up fast because HCl is a very strong acid.',
      mid: 'Strong acid attacks bicarbonate rapidly, filling the beaker with CO₂ foam.',
      advanced: 'Fast acid-carbonate kinetics yield vigorous CO₂ evolution with near-complete dissociation of HCl.',
    },
    'agno3+nacl': {
      title: 'Snowy White Precipitate',
      equation: 'AgNO₃ + NaCl → AgCl↓ + NaNO₃',
      color: '#94a3b8',
      particleColor: '#ffffff',
      effect: 'precipitate',
      tempDelta: 1,
      ph: 6.8,
      tag: 'Precipitation',
      simple: 'Two clear liquids turn into falling white snowflakes inside the beaker!',
      mid: 'A double-displacement reaction creates solid white silver chloride (AgCl) that sinks.',
      advanced: 'Ag⁺(aq) + Cl⁻(aq) → AgCl(s); Ksp ≈ 1.8 × 10⁻¹⁰, driving instantaneous nucleation.',
    },
    'cuso4+fe': {
      title: 'Copper Plating Replacement',
      equation: 'Fe + CuSO₄ → FeSO₄ + Cu↓',
      color: '#10b981',
      particleColor: '#d97706',
      effect: 'precipitate',
      tempDelta: 6,
      ph: 5.6,
      tag: 'Displacement',
      simple: 'The blue liquid turns green and shiny orange copper flakes settle at the bottom!',
      mid: 'Iron is more reactive than copper, so it kicks copper out of the blue solution.',
      advanced: 'Redox single-displacement: Fe → Fe²⁺ + 2e⁻ (ox), Cu²⁺ + 2e⁻ → Cu(s) (red); E°cell = +0.78 V.',
    },
    'na+water': {
      title: 'Explosive Alkali Reaction!',
      equation: '2Na + 2H₂O → 2NaOH + H₂↑ + sparks',
      color: '#8b5cf6',
      particleColor: '#fef08a',
      effect: 'sparks',
      tempDelta: 34,
      ph: 13.0,
      tag: 'Violent Exothermic',
      simple: 'BOOM! Sparks fly and purple smoke rises as sodium zooms across the water!',
      mid: 'Sodium violently releases flammable hydrogen gas and turns water strongly basic (NaOH).',
      advanced: 'Rapid alkali oxidation (E° = −2.71 V) releases enough enthalpy to ignite evolved H₂(g).',
    },
    'hcl+na': {
      title: 'Extreme Acid + Alkali Flash!',
      equation: '2Na + 2HCl → 2NaCl + H₂↑ + heat',
      color: '#f43f5e',
      particleColor: '#fde047',
      effect: 'sparks',
      tempDelta: 46,
      ph: 6.5,
      tag: 'High Energy',
      simple: 'Flash sparks! Never mix metal sodium and strong acid in real life!',
      mid: 'Violent reaction rapidly blasts out hot hydrogen gas and leaves salty NaCl behind.',
      advanced: 'Highly exothermic redox reaction (ΔH ≪ 0) with violent H₂ gas ignition risk.',
    },
    'hcl+mg': {
      title: 'Magnesium Hydrogen Fizz',
      equation: 'Mg + 2HCl → MgCl₂ + H₂↑',
      color: '#38bdf8',
      particleColor: '#e0f2fe',
      effect: 'fizz',
      tempDelta: 18,
      ph: 4.0,
      tag: 'Exothermic Metal+Acid',
      simple: 'Tiny bright bubbles rocket off the shiny magnesium strip and warm the glass!',
      mid: 'Active metal reacts with acid to create hydrogen gas bubbles and warm MgCl₂.',
      advanced: 'Mg(s) + 2H⁺(aq) → Mg²⁺(aq) + H₂(g); gas confirmed via classic "pop" ignition test.',
    },
    'mg+water': {
      title: 'Slow Steam Oxidation',
      equation: 'Mg + 2H₂O → Mg(OH)₂ + H₂↑',
      color: '#93c5fd',
      particleColor: '#f8fafc',
      effect: 'glow',
      tempDelta: 5,
      ph: 9.8,
      tag: 'Slow Reaction',
      simple: 'A few tiny bubbles appear slowly as magnesium gently glows in water.',
      mid: 'Magnesium reacts very slowly with cold water, forming slightly basic Mg(OH)₂.',
      advanced: 'Passivating Mg(OH)₂ surface layer slows cold-water kinetics; hot steam reacts far faster.',
    },
    'oil+water': {
      title: 'Immiscible Layers',
      equation: 'Oil + H₂O → 2 separated layers',
      color: '#0ea5e9',
      layerColor: '#fbbf24',
      particleColor: '#fde68a',
      effect: 'layers',
      tempDelta: 0,
      ph: 7.0,
      tag: 'Physical Separation',
      simple: 'Oil floats right on top of water — they refuse to mix even when shaken!',
      mid: 'Oil is less dense and nonpolar while water is polar, so they form two separate layers.',
      advanced: 'Hydrophobic exclusion driven by entropy prevents lipid-water miscibility; ρ_oil < ρ_water.',
    },
    'oil+soap': {
      title: 'Soap Emulsion!',
      equation: 'Soap + Oil → Micelles (clean mixture)',
      color: '#67e8f9',
      particleColor: '#fef08a',
      effect: 'foam',
      tempDelta: 0,
      ph: 8.6,
      tag: 'Emulsification',
      simple: 'Soap grabs the greasy oil drops so water can wash them away! That’s why soap cleans hands.',
      mid: 'Soap molecules surround oil droplets in tiny bubbles called micelles.',
      advanced: 'Amphiphilic surfactants bridge hydrophobic lipid tails with polar solvent water via micelle formation.',
    },
    'cuso4+naoh': {
      title: 'Deep Blue Gel Precipitate',
      equation: 'CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄',
      color: '#1d4ed8',
      particleColor: '#60a5fa',
      effect: 'precipitate',
      tempDelta: 4,
      ph: 10.6,
      tag: 'Precipitation',
      simple: 'A thick bright-blue jelly cloud forms and drifts down inside the beaker!',
      mid: 'Copper ions join hydroxide ions to make solid blue copper(II) hydroxide.',
      advanced: 'Cu²⁺(aq) + 2OH⁻(aq) → Cu(OH)₂(s); textbook qualitative test for transition-metal Cu²⁺.',
    },
    'soap+water': {
      title: 'Soapy Bubble Solution',
      equation: 'Soap + H₂O → Surfactant Foam',
      color: '#22d3ee',
      particleColor: '#ffffff',
      effect: 'foam',
      tempDelta: 0,
      ph: 8.2,
      tag: 'Physical Foam',
      simple: 'Lots of soft foamy bubbles float to the top — great for blowing bubbles!',
      mid: 'Soap lowers water surface tension, letting air trap inside thin elastic bubble films.',
      advanced: 'Reduced surface tension stabilizes gas-liquid interfaces, producing persistent colloidal foam.',
    },
    'hcl+soap': {
      title: 'Neutralized Cloudy Soap',
      equation: 'R-COONa + HCl → R-COOH↓ + NaCl',
      color: '#bae6fd',
      particleColor: '#f8fafc',
      effect: 'precipitate',
      tempDelta: 2,
      ph: 3.4,
      tag: 'Cloudy Curd',
      simple: 'The soap stops bubbling and turns cloudy with white floating flakes.',
      mid: 'Acid turns soluble soap into insoluble fatty acid flakes.',
      advanced: 'Protonation of carboxylate salts precipitates poorly soluble carboxylic acids (R-COOH).',
    },
  };

  if (known[key]) return known[key];

  // Smart fallback for ANY other pair so literally EVERY combination reacts clearly!
  const avgPh = Number(((a.ph + b.ph) / 2).toFixed(1));
  if ((a.kind === 'acid' && b.kind === 'base') || (a.kind === 'base' && b.kind === 'acid')) {
    return {
      title: `${a.name} + ${b.name} Neutralization`,
      equation: `${a.formula} + ${b.formula} → Salt + H₂O + heat`,
      color: '#14b8a6',
      particleColor: '#ccfbf1',
      effect: 'fizz',
      tempDelta: 8,
      ph: avgPh,
      tag: 'Acid–Base Reaction',
      simple: `Acid and base react together, warming up with gentle fizzing!`,
      mid: `Mixing acidic ${a.name} and basic ${b.name} shifts pH toward neutral (${avgPh}).`,
      advanced: `Acid–base proton transfer yields ionic salt + H₂O; final estimated pH ≈ ${avgPh}.`,
    };
  }
  if ((a.kind === 'metal' && b.kind === 'acid') || (a.kind === 'acid' && b.kind === 'metal')) {
    return {
      title: `${a.name} + ${b.name} Gas Bubbles`,
      equation: `Metal + Acid → Metal Salt + H₂↑`,
      color: '#38bdf8',
      particleColor: '#f8fafc',
      effect: 'fizz',
      tempDelta: 11,
      ph: Math.min(6.2, avgPh + 1.5),
      tag: 'Hydrogen Gas',
      simple: `Tiny gas bubbles race up off the metal and warm the beaker!`,
      mid: `The acid gently dissolves the metal surface, releasing hydrogen gas bubbles.`,
      advanced: `Redox reaction oxidizes metal atoms to cations while reducing H⁺ to H₂(g).`,
    };
  }
  if (a.id === 'oil' || b.id === 'oil') {
    const other = a.id === 'oil' ? b : a;
    return {
      title: `Oil floats on ${other.name}`,
      equation: `Oil + ${other.formula} → 2 layers`,
      color: other.color,
      layerColor: '#f59e0b',
      particleColor: '#fde68a',
      effect: 'layers',
      tempDelta: 0,
      ph: other.ph,
      tag: 'Layer Separation',
      simple: `The golden oil sits right on top of ${other.name} without mixing!`,
      mid: `Because oil is nonpolar and less dense, it separates above ${other.name}.`,
      advanced: `Immiscible liquid-liquid phase split governed by polarity difference and density gradient.`,
    };
  }
  if (a.id === 'soap' || b.id === 'soap') {
    const other = a.id === 'soap' ? b : a;
    return {
      title: `Foamy ${other.name} Mix`,
      equation: `Soap + ${other.formula} → Surfactant foam`,
      color: '#22d3ee',
      particleColor: '#e0f2fe',
      effect: 'foam',
      tempDelta: 0,
      ph: avgPh,
      tag: 'Bubbly Mix',
      simple: `Soft bubbly foam swirls over the top of the ${other.name.toLowerCase()}!`,
      mid: `Soap lowers surface tension in ${other.name}, trapping air as foam.`,
      advanced: `Colloidal foam stabilization alters surface tension; approximate mixture pH ${avgPh}.`,
    };
  }
  if (a.kind === 'salt' && b.id === 'water') {
    return {
      title: `Dissolved ${a.name} Solution`,
      equation: `${a.formula}(s) + H₂O → ${a.formula}(aq)`,
      color: a.color,
      particleColor: '#e0f2fe',
      effect: 'glow',
      tempDelta: -1,
      ph: a.ph,
      tag: 'Aqueous Solution',
      simple: `The crystals disappear into the water and spread evenly everywhere!`,
      mid: `${a.name} dissolves into free-moving ions inside water.`,
      advanced: `Ionic hydration overcomes crystal lattice energy, yielding a conductive aqueous electrolyte.`,
    };
  }
  if (b.kind === 'salt' && a.id === 'water') {
    return mixSubstances(b, a);
  }
  if (a.id === 'na' || b.id === 'na') {
    return {
      title: 'Sodium Sparks & Smoke!',
      equation: `2Na + ${a.id === 'na' ? b.formula : a.formula} → exothermic burst`,
      color: '#a855f7',
      particleColor: '#fef08a',
      effect: 'sparks',
      tempDelta: 26,
      ph: 11.4,
      tag: 'Reactive Alkali',
      simple: `Bright sparks pop inside the glass — sodium metal is super reactive!`,
      mid: `Alkali metal sodium violently loses its outer electron to react with nearby liquid/moisture.`,
      advanced: `Low first ionization energy (496 kJ/mol) makes elemental Na rapidly reactive and strongly reducing.`,
    };
  }

  return {
    title: `${a.name} & ${b.name} Mixture`,
    equation: `${a.formula} + ${b.formula} → blended mixture`,
    color: a.kind === 'metal' ? b.color : a.color,
    particleColor: '#e2e8f0',
    effect: 'calm',
    tempDelta: 0,
    ph: avgPh,
    tag: 'Physical Blend',
    simple: `${a.name} and ${b.name} swirl together calmly without making big bubbles or sparks.`,
    mid: `They form a gentle mixture at pH ${avgPh.toFixed(1)} with no vigorous chemical reaction.`,
    advanced: `No spontaneous redox or acid–base driving force detected; estimated composite pH ${avgPh.toFixed(1)}.`,
  };
}

// =========================================================================
// PERIODIC ELEMENTS & BIOLOGY CONSTANTS
// =========================================================================
interface ElementInfo {
  z: number;
  sym: string;
  name: string;
  mass: string;
  group: 'Nonmetal' | 'Noble Gas' | 'Alkali' | 'Alkaline' | 'Transition' | 'Metalloid' | 'Halogen' | 'Metal';
  shells: number[];
  use: string;
}

const ELEMENTS: ElementInfo[] = [
  { z: 1, sym: 'H', name: 'Hydrogen', mass: '1.008', group: 'Nonmetal', shells: [1], use: 'Stars, water & rocket fuel' },
  { z: 2, sym: 'He', name: 'Helium', mass: '4.003', group: 'Noble Gas', shells: [2], use: 'Floating balloons & MRI cooling' },
  { z: 3, sym: 'Li', name: 'Lithium', mass: '6.94', group: 'Alkali', shells: [2, 1], use: 'Phone & EV batteries' },
  { z: 6, sym: 'C', name: 'Carbon', mass: '12.01', group: 'Nonmetal', shells: [2, 4], use: 'All living things, pencils & diamonds' },
  { z: 7, sym: 'N', name: 'Nitrogen', mass: '14.01', group: 'Nonmetal', shells: [2, 5], use: '78% of Earth air & DNA' },
  { z: 8, sym: 'O', name: 'Oxygen', mass: '16.00', group: 'Nonmetal', shells: [2, 6], use: 'Breathing & fire' },
  { z: 9, sym: 'F', name: 'Fluorine', mass: '19.00', group: 'Halogen', shells: [2, 7], use: 'Toothpaste enamel guard' },
  { z: 10, sym: 'Ne', name: 'Neon', mass: '20.18', group: 'Noble Gas', shells: [2, 8], use: 'Glowing neon signs' },
  { z: 11, sym: 'Na', name: 'Sodium', mass: '22.99', group: 'Alkali', shells: [2, 8, 1], use: 'Table salt & nerve signals' },
  { z: 12, sym: 'Mg', name: 'Magnesium', mass: '24.31', group: 'Alkaline', shells: [2, 8, 2], use: 'Green leaf chlorophyll & flares' },
  { z: 13, sym: 'Al', name: 'Aluminium', mass: '26.98', group: 'Metal', shells: [2, 8, 3], use: 'Planes & drink cans' },
  { z: 14, sym: 'Si', name: 'Silicon', mass: '28.09', group: 'Metalloid', shells: [2, 8, 4], use: 'Computer chips & solar cells' },
  { z: 16, sym: 'S', name: 'Sulfur', mass: '32.06', group: 'Nonmetal', shells: [2, 8, 6], use: 'Volcanoes & proteins' },
  { z: 17, sym: 'Cl', name: 'Chlorine', mass: '35.45', group: 'Halogen', shells: [2, 8, 7], use: 'Clean pools & table salt' },
  { z: 19, sym: 'K', name: 'Potassium', mass: '39.10', group: 'Alkali', shells: [2, 8, 8, 1], use: 'Bananas & heartbeat' },
  { z: 20, sym: 'Ca', name: 'Calcium', mass: '40.08', group: 'Alkaline', shells: [2, 8, 8, 2], use: 'Strong bones & milk' },
  { z: 26, sym: 'Fe', name: 'Iron', mass: '55.85', group: 'Transition', shells: [2, 8, 14, 2], use: 'Steel bridges & red blood' },
  { z: 29, sym: 'Cu', name: 'Copper', mass: '63.55', group: 'Transition', shells: [2, 8, 18, 1], use: 'Electric wires & motors' },
  { z: 47, sym: 'Ag', name: 'Silver', mass: '107.9', group: 'Transition', shells: [2, 8, 18, 18, 1], use: 'Best conductor & mirrors' },
  { z: 79, sym: 'Au', name: 'Gold', mass: '197.0', group: 'Transition', shells: [2, 8, 18, 32, 18, 1], use: 'Spacecraft shields & jewelry' },
];

const GROUP_STYLE: Record<ElementInfo['group'], string> = {
  Nonmetal: 'bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/50 dark:border-sky-800 dark:text-sky-200',
  'Noble Gas': 'bg-violet-50 border-violet-200 text-violet-900 dark:bg-violet-950/50 dark:border-violet-800 dark:text-violet-200',
  Alkali: 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-200',
  Alkaline: 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-200',
  Metalloid: 'bg-teal-50 border-teal-200 text-teal-900 dark:bg-teal-950/50 dark:border-teal-800 dark:text-teal-200',
  Halogen: 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200',
  Metal: 'bg-slate-100 border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100',
  Transition: 'bg-indigo-50 border-indigo-200 text-indigo-900 dark:bg-indigo-950/50 dark:border-indigo-800 dark:text-indigo-200',
};

const GRAVITY_PRESETS = [
  { id: 'earth', name: 'Earth', g: 9.81, sky: '#0c275e' },
  { id: 'moon', name: 'Moon', g: 1.62, sky: '#111827' },
  { id: 'mars', name: 'Mars', g: 3.72, sky: '#431407' },
  { id: 'jupiter', name: 'Jupiter', g: 24.79, sky: '#312e81' },
];

type CellKind = 'animal' | 'plant' | 'bacteria';
interface Organelle {
  id: string;
  name: string;
  x: number;
  y: number;
  r: number;
  color: string;
  simple: string;
  mid: string;
  advanced: string;
  in: CellKind[];
}

const ORGANELLES: Organelle[] = [
  {
    id: 'nucleus',
    name: 'Nucleus',
    x: 185,
    y: 120,
    r: 30,
    color: '#6366f1',
    simple: 'The "brain" of the cell! It holds all the instructions inside.',
    mid: 'Stores DNA blueprints and controls cell growth and division.',
    advanced: 'Double-membraned organelle housing chromatin, nucleolus, and mRNA transcription machinery.',
    in: ['animal', 'plant'],
  },
  {
    id: 'mito',
    name: 'Mitochondria',
    x: 108,
    y: 145,
    r: 17,
    color: '#f97316',
    simple: 'The battery/powerhouse! It turns food into energy.',
    mid: 'Turns glucose and oxygen into ATP energy for the cell.',
    advanced: 'Site of oxidative phosphorylation & Krebs cycle across folded inner cristae membranes.',
    in: ['animal', 'plant'],
  },
  {
    id: 'golgi',
    name: 'Golgi Body',
    x: 256,
    y: 158,
    r: 16,
    color: '#eab308',
    simple: 'The post office! It packs and ships things around the cell.',
    mid: 'Modifies, tags, and packages proteins into tiny delivery vesicles.',
    advanced: 'Cis/trans cisternae perform glycosylation and vesicular sorting to membrane targets.',
    in: ['animal', 'plant'],
  },
  {
    id: 'ribosome',
    name: 'Ribosomes',
    x: 122,
    y: 78,
    r: 10,
    color: '#ec4899',
    simple: 'Tiny builders that make proteins to help you grow.',
    mid: 'Read mRNA instructions to build working protein chains.',
    advanced: 'rRNA-protein complexes catalyzing peptide bond synthesis during translation.',
    in: ['animal', 'plant', 'bacteria'],
  },
  {
    id: 'vacuole',
    name: 'Vacuole',
    x: 248,
    y: 92,
    r: 24,
    color: '#0ea5e9',
    simple: 'A big water tank that helps plants stand up tall!',
    mid: 'Stores water and salts to keep plant stems firm (turgor pressure).',
    advanced: 'Tonoplast-bound central vacuole regulating osmotic turgor and metabolite storage.',
    in: ['plant'],
  },
  {
    id: 'chloroplast',
    name: 'Chloroplast',
    x: 105,
    y: 95,
    r: 16,
    color: '#10b981',
    simple: 'Little green solar panels that turn sunlight into plant food!',
    mid: 'Uses sunlight, water & CO₂ to make sugar via photosynthesis.',
    advanced: 'Thylakoid membranes drive light-dependent ATP/NADPH generation powering the Calvin cycle.',
    in: ['plant'],
  },
  {
    id: 'nucleoid',
    name: 'Nucleoid DNA',
    x: 180,
    y: 120,
    r: 28,
    color: '#06b6d4',
    simple: 'Loopy instruction string floating freely inside bacteria.',
    mid: 'Circular DNA region without a nuclear membrane.',
    advanced: 'Unbound prokaryotic genophore compacted by nucleoid-associated proteins.',
    in: ['bacteria'],
  },
  {
    id: 'plasmid',
    name: 'Plasmid Ring',
    x: 242,
    y: 145,
    r: 12,
    color: '#a855f7',
    simple: 'A tiny bonus ring carrying extra superpowers like armor.',
    mid: 'Extra small DNA loop carrying special traits such as resistance.',
    advanced: 'Extrachromosomal autonomously replicating DNA enabling horizontal gene transfer.',
    in: ['bacteria'],
  },
];

const CODON_MAP: Record<string, string> = {
  AUG: 'Met (Start)', UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu',
  GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala', GGU: 'Gly', GGC: 'Gly',
  UAA: 'Stop', UAG: 'Stop', UGA: 'Stop', AAA: 'Lys', AAG: 'Lys',
  GAU: 'Asp', GAC: 'Asp', GAA: 'Glu', GAG: 'Glu', UGU: 'Cys', UGC: 'Cys',
  CCG: 'Pro', CCA: 'Pro', CCU: 'Pro', CCC: 'Pro', ACG: 'Thr', ACA: 'Thr',
  CGU: 'Arg', CGC: 'Arg', UCU: 'Ser', UCC: 'Ser', GUU: 'Val', GUC: 'Val',
};
const COMPLEMENT: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };
const TO_MRNA: Record<string, string> = { A: 'U', T: 'A', G: 'C', C: 'G' };

// =========================================================================
// GRADE-SPECIFIC EXPERIMENT LIBRARIES (UNIQUE FOR EVERY GRADE BAND)
// =========================================================================
interface PhysExperimentPreset {
  title: string;
  emoji: string;
  goal: string;
  tool: 'projectile' | 'pendulum' | 'circuit' | 'wave';
  angle?: number;
  speed?: number;
  planetIdx?: number;
  pendLen?: number;
  pendAngle?: number;
  voltage?: number;
  resistance?: number;
  freq?: number;
  amp?: number;
}

const PHYS_GRADE_EXPERIMENTS: Record<GradeBand, PhysExperimentPreset[]> = {
  g1_3: [
    { title: 'Bouncy Moon Toss', emoji: '🌕', goal: 'Watch a ball float super far on the Moon!', tool: 'projectile', angle: 50, speed: 22, planetIdx: 1 },
    { title: 'Playground Swing', emoji: '🛝', goal: 'A short swing goes back and forth fast!', tool: 'pendulum', pendLen: 0.7, pendAngle: 35, planetIdx: 0 },
    { title: 'Bright Flashlight', emoji: '🔦', goal: 'Turn the battery up to glow bright!', tool: 'circuit', voltage: 12, resistance: 4 },
    { title: 'Big Loud Drum', emoji: '🥁', goal: 'Tall slow waves make a deep boom!', tool: 'wave', freq: 1.1, amp: 64 },
  ],
  g4_5: [
    { title: 'Earth vs Moon Shot', emoji: '🚀', goal: 'Compare how far Earth pulls vs Moon.', tool: 'projectile', angle: 40, speed: 26, planetIdx: 0 },
    { title: 'Slow Tall Pendulum', emoji: '⏱️', goal: 'Notice height turns into speed at the bottom.', tool: 'pendulum', pendLen: 1.9, pendAngle: 45, planetIdx: 0 },
    { title: 'Dim vs Safe Bulb', emoji: '💡', goal: 'See how resistance slows electric flow.', tool: 'circuit', voltage: 9, resistance: 9 },
    { title: 'High Whistle Pitch', emoji: '🐦', goal: 'More waves per second = higher sound!', tool: 'wave', freq: 3.4, amp: 30 },
  ],
  g6_8: [
    { title: 'Optimal 45° Range', emoji: '🎯', goal: 'Why 45° maximizes horizontal travel.', tool: 'projectile', angle: 45, speed: 30, planetIdx: 0 },
    { title: 'Gravity on Mars', emoji: '🔴', goal: 'Measure swing period under 3.72 m/s².', tool: 'pendulum', pendLen: 1.5, pendAngle: 40, planetIdx: 2 },
    { title: 'Ohm’s Law Test', emoji: '⚡', goal: 'Verify I = V / R at 12V and 6Ω.', tool: 'circuit', voltage: 12, resistance: 6 },
    { title: 'Harmonic Pairs', emoji: '🎵', goal: 'Compare 2 Hz fundamental with 4 Hz overtone.', tool: 'wave', freq: 2.0, amp: 40 },
  ],
  g9_10: [
    { title: 'Vector Split (60°)', emoji: '📐', goal: 'Compare vy apex height vs vx range.', tool: 'projectile', angle: 60, speed: 34, planetIdx: 0 },
    { title: 'Angle Independence', emoji: '⚖️', goal: 'Check T = 2π√(L/g) stays nearly constant.', tool: 'pendulum', pendLen: 1.8, pendAngle: 20, planetIdx: 0 },
    { title: 'Power Overload Check', emoji: '🔥', goal: 'Push past 4A and watch Joule heating!', tool: 'circuit', voltage: 18, resistance: 4 },
    { title: 'Period & Frequency', emoji: '📈', goal: 'Compute T = 1/f at 4.2 Hz.', tool: 'wave', freq: 4.2, amp: 46 },
  ],
  g11_12: [
    { title: 'Jupiter Ballistics', emoji: '🪐', goal: 'High-g trajectory under 24.79 m/s².', tool: 'projectile', angle: 42, speed: 44, planetIdx: 3 },
    { title: 'SHM Large Amplitude', emoji: '🌀', goal: 'Observe ω = √(g/L) on a low-g Moon rig.', tool: 'pendulum', pendLen: 2.3, pendAngle: 70, planetIdx: 1 },
    { title: 'Maximum Load P=V²/R', emoji: '🔌', goal: 'Analyze Kirchhoff drop & peak watts.', tool: 'circuit', voltage: 24, resistance: 5 },
    { title: 'Acoustic Intensity', emoji: '📡', goal: 'Energy scales with A²·ω² at 5.5 Hz.', tool: 'wave', freq: 5.5, amp: 68 },
  ],
};

interface ChemExperimentPreset {
  title: string;
  emoji: string;
  aId: string;
  bId: string;
  goal: string;
}

const CHEM_GRADE_EXPERIMENTS: Record<GradeBand, ChemExperimentPreset[]> = {
  g1_3: [
    { title: 'Volcano Fizz', emoji: '🌋', aId: 'vinegar', bId: 'soda', goal: 'Watch giant bubbly foam rise!' },
    { title: 'Floating Oil Magic', emoji: '🛢️', aId: 'oil', bId: 'water', goal: 'See two liquids stack without mixing.' },
    { title: 'Giant Bubble Soap', emoji: '🫧', aId: 'soap', bId: 'water', goal: 'Make soft soapy bubbles.' },
    { title: 'Sour Lemonade Mix', emoji: '🍋', aId: 'lemon', bId: 'water', goal: 'Blend tart lemon juice into water.' },
  ],
  g4_5: [
    { title: 'How Soap Traps Grease', emoji: '🧼', aId: 'oil', bId: 'soap', goal: 'Soap traps grease so water washes it away.' },
    { title: 'Vanishing Salt Crystals', emoji: '🧂', aId: 'nacl', bId: 'water', goal: 'Crystals vanish evenly into water.' },
    { title: 'Tangy Citrus Pop', emoji: '🍋', aId: 'lemon', bId: 'soda', goal: 'Watch temperature drop & bubbles fizz.' },
    { title: 'Wet Iron Check', emoji: '🧲', aId: 'fe', bId: 'water', goal: 'Watch metal iron filings inside water.' },
  ],
  g6_8: [
    { title: 'Acid + Base Balance', emoji: '⚖️', aId: 'hcl', bId: 'naoh', goal: 'Strong acid + base hits pH 7.0!' },
    { title: 'Hydrogen Pop Test', emoji: '💨', aId: 'hcl', bId: 'mg', goal: 'Active metal + acid releases H₂ bubbles.' },
    { title: 'Orange Copper Coating', emoji: '💎', aId: 'cuso4', bId: 'fe', goal: 'Iron replaces blue copper ions.' },
    { title: 'Fast Foam Volcano', emoji: '⚗️', aId: 'hcl', bId: 'soda', goal: 'Compare HCl speed vs weak vinegar.' },
  ],
  g9_10: [
    { title: 'White Silver Precipitate', emoji: '❄️', aId: 'agno3', bId: 'nacl', goal: 'Two clear liquids drop solid AgCl.' },
    { title: 'Deep Blue Gel Drop', emoji: '🧪', aId: 'cuso4', bId: 'naoh', goal: 'Double-displacement forms Cu(OH)₂.' },
    { title: 'Clear Silver Electrolyte', emoji: '✨', aId: 'agno3', bId: 'water', goal: 'Hydrate Ag⁺ and NO₃⁻ ions in water.' },
    { title: 'Acid + Iron Bubbles', emoji: '🧲', aId: 'fe', bId: 'hcl', goal: 'Track exothermic heat & H₂ evolution.' },
  ],
  g11_12: [
    { title: 'Alkali Metal Explosion', emoji: '⚡', aId: 'na', bId: 'water', goal: 'Analyze violent +34°C H₂ ignition.' },
    { title: 'Extreme Acid–Alkali Flash', emoji: '💥', aId: 'hcl', bId: 'na', goal: 'Evaluate peak ΔH & redox spontaneity.' },
    { title: 'Carboxylate Protonation', emoji: '🧴', aId: 'hcl', bId: 'soap', goal: 'Acid precipitates insoluble fatty acid.' },
    { title: 'Passivating Steam Kinetics', emoji: '🔥', aId: 'mg', bId: 'water', goal: 'Mg(OH)₂ layer slows cold reaction.' },
  ],
};

interface BioExperimentPreset {
  title: string;
  emoji: string;
  goal: string;
  tool: 'cell' | 'heart' | 'photo' | 'dna';
  cellKind?: CellKind;
  activity?: number;
  sunlight?: number;
  co2?: number;
  water?: number;
  dnaInput?: string;
}

const BIO_GRADE_EXPERIMENTS: Record<GradeBand, BioExperimentPreset[]> = {
  g1_3: [
    { title: 'Green Leaf Cell', emoji: '🌿', goal: 'Find the green solar panels inside plants!', tool: 'cell', cellKind: 'plant' },
    { title: 'Sleep vs Sprint', emoji: '💓', goal: 'Feel how fast a running heart beats!', tool: 'heart', activity: 3 },
    { title: 'Sunny Bubble Leaf', emoji: '☀️', goal: 'Give a leaf lots of sun to make bubbles!', tool: 'photo', sunlight: 95, co2: 80, water: 85 },
    { title: 'Secret DNA Letters', emoji: '🧬', goal: 'Play with matching A-T and G-C letters.', tool: 'dna', dnaInput: 'ATGCCG' },
  ],
  g4_5: [
    { title: 'Animal Cell Parts', emoji: '🐾', goal: 'Compare animal cells with plant cells.', tool: 'cell', cellKind: 'animal' },
    { title: 'Walking Heartbeat', emoji: '🚶', goal: 'See breathing & pulse rise when walking.', tool: 'heart', activity: 1 },
    { title: 'Shade vs Sunshine', emoji: '🌥️', goal: 'Watch O₂ drop when sunlight is low.', tool: 'photo', sunlight: 20, co2: 80, water: 80 },
    { title: 'Pair-Match Code', emoji: '🔤', goal: 'Build a 9-letter matching DNA strand.', tool: 'dna', dnaInput: 'ATCGATCGA' },
  ],
  g6_8: [
    { title: 'Bacteria Cell', emoji: '🦠', goal: 'Spot DNA floating without a nucleus.', tool: 'cell', cellKind: 'bacteria' },
    { title: 'Jogging Demand', emoji: '🏃', goal: 'Track glucose & O₂ needs at 128 BPM.', tool: 'heart', activity: 2 },
    { title: 'CO₂ Limiter Lab', emoji: '🌬️', goal: 'Find why low CO₂ caps photosynthesis.', tool: 'photo', sunlight: 90, co2: 25, water: 85 },
    { title: 'DNA → mRNA Copy', emoji: '📋', goal: 'Watch T turn into U during transcription.', tool: 'dna', dnaInput: 'TACGGCCAT' },
  ],
  g9_10: [
    { title: 'Mitochondria ATP', emoji: '⚡', goal: 'Inspect energy & Golgi sorting in cells.', tool: 'cell', cellKind: 'animal' },
    { title: 'Sprint ECG Trace', emoji: '📈', goal: 'Observe SA node pacing at 172 BPM.', tool: 'heart', activity: 3 },
    { title: 'Drought Stomata', emoji: '💧', goal: 'Check water stress halting O₂ release.', tool: 'photo', sunlight: 85, co2: 75, water: 18 },
    { title: 'Codon Triplets', emoji: '🔬', goal: 'Read 3-base mRNA codons into proteins.', tool: 'dna', dnaInput: 'TACAAAGGCATT' },
  ],
  g11_12: [
    { title: 'Plasmid Genetics', emoji: '🧫', goal: 'Explore prokaryotic extrachromosomal DNA.', tool: 'cell', cellKind: 'bacteria' },
    { title: 'Resting QRS Period', emoji: '🩺', goal: 'Analyze cardiac output & period at rest.', tool: 'heart', activity: 0 },
    { title: 'Blackman’s Law', emoji: '📊', goal: 'Multi-factor limiting rate equilibrium.', tool: 'photo', sunlight: 55, co2: 45, water: 70 },
    { title: 'Full Translation', emoji: '🧬', goal: 'Start (AUG) to Stop (UAA) polypeptide.', tool: 'dna', dnaInput: 'TACAAACGCCCGGGTATT' },
  ],
};

// =========================================================================
// PHYSICS BENCH (Projectile, Pendulum, Ohm's Law Circuit, Wave Scope)
// =========================================================================
function PhysicsBench({
  grade,
  onAskMork,
  onPracticalAction,
}: {
  grade: GradeBand;
  onAskMork: (q: string) => void;
  onPracticalAction: () => void;
}) {
  const [tool, setTool] = useState<'projectile' | 'pendulum' | 'circuit' | 'wave'>('projectile');
  const [activeExpTitle, setActiveExpTitle] = useState<string>('');

  // Projectile
  const [angle, setAngle] = useState(45);
  const [speed, setSpeed] = useState(28);
  const [planetIdx, setPlanetIdx] = useState(0);
  const [launchCount, setLaunchCount] = useState(0);
  const projCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pendulum
  const [pendLen, setPendLen] = useState(1.6);
  const [pendAngle, setPendAngle] = useState(40);
  const pendCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Circuit
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(6);

  // Wave
  const [freq, setFreq] = useState(2.2);
  const [amp, setAmp] = useState(34);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const applyPhysPreset = (p: PhysExperimentPreset, record = false) => {
    setTool(p.tool);
    setActiveExpTitle(p.title);
    if (p.angle !== undefined) setAngle(p.angle);
    if (p.speed !== undefined) setSpeed(p.speed);
    if (p.planetIdx !== undefined) setPlanetIdx(p.planetIdx);
    if (p.pendLen !== undefined) setPendLen(p.pendLen);
    if (p.pendAngle !== undefined) setPendAngle(p.pendAngle);
    if (p.voltage !== undefined) setVoltage(p.voltage);
    if (p.resistance !== undefined) setResistance(p.resistance);
    if (p.freq !== undefined) setFreq(p.freq);
    if (p.amp !== undefined) setAmp(p.amp);
    if (p.tool === 'projectile') setLaunchCount((c) => c + 1);
    if (record) onPracticalAction();
  };

  useEffect(() => {
    const first = PHYS_GRADE_EXPERIMENTS[grade][0];
    if (first) applyPhysPreset(first, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade]);

  const planet = GRAVITY_PRESETS[planetIdx];
  const rad = (angle * Math.PI) / 180;
  const vx = speed * Math.cos(rad);
  const vy = speed * Math.sin(rad);
  const flightTime = (2 * vy) / planet.g;
  const maxHeight = (vy * vy) / (2 * planet.g);
  const range = vx * flightTime;

  const pendPeriod = 2 * Math.PI * Math.sqrt(pendLen / planet.g);
  const current = voltage / Math.max(1, resistance);
  const power = voltage * current;

  // Projectile animated simulation
  useEffect(() => {
    if (tool !== 'projectile') return;
    const canvas = projCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const padL = 42;
    const padB = 34;
    const scaleX = (W - padL - 26) / Math.max(120, range * 1.12);
    const scaleY = (H - padB - 28) / Math.max(40, maxHeight * 1.25);

    let rafId = 0;
    const startTs = performance.now();
    const animDuration = Math.min(2500, Math.max(900, flightTime * 380));

    const draw = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const progress = launchCount === 0 ? 1 : Math.min(1, (now - startTs) / animDuration);
      const tNow = progress * flightTime;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = planet.sky;
      ctx.fillRect(0, 0, W, H);

      // Subtle grid
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      for (let gx = padL; gx < W; gx += 48) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H - padB); ctx.stroke();
      }
      for (let gy = H - padB; gy > 10; gy -= 40) {
        ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(W, gy); ctx.stroke();
      }

      // Ground
      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      ctx.fillRect(0, H - padB, W, padB);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(padL - 8, H - padB); ctx.lineTo(W - 14, H - padB); ctx.stroke();

      // Predicted dotted arc
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const ti = (i / 48) * flightTime;
        const x = padL + vx * ti * scaleX;
        const y = H - padB - (vy * ti - 0.5 * planet.g * ti * ti) * scaleY;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Live flown arc
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const ti = (i / 48) * tNow;
        const x = padL + vx * ti * scaleX;
        const y = H - padB - (vy * ti - 0.5 * planet.g * ti * ti) * scaleY;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Cannon barrel
      ctx.save();
      ctx.translate(padL, H - padB);
      ctx.rotate(-rad);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, -6, 28, 12);
      ctx.restore();

      // Apex pin
      const apexX = padL + (vx * flightTime * 0.5) * scaleX;
      const apexY = H - padB - maxHeight * scaleY;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(apexX, apexY, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText(`Peak ${maxHeight.toFixed(1)}m`, Math.min(W - 95, apexX + 8), Math.max(16, apexY - 6));

      // Moving ball
      const curX = padL + vx * tNow * scaleX;
      const curY = H - padB - Math.max(0, vy * tNow - 0.5 * planet.g * tNow * tNow) * scaleY;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(curX, curY, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

      // Labels
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillText(`${planet.name} · g=${planet.g}`, padL, 18);
      ctx.fillText(`Distance: ${range.toFixed(1)} m`, W - 135, H - 12);

      if (progress < 1) rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [tool, angle, speed, planet, launchCount, vx, vy, flightTime, maxHeight, range, rad]);

  // Pendulum animation
  useEffect(() => {
    if (tool !== 'pendulum') return;
    const canvas = pendCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const pivotX = W / 2;
    const pivotY = 28;
    const pxLen = 70 + pendLen * 62;
    const maxTheta = (pendAngle * Math.PI) / 180;
    const omega = Math.sqrt(planet.g / pendLen);
    let rafId = 0;

    const render = (ts: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const t = ts * 0.001;
      const theta = maxTheta * Math.cos(omega * t);
      const bobX = pivotX + Math.sin(theta) * pxLen;
      const bobY = pivotY + Math.cos(theta) * pxLen;
      const speedNorm = Math.abs(Math.sin(omega * t));

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0b1e49';
      ctx.fillRect(0, 0, W, H);

      // Swing arc guide
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, pxLen, Math.PI / 2 - maxTheta, Math.PI / 2 + maxTheta);
      ctx.stroke();
      ctx.restore();

      // Beam & pivot
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(pivotX - 70, pivotY - 8, 140, 8);

      // Rod
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(bobX, bobY); ctx.stroke();

      // Bob glow scales with kinetic speed
      ctx.fillStyle = `rgba(56, 189, 248, ${0.15 + speedNorm * 0.35})`;
      ctx.beginPath(); ctx.arc(bobX, bobY, 20 + speedNorm * 10, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(bobX, bobY, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

      // Energy bars
      const barW = 140;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(20, H - 36, barW, 10);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(20, H - 36, barW * speedNorm, 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillText('Speed (Kinetic Energy)', 20, H - 42);

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(W - 160, H - 36, barW, 10);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(W - 160, H - 36, barW * (1 - speedNorm), 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('Height (Potential Energy)', W - 160, H - 42);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [tool, pendLen, pendAngle, planet]);

  // Wave Scope
  useEffect(() => {
    if (tool !== 'wave') return;
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let rafId = 0;

    const render = (ts: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const phase = ts * 0.004 * freq;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0b1e49';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const y = H / 2 + Math.sin((x / W) * Math.PI * 2 * freq - phase) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const y = H / 2 + Math.sin((x / W) * Math.PI * 2 * freq * 2 - phase * 1.4) * (amp * 0.35);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [tool, freq, amp]);

  const gradeExps = PHYS_GRADE_EXPERIMENTS[grade];

  return (
    <div className="space-y-4">
      {/* Grade-matched Physics Experiments */}
      <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-cyan-300">
            {GRADE_OPTIONS.find((g) => g.id === grade)?.label} Physics Experiments
          </p>
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Tap any card to load
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {gradeExps.map((exp) => {
            const active = activeExpTitle === exp.title;
            return (
              <button
                key={`${grade}-${exp.title}`}
                type="button"
                onClick={() => { playCorrect(); applyPhysPreset(exp, true); }}
                className={`rounded-xl p-2.5 text-left border transition-all ${
                  active
                    ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                }`}
              >
                <p className="text-xs font-extrabold flex items-center gap-1.5">
                  <span>{exp.emoji}</span>
                  <span className="truncate">{exp.title}</span>
                </p>
                <p className={`text-[10px] mt-0.5 leading-snug ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {exp.goal}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
          {[
            { id: 'projectile', label: 'Cannon & Gravity', icon: Play },
            { id: 'pendulum', label: 'Pendulum Swing', icon: Activity },
            { id: 'circuit', label: 'Circuit Lab', icon: Zap },
            { id: 'wave', label: 'Sound Waves', icon: Waves },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { playTap(); setTool(item.id as typeof tool); }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                  tool === item.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() =>
            onAskMork(
              `For ${GRADE_OPTIONS.find((g) => g.id === grade)?.label}: explain ${
                tool === 'projectile'
                  ? `projectile launch at ${angle}°, ${speed} m/s on ${planet.name}`
                  : tool === 'pendulum'
                    ? `a pendulum of length ${pendLen}m on ${planet.name} (period ${pendPeriod.toFixed(2)}s)`
                    : tool === 'circuit'
                      ? `Ohm's Law with ${voltage}V and ${resistance}Ω giving ${current.toFixed(2)}A`
                      : `a wave at ${freq} Hz with amplitude ${amp}`
              }.`
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 text-xs font-bold"
        >
          <Bot className="h-3.5 w-3.5" /> Ask Mork
        </button>
      </div>

      {tool === 'projectile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 rounded-2xl border-2 border-blue-500/40 bg-[#0b1e49] p-3 flex flex-col gap-3">
            <canvas ref={projCanvasRef} width={640} height={260} className="w-full h-auto rounded-xl" />
            <div className="grid grid-cols-3 gap-2 text-center text-white">
              <div className="rounded-xl bg-blue-950/80 border border-blue-400/25 py-2 px-3">
                <p className="text-[10px] text-blue-200 uppercase">Distance</p>
                <p className="font-mono text-base font-bold text-cyan-300 tabular-nums">{range.toFixed(1)} m</p>
              </div>
              <div className="rounded-xl bg-blue-950/80 border border-blue-400/25 py-2 px-3">
                <p className="text-[10px] text-blue-200 uppercase">Top Height</p>
                <p className="font-mono text-base font-bold text-amber-300 tabular-nums">{maxHeight.toFixed(1)} m</p>
              </div>
              <div className="rounded-xl bg-blue-950/80 border border-blue-400/25 py-2 px-3">
                <p className="text-[10px] text-blue-200 uppercase">Air Time</p>
                <p className="font-mono text-base font-bold text-emerald-300 tabular-nums">{flightTime.toFixed(2)} s</p>
              </div>
            </div>
            <p className="text-xs text-blue-100 bg-blue-950/60 border border-blue-400/20 rounded-xl px-3 py-2">
              {gradeValue(grade, {
                g1_3: `🌟 Grades 1–3: Pull the aim up or down! Notice how the Moon lets the ball float super far (${range.toFixed(0)} m)!`,
                g4_5: `🔎 Grades 4–5: Changing speed from ${speed} m/s or switching planet changes pull (gravity = ${planet.g} m/s²), changing distance.`,
                g6_8: `📐 Grades 6–8: A 45° launch splits upward lift and forward push evenly on flat ground (flight: ${flightTime.toFixed(2)}s).`,
                g9_10: `📊 Grades 9–10: vx = ${vx.toFixed(1)} m/s · vy = ${vy.toFixed(1)} m/s · Max height H = vy²/(2g) = ${maxHeight.toFixed(1)} m.`,
                g11_12: `🎓 Grades 11–12: Kinematic vector model R = (v²·sin2θ)/g = ${range.toFixed(2)} m · H = (v²·sin²θ)/(2g) · t_total = (2v·sinθ)/g = ${flightTime.toFixed(2)} s.`,
              })}
            </p>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Aim Angle</span>
                  <span className="font-mono text-blue-600 dark:text-cyan-300">{angle}°</span>
                </div>
                <input type="range" min={10} max={85} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-blue-600" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Launch Speed</span>
                  <span className="font-mono text-blue-600 dark:text-cyan-300">{speed} m/s</span>
                </div>
                <input type="range" min={10} max={45} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full accent-blue-600" />
              </div>
              <div>
                <p className="text-xs font-bold mb-2">Pick Planet Gravity</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {GRAVITY_PRESETS.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { playTap(); setPlanetIdx(idx); }}
                      className={`rounded-xl px-2.5 py-2 text-xs font-bold border transition ${
                        planetIdx === idx
                          ? 'bg-blue-600 text-white border-blue-500'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {p.name} ({p.g})
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { playCorrect(); setLaunchCount((c) => c + 1); onPracticalAction(); }}
                className="flex-1 h-11 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Play className="h-3.5 w-3.5" /> Launch &amp; Watch
              </button>
              <button
                type="button"
                aria-label="Reset cannon"
                onClick={() => { setAngle(45); setSpeed(28); setPlanetIdx(0); setLaunchCount(0); }}
                className="h-11 w-11 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {tool === 'pendulum' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 rounded-2xl border-2 border-blue-500/40 bg-[#0b1e49] p-3 space-y-2">
            <canvas ref={pendCanvasRef} width={640} height={260} className="w-full h-auto rounded-xl" />
            <p className="text-xs text-blue-100 bg-blue-950/60 border border-blue-400/20 rounded-xl px-3 py-2">
              {gradeValue(grade, {
                g1_3: `🌟 Grades 1–3: A longer string swings slowly like a tall playground swing. A short string swings fast!`,
                g4_5: `🔎 Grades 4–5: Watch the bottom bars — tallest height stores energy, lowest center trades height for top speed!`,
                g6_8: `📐 Grades 6–8: Energy swaps between Gravitational Potential Energy (top) and Kinetic Energy (bottom). Gravity g=${planet.g}.`,
                g9_10: `📊 Grades 9–10: Period T ≈ 2π√(L/g) = ${pendPeriod.toFixed(2)} s — notice start angle (${pendAngle}°) barely changes T!`,
                g11_12: `🎓 Grades 11–12: Simple harmonic oscillator θ'' + (g/L)sinθ = 0; ω = √(g/L) = ${Math.sqrt(planet.g / pendLen).toFixed(2)} rad/s, T = ${pendPeriod.toFixed(3)} s.`,
              })}
            </p>
          </div>
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>String Length</span>
                <span className="font-mono text-blue-600 dark:text-cyan-300">{pendLen.toFixed(1)} m</span>
              </div>
              <input type="range" min={0.4} max={2.4} step={0.1} value={pendLen} onChange={(e) => setPendLen(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Start Swing Angle</span>
                <span className="font-mono text-blue-600 dark:text-cyan-300">{pendAngle}°</span>
              </div>
              <input type="range" min={10} max={75} value={pendAngle} onChange={(e) => setPendAngle(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {GRAVITY_PRESETS.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { playTap(); setPlanetIdx(idx); }}
                  className={`rounded-xl px-2 py-2 text-xs font-bold border ${
                    planetIdx === idx ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 text-center">
              <p className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-300">Full Swing Time (Period)</p>
              <p className="font-mono text-2xl font-extrabold tabular-nums text-blue-700 dark:text-cyan-300">{pendPeriod.toFixed(2)} s</p>
            </div>
          </div>
        </div>
      )}

      {tool === 'circuit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 rounded-2xl border-2 border-blue-500/40 bg-[#0b1e49] p-5 flex flex-col items-center justify-center gap-3">
            <svg viewBox="0 0 360 190" className="w-full max-w-md h-auto">
              <rect x="44" y="34" width="272" height="122" rx="18" fill="none" stroke="#1e3a8a" strokeWidth="6" />
              <rect x="44" y="34" width="272" height="122" rx="18" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="10 12">
                <animate attributeName="stroke-dashoffset" from="0" to="-44" dur={`${Math.max(0.25, 2.2 / Math.max(0.3, current)).toFixed(2)}s`} repeatCount="indefinite" />
              </rect>
              <rect x="26" y="72" width="36" height="46" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
              <text x="44" y="99" textAnchor="middle" fill="#fcd34d" fontSize="11" fontWeight="700" fontFamily="monospace">{voltage}V</text>
              <rect x="135" y="140" width="90" height="30" rx="6" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
              <text x="180" y="159" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="monospace">R={resistance}Ω</text>
              <circle cx="180" cy="34" r={Math.min(36, 18 + current * 2.5)} fill="#facc15" opacity={Math.min(0.55, current * 0.11)} />
              <circle cx="180" cy="34" r="16" fill="#0f172a" stroke={current >= 4 ? '#ef4444' : '#facc15'} strokeWidth="2.5" />
              <text x="180" y="38" textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="700" fontFamily="monospace">{power.toFixed(0)}W</text>
            </svg>
            <p className="text-xs font-mono text-blue-100">
              Current I = V / R → {voltage} / {resistance} = <strong className="text-cyan-300">{current.toFixed(2)} A</strong>
              {current >= 4 ? ' · Overheating!' : ' · Safe glow'}
            </p>
          </div>
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Battery Push (Voltage)</span>
                <span className="font-mono text-amber-600 dark:text-amber-300">{voltage} V</span>
              </div>
              <input type="range" min={1} max={24} value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Resistor Squeeze (Resistance)</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-300">{resistance} Ω</span>
              </div>
              <input type="range" min={1} max={30} value={resistance} onChange={(e) => setResistance(Number(e.target.value))} className="w-full accent-indigo-500" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                <p className="text-[10px] text-slate-500 uppercase font-bold">Flow (I)</p>
                <p className="font-mono text-xl font-extrabold tabular-nums">{current.toFixed(2)} A</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                <p className="text-[10px] text-slate-500 uppercase font-bold">Brightness (P)</p>
                <p className="font-mono text-xl font-extrabold tabular-nums">{power.toFixed(1)} W</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {gradeValue(grade, {
                g1_3: `🌟 Grades 1–3: Higher battery push (${voltage}V) makes the bulb glow brighter (${power.toFixed(0)}W)!`,
                g4_5: `🔎 Grades 4–5: The resistor squeezes electricity down so the wire doesn't get too hot (${current.toFixed(1)}A flow).`,
                g6_8: `📐 Grades 6–8: Ohm's Law links Voltage, Resistance & Current: I = V / R = ${current.toFixed(2)} A.`,
                g9_10: `📊 Grades 9–10: Ohmic load delivers I = ${current.toFixed(2)} A and thermal/light power P = V·I = ${power.toFixed(1)} W.`,
                g11_12: `🎓 Grades 11–12: Kirchhoff loop V − IR = 0 · Joule dissipation P = I²R = V²/R = ${power.toFixed(2)} W (${current >= 4 ? 'over-rated load!' : 'nominal regime'}).`,
              })}
            </p>
          </div>
        </div>
      )}

      {tool === 'wave' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 rounded-2xl border-2 border-blue-500/40 bg-[#0b1e49] p-3">
            <canvas ref={waveCanvasRef} width={640} height={220} className="w-full h-auto rounded-xl" />
            <p className="mt-2 px-1 text-xs font-mono text-blue-100">
              Blue: {freq.toFixed(1)} Hz · Gold: 2nd harmonic ({(freq * 2).toFixed(1)} Hz) · Period {(1 / freq).toFixed(2)} s
            </p>
          </div>
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Pitch (Frequency)</span>
                <span className="font-mono text-blue-600 dark:text-cyan-300">{freq.toFixed(1)} Hz</span>
              </div>
              <input type="range" min={0.5} max={6} step={0.1} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Loudness (Height)</span>
                <span className="font-mono text-amber-600 dark:text-amber-300">{amp} px</span>
              </div>
              <input type="range" min={10} max={78} value={amp} onChange={(e) => setAmp(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {gradeValue(grade, {
                g1_3: `🌟 Grades 1–3: Tall waves mean LOUD sound! Fast tight squiggles mean high squeaky notes.`,
                g4_5: `🔎 Grades 4–5: Pitch is at ${freq.toFixed(1)} waves/sec, and loudness wave height is ${amp} px.`,
                g6_8: `📐 Grades 6–8: Frequency f = ${freq.toFixed(1)} Hz sets pitch; Amplitude A = ${amp} px sets volume and energy.`,
                g9_10: `📊 Grades 9–10: Period T = 1/f = ${(1 / freq).toFixed(2)} s; 2nd harmonic oscillates at 2f = ${(freq * 2).toFixed(1)} Hz.`,
                g11_12: `🎓 Grades 11–12: Wave equation y(x,t) = ${amp}·sin(kx − ${(2 * Math.PI * freq).toFixed(1)}t); acoustic intensity I ∝ A²·ω².`,
              })}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// CHEMISTRY BENCH (Mix-Anything Sandbox + Periodic Explorer)
// =========================================================================
function ChemistryBench({
  grade,
  onAskMork,
  onPracticalAction,
}: {
  grade: GradeBand;
  onAskMork: (q: string) => void;
  onPracticalAction: () => void;
}) {
  const [tool, setTool] = useState<'sandbox' | 'periodic'>('sandbox');
  const [subA, setSubA] = useState<Substance>(SUBSTANCES[1]); // Vinegar
  const [subB, setSubB] = useState<Substance>(SUBSTANCES[2]); // Baking Soda
  const [mixSeed, setMixSeed] = useState(1);
  const [reactionStarted, setReactionStarted] = useState(false);
  const [selectedEl, setSelectedEl] = useState<ElementInfo>(ELEMENTS[3]); // Carbon
  const [activeExpTitle, setActiveExpTitle] = useState<string>('');
  const beakerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const allowedSubstances = useMemo(() => {
    const allowed = new Set(GRADE_SUBSTANCE_IDS[grade]);
    return SUBSTANCES.filter((s) => allowed.has(s.id));
  }, [grade]);

  const gradeElements = useMemo(() => ELEMENTS.slice(0, GRADE_ELEMENT_LIMIT[grade]), [grade]);

  useEffect(() => {
    const first = CHEM_GRADE_EXPERIMENTS[grade][0];
    if (first) {
      const fA = allowedSubstances.find((x) => x.id === first.aId) ?? allowedSubstances[0];
      const fB = allowedSubstances.find((x) => x.id === first.bId) ?? allowedSubstances[1] ?? allowedSubstances[0];
      if (fA && fB) {
        setSubA(fA);
        setSubB(fB);
        setActiveExpTitle(first.title);
        setReactionStarted(false);
      }
    }
    setSelectedEl((prev) => (gradeElements.some((el) => el.z === prev.z) ? prev : gradeElements[0]));
    setTool('sandbox');
  }, [grade, allowedSubstances, gradeElements]);

  const outcome = useMemo(() => mixSubstances(subA, subB), [subA, subB]);
  const liveTemp = 22 + (reactionStarted ? outcome.tempDelta : 0);

  const gradeMission =
    grade === 'g1_3'
      ? 'Junior Explorer Mission: Mix two kitchen items and spot bubbles or layers!'
      : grade === 'g4_5'
      ? 'Primary Lab Mission: Find a reaction that makes fizz, foam, or color change.'
      : grade === 'g6_8'
      ? 'Middle School Mission: Compare pH change & identify the chemical equation.'
      : grade === 'g9_10'
      ? 'High School Mission: Spot exothermic heat delta & precipitate formation.'
      : 'Senior Scholar Mission: Analyze enthalpy change, ion exchange & reaction kinetics.';

  useEffect(() => {
    if (tool !== 'sandbox') return;
    const canvas = beakerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const parts = Array.from({ length: 34 }, (_, i) => ({
      x: 110 + ((i * 23) % 140),
      y: 100 + ((i * 19) % 120),
      vx: (Math.sin(i * 1.7) * 0.6),
      r: 2 + (i % 5),
      v: 0.7 + (i % 5) * 0.35,
    }));
    let rafId = 0;

    const draw = (ts: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const pulse = Math.sin(ts * 0.008) * 0.5 + 0.5;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0b1e49';
      ctx.fillRect(0, 0, W, H);

      // Liquid body
      if (outcome.effect === 'layers' && outcome.layerColor) {
        ctx.fillStyle = outcome.color;
        ctx.beginPath();
        ctx.roundRect(102, 162, 156, 64, [0, 0, 22, 22]);
        ctx.fill();
        ctx.fillStyle = outcome.layerColor;
        ctx.beginPath();
        ctx.roundRect(102, 110, 156, 52, [4, 4, 0, 0]);
        ctx.fill();
      } else {
        ctx.fillStyle = outcome.color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.roundRect(102, outcome.effect === 'foam' ? 92 : 112, 156, outcome.effect === 'foam' ? 134 : 114, [6, 6, 22, 22]);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Flash glow for sparks
      if (outcome.effect === 'sparks') {
        ctx.fillStyle = `rgba(254, 240, 138, ${0.18 + pulse * 0.25})`;
        ctx.beginPath();
        ctx.arc(180, 112, 55 + pulse * 20, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles by reaction type
      ctx.fillStyle = outcome.particleColor;
      for (const p of parts) {
        if (outcome.effect === 'precipitate') {
          p.y += p.v * 0.65;
          if (p.y > 220) p.y = 116;
        } else if (outcome.effect === 'sparks') {
          p.y -= p.v * 2.1;
          p.x += p.vx * 2.8;
          if (p.y < 24 || p.x < 60 || p.x > 300) {
            p.y = 122;
            p.x = 150 + ((p.r * 17) % 60);
          }
        } else if (outcome.effect === 'smoke') {
          p.y -= p.v * 0.9;
          p.x += Math.sin(ts * 0.002 + p.r) * 0.4;
          if (p.y < 26) { p.y = 116; p.x = 120 + ((p.r * 29) % 120); }
        } else if (outcome.effect === 'fizz' || outcome.effect === 'foam') {
          p.y -= p.v * 1.4;
          if (p.y < 64) p.y = 216;
        } else if (outcome.effect === 'layers') {
          p.y = 158 + Math.sin(ts * 0.003 + p.x) * 3;
        } else {
          p.y += Math.sin(ts * 0.002 + p.x) * 0.2;
        }
        ctx.globalAlpha = outcome.effect === 'smoke' ? 0.32 : 0.88;
        ctx.beginPath();
        ctx.arc(p.x, p.y, outcome.effect === 'smoke' ? p.r * 2.2 : p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Glass beaker
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(96, 60);
      ctx.lineTo(96, 206);
      ctx.quadraticCurveTo(96, 230, 120, 230);
      ctx.lineTo(240, 230);
      ctx.quadraticCurveTo(264, 230, 264, 206);
      ctx.lineTo(264, 60);
      ctx.stroke();

      // Graduations
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 10px ui-monospace, monospace';
      for (let i = 1; i <= 3; i++) {
        const y = 224 - i * 36;
        ctx.fillRect(102, y, 10, 2);
        ctx.fillText(`${i * 100}mL`, 116, y + 4);
      }

      // Live Thermometer on right
      const tx = 310;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(tx - 6, 66, 12, 134);
      ctx.beginPath(); ctx.arc(tx, 208, 12, 0, Math.PI * 2); ctx.fill();
      const mercuryH = Math.max(12, Math.min(126, ((liveTemp - 0) / 80) * 126));
      const mercColor = liveTemp >= 30 ? '#ef4444' : liveTemp <= 19 ? '#38bdf8' : '#22c55e';
      ctx.fillStyle = mercColor;
      ctx.fillRect(tx - 3, 200 - mercuryH, 6, mercuryH);
      ctx.beginPath(); ctx.arc(tx, 208, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${liveTemp}°C`, tx, 56);
      ctx.textAlign = 'left';

      // pH strip on left
      ctx.fillStyle = getPhColor(outcome.ph);
      ctx.fillRect(36, 78, 22, 130);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(36, 78, 22, 130);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`pH`, 47, 62);
      ctx.fillText(`${outcome.ph.toFixed(1)}`, 47, 226);
      ctx.textAlign = 'left';

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [tool, outcome, liveTemp, mixSeed]);

  const chemExps = CHEM_GRADE_EXPERIMENTS[grade];

  return (
    <div className="space-y-4">
      {/* Grade-matched Chemistry Experiments */}
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Step 1 · {GRADE_OPTIONS.find((g) => g.id === grade)?.kitName} ({allowedSubstances.length} items · {gradeElements.length} atoms)
          </p>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            4 unique experiments for {GRADE_OPTIONS.find((g) => g.id === grade)?.label}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {chemExps.map((exp) => {
            const active = activeExpTitle === exp.title;
            return (
              <button
                key={`${grade}-${exp.title}`}
                type="button"
                onClick={() => {
                  const fA = SUBSTANCES.find((x) => x.id === exp.aId);
                  const fB = SUBSTANCES.find((x) => x.id === exp.bId);
                  if (!fA || !fB) return;
                  setTool('sandbox');
                  setSubA(fA);
                  setSubB(fB);
                  setActiveExpTitle(exp.title);
                  setReactionStarted(true);
                  setMixSeed((n) => n + 1);
                  onPracticalAction();
                  playCorrect();
                }}
                className={`rounded-xl p-2.5 text-left border transition-all ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-400'
                }`}
              >
                <p className="text-xs font-extrabold flex items-center gap-1.5">
                  <span>{exp.emoji}</span>
                  <span className="truncate">{exp.title}</span>
                </p>
                <p className={`text-[10px] mt-0.5 leading-snug ${active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {exp.goal}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
          <button
            type="button"
            onClick={() => { playTap(); setTool('sandbox'); }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tool === 'sandbox' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Beaker className="h-3.5 w-3.5" /> Mix-Anything Beaker
          </button>
          <button
            type="button"
            onClick={() => { playTap(); setTool('periodic'); }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tool === 'periodic' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Atom className="h-3.5 w-3.5" /> Periodic Explorer
          </button>
        </div>
        <button
          type="button"
          onClick={() =>
            onAskMork(
              tool === 'sandbox'
                ? `Explain what happens when mixing ${subA.name} (${subA.formula}) and ${subB.name} (${subB.formula}) for ${GRADE_OPTIONS.find((g) => g.id === grade)?.label}.`
                : `Explain element ${selectedEl.name} (${selectedEl.sym}) simply.`
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 text-xs font-bold"
        >
          <Bot className="h-3.5 w-3.5" /> Ask Mork
        </button>
      </div>

      {tool === 'sandbox' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Live interactive 3D Reaction Chamber */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <Chemistry3DChamber
              liquidColor={reactionStarted ? outcome.color : '#38bdf8'}
              layerColor={outcome.layerColor}
              particleColor={outcome.particleColor}
              effect={outcome.effect}
              tempDelta={outcome.tempDelta}
              title={reactionStarted ? outcome.title : `Ready: ${subA.name} + ${subB.name}`}
              equation={reactionStarted ? outcome.equation : `${subA.formula} + ${subB.formula} → ?`}
              mixTrigger={mixSeed}
              reactionStarted={reactionStarted}
            />
            <div className="rounded-2xl border-2 border-blue-500/40 bg-[#0b1e49] p-3.5 text-center space-y-1.5 text-white">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <span className="inline-block rounded-lg bg-cyan-500/20 border border-cyan-300/40 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-cyan-200">
                  {reactionStarted ? outcome.tag : 'Waiting to Mix'}
                </span>
                <span className="inline-block rounded-lg bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                  {GRADE_OPTIONS.find((g) => g.id === grade)?.label}
                </span>
              </div>
              <h3 className="font-display text-base font-extrabold">
                {reactionStarted ? outcome.title : `${subA.emoji} ${subA.name} + ${subB.emoji} ${subB.name}`}
              </h3>
              {(grade === 'g6_8' || grade === 'g9_10' || grade === 'g11_12') && (
                <p className="font-mono text-xs text-amber-300">
                  {reactionStarted ? outcome.equation : `${subA.formula} + ${subB.formula} → Click Mix!`}
                </p>
              )}
              <p className="text-xs text-blue-100 leading-relaxed">
                {reactionStarted
                  ? gradeExplain(grade, {
                      simple: outcome.simple,
                      mid: outcome.mid,
                      advanced: outcome.advanced,
                      g1_3: `🌟 What happened: ${outcome.simple}`,
                      g4_5: `🔎 Why it happened: ${outcome.simple} Notice temperature moved ${outcome.tempDelta >= 0 ? `+${outcome.tempDelta}` : outcome.tempDelta}°C and pH indicator reads ${outcome.ph.toFixed(1)}.`,
                      g6_8: `📐 Chemical insight: ${outcome.mid} (${outcome.tag}, pH ${outcome.ph.toFixed(1)}).`,
                      g9_10: `📊 High School Analysis: ${outcome.mid} ΔT = ${outcome.tempDelta >= 0 ? `+${outcome.tempDelta}` : outcome.tempDelta}°C · Equation: ${outcome.equation}.`,
                      g11_12: `🎓 Mechanism & Thermodynamics: ${outcome.advanced}`,
                    })
                  : gradeMission}
              </p>
              {reactionStarted && (
                <div className="flex justify-center flex-wrap gap-3 pt-1 text-[11px] font-bold text-cyan-200">
                  <span>Temp: {liveTemp}°C ({outcome.tempDelta >= 0 ? `+${outcome.tempDelta}` : outcome.tempDelta}°C)</span>
                  {grade !== 'g1_3' && <span>pH: {outcome.ph.toFixed(1)}</span>}
                  {(grade === 'g9_10' || grade === 'g11_12') && (
                    <span>{outcome.tempDelta > 2 ? 'Exothermic' : outcome.tempDelta < -1 ? 'Endothermic' : 'Thermoneutral'}</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Mix-Anything selectors */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-cyan-300">
                Step 2 · Mix from your {GRADE_OPTIONS.find((g) => g.id === grade)?.short} shelf ({allowedSubstances.length} unlocked)
              </p>
              <button
                type="button"
                onClick={() => {
                  const a = allowedSubstances[Math.floor(Math.random() * allowedSubstances.length)];
                  let b = allowedSubstances[Math.floor(Math.random() * allowedSubstances.length)];
                  if (allowedSubstances.length > 1 && b.id === a.id) {
                    b = allowedSubstances[(allowedSubstances.indexOf(a) + 1) % allowedSubstances.length];
                  }
                  setSubA(a);
                  setSubB(b);
                  setActiveExpTitle('');
                  setReactionStarted(true);
                  setMixSeed((s) => s + 1);
                  onPracticalAction();
                  playCorrect();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1.5 text-[11px] font-extrabold"
              >
                <Sparkles className="h-3 w-3" /> Surprise Mix
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] font-bold text-slate-500 mb-1.5">Substance A: <span className="text-slate-900 dark:text-white">{subA.emoji} {subA.name}</span></p>
                <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                  {allowedSubstances.map((s) => (
                    <button
                      key={`a-${s.id}`}
                      type="button"
                      onClick={() => { playTap(); setSubA(s); setActiveExpTitle(''); setReactionStarted(false); }}
                      className={`rounded-xl px-2.5 py-2 text-left text-[11px] font-bold border transition cursor-pointer ${
                        subA.id === s.id
                          ? 'bg-blue-600 text-white border-blue-500'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      <span className="block truncate">{s.emoji} {s.name}</span>
                      {grade !== 'g1_3' && (
                        <span className={`font-mono text-[10px] ${subA.id === s.id ? 'text-blue-100' : 'text-slate-400'}`}>{s.formula}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold text-slate-500 mb-1.5">Substance B: <span className="text-slate-900 dark:text-white">{subB.emoji} {subB.name}</span></p>
                <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                  {allowedSubstances.map((s) => (
                    <button
                      key={`b-${s.id}`}
                      type="button"
                      onClick={() => { playTap(); setSubB(s); setActiveExpTitle(''); setReactionStarted(false); }}
                      className={`rounded-xl px-2.5 py-2 text-left text-[11px] font-bold border transition cursor-pointer ${
                        subB.id === s.id
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      <span className="block truncate">{s.emoji} {s.name}</span>
                      {grade !== 'g1_3' && (
                        <span className={`font-mono text-[10px] ${subB.id === s.id ? 'text-indigo-100' : 'text-slate-400'}`}>{s.formula}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Prominent Mix & Start Reaction Trigger Button */}
            <button
              type="button"
              onClick={() => {
                setReactionStarted(true);
                setMixSeed((n) => n + 1);
                onPracticalAction();
                playCorrect();
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-cyan-500 to-blue-600 hover:brightness-110 active:scale-[0.98] text-white font-black text-sm sm:text-base shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <span>🧪</span> Mix &amp; Start Reaction ({subA.emoji} {subA.name} + {subB.emoji} {subB.name})
            </button>

            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 self-center mr-1">
                {GRADE_OPTIONS.find((g) => g.id === grade)?.short} picks:
              </span>
              {chemExps.map((exp) => (
                <button
                  key={`chip-${exp.title}`}
                  type="button"
                  onClick={() => {
                    const fA = SUBSTANCES.find((x) => x.id === exp.aId);
                    const fB = SUBSTANCES.find((x) => x.id === exp.bId);
                    if (!fA || !fB) return;
                    setSubA(fA);
                    setSubB(fB);
                    setActiveExpTitle(exp.title);
                    setReactionStarted(true);
                    setMixSeed((n) => n + 1);
                    onPracticalAction();
                    playCorrect();
                  }}
                  className="rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-cyan-300 border border-blue-200 dark:border-blue-800 px-2.5 py-1 text-[10px] font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60"
                >
                  {exp.emoji} {exp.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 grid grid-cols-4 sm:grid-cols-5 gap-2">
            {gradeElements.map((el) => (
              <button
                key={el.z}
                type="button"
                onClick={() => { playTap(); setSelectedEl(el); }}
                className={`rounded-xl border p-2.5 text-left transition ${GROUP_STYLE[el.group]} ${
                  el.z === selectedEl.z ? 'ring-2 ring-blue-500 scale-[1.03]' : ''
                }`}
              >
                <span className="text-[10px] font-mono opacity-80">{el.z}</span>
                <p className="font-display text-lg font-extrabold leading-tight">{el.sym}</p>
                <p className="text-[10px] font-semibold truncate">{el.name}</p>
              </button>
            ))}
          </div>
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-slate-500">#{selectedEl.z} · {selectedEl.group}</p>
                <h3 className="font-display text-xl font-extrabold">{selectedEl.name}</h3>
              </div>
              <span className="font-display text-3xl font-extrabold text-blue-600 dark:text-cyan-400">{selectedEl.sym}</span>
            </div>
            <svg viewBox="0 0 180 180" className="w-40 h-40 mx-auto">
              <circle cx="90" cy="90" r="14" fill="#2563eb" />
              <text x="90" y="94" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700" fontFamily="monospace">{selectedEl.z}+</text>
              {selectedEl.shells.map((count, sIdx) => {
                const radius = 26 + sIdx * 16;
                return (
                  <g key={sIdx}>
                    <circle cx="90" cy="90" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />
                    {Array.from({ length: count }).map((_, eIdx) => {
                      const a = (eIdx / count) * Math.PI * 2;
                      return <circle key={eIdx} cx={90 + Math.cos(a) * radius} cy={90 + Math.sin(a) * radius} r="3.2" fill="#f59e0b" />;
                    })}
                  </g>
                );
              })}
            </svg>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>Real-world use:</strong> {selectedEl.use}
            </p>
            <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/70 p-2.5 text-[11px] text-slate-700 dark:text-slate-200">
              {gradeValue(grade, {
                g1_3: `🌟 Fun fact: ${selectedEl.name} (${selectedEl.sym}) is atom #${selectedEl.z}!`,
                g4_5: `🔎 Electrons: ${selectedEl.name} carries ${selectedEl.z} tiny electrons circling in ${selectedEl.shells.length} ring${selectedEl.shells.length === 1 ? '' : 's'}.`,
                g6_8: `📐 Atomic build: Atomic number Z = ${selectedEl.z} protons · Shells: ${selectedEl.shells.join(' · ')} (${selectedEl.shells[selectedEl.shells.length - 1]} valence e⁻).`,
                g9_10: `📊 Molar mass ≈ ${selectedEl.mass} g/mol · Group: ${selectedEl.group} · Valence configuration: ${selectedEl.shells[selectedEl.shells.length - 1]} outer electrons.`,
                g11_12: `🎓 Exact atomic weight ${selectedEl.mass} u · Z=${selectedEl.z} (${selectedEl.group}) · Shell occupancy [${selectedEl.shells.join(', ')}] governs bonding & ionization.`,
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// BIOLOGY BENCH (Cell Microscope, Live Heart ECG, Photosynthesis, DNA Lab)
// =========================================================================
function BiologyBench({
  grade,
  onAskMork,
  onPracticalAction,
}: {
  grade: GradeBand;
  onAskMork: (q: string) => void;
  onPracticalAction: () => void;
}) {
  const [tool, setTool] = useState<'cell' | 'heart' | 'photo' | 'dna'>('cell');
  const [cellKind, setCellKind] = useState<CellKind>('plant');
  const [selectedOrg, setSelectedOrg] = useState<Organelle>(ORGANELLES[0]);
  const [activity, setActivity] = useState(2); // 0=Sleep, 1=Walk, 2=Jog, 3=Sprint
  const [sunlight, setSunlight] = useState(75);
  const [co2, setCo2] = useState(65);
  const [water, setWater] = useState(80);
  const [dnaInput, setDnaInput] = useState('TACGGCCAT');
  const [activeExpTitle, setActiveExpTitle] = useState<string>('');

  const ecgRef = useRef<HTMLCanvasElement | null>(null);
  const photoRef = useRef<HTMLCanvasElement | null>(null);

  const applyBioPreset = (p: BioExperimentPreset, record = false) => {
    setTool(p.tool);
    setActiveExpTitle(p.title);
    if (p.cellKind) setCellKind(p.cellKind);
    if (p.activity !== undefined) setActivity(p.activity);
    if (p.sunlight !== undefined) setSunlight(p.sunlight);
    if (p.co2 !== undefined) setCo2(p.co2);
    if (p.water !== undefined) setWater(p.water);
    if (p.dnaInput) setDnaInput(p.dnaInput);
    if (record) onPracticalAction();
  };

  useEffect(() => {
    const first = BIO_GRADE_EXPERIMENTS[grade][0];
    if (first) applyBioPreset(first, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade]);

  const visibleOrganelles = useMemo(() => ORGANELLES.filter((o) => o.in.includes(cellKind)), [cellKind]);
  useEffect(() => {
    if (!visibleOrganelles.some((o) => o.id === selectedOrg.id)) setSelectedOrg(visibleOrganelles[0]);
  }, [visibleOrganelles, selectedOrg.id]);

  const bpm = [58, 86, 128, 172][activity];
  const breaths = [12, 18, 28, 42][activity];
  const photoRate = Math.min(sunlight, co2, water);
  const limiter = photoRate === sunlight ? 'Sunlight' : photoRate === co2 ? 'CO₂' : 'Water';

  // Live ECG heartbeat animation
  useEffect(() => {
    if (tool !== 'heart') return;
    const canvas = ecgRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let rafId = 0;

    const ecgShape = (phase: number) => {
      if (phase < 0.08) return -Math.sin((phase / 0.08) * Math.PI) * 10;
      if (phase > 0.16 && phase < 0.2) return 10;
      if (phase >= 0.2 && phase < 0.25) return -78 * Math.sin(((phase - 0.2) / 0.05) * Math.PI);
      if (phase >= 0.25 && phase < 0.3) return 24 * Math.sin(((phase - 0.25) / 0.05) * Math.PI);
      if (phase > 0.42 && phase < 0.56) return -Math.sin(((phase - 0.42) / 0.14) * Math.PI) * 18;
      return 0;
    };

    const render = (ts: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const speed = (bpm / 60) * 0.6;
      const offset = (ts * 0.001 * speed) % 1;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#062038';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 3) {
        const phase = ((x / W) * 2.4 + offset) % 1;
        const y = H * 0.62 + ecgShape(phase);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [tool, bpm]);

  // Live photosynthesis O2 bubble tank
  useEffect(() => {
    if (tool !== 'photo') return;
    const canvas = photoRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const bubbles = Array.from({ length: 28 }, (_, i) => ({
      x: 130 + ((i * 23) % 190),
      y: 90 + ((i * 19) % 110),
      r: 2 + (i % 4),
      v: 0.4 + (i % 5) * 0.25,
    }));
    let rafId = 0;

    const render = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0b1e49';
      ctx.fillRect(0, 0, W, H);

      // Sun rays scaled by sunlight slider
      const sunAlpha = Math.max(0.08, sunlight / 100);
      ctx.fillStyle = `rgba(250, 204, 21, ${sunAlpha})`;
      ctx.beginPath(); ctx.arc(54, 44, 24, 0, Math.PI * 2); ctx.fill();

      // Water tank
      ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
      ctx.fillRect(100, 74, 260, 146);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(100, 74, 260, 146);

      // Leaf sprig
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.ellipse(230, 178, 72, 22, -0.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#065f46'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(162, 184); ctx.lineTo(298, 172); ctx.stroke();

      // Active O2 bubbles proportional to photoRate
      const activeCount = Math.round((photoRate / 100) * bubbles.length);
      ctx.fillStyle = '#e0f2fe';
      for (let i = 0; i < activeCount; i++) {
        const b = bubbles[i];
        b.y -= b.v * (0.5 + photoRate / 65);
        if (b.y < 82) b.y = 172;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText(`O₂ Output: ${photoRate}%`, 112, 96);
      ctx.fillStyle = '#fde047';
      ctx.fillText(`Limiting factor: ${limiter}`, 112, 114);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [tool, sunlight, photoRate, limiter]);

  const cleanDna = dnaInput.toUpperCase().replace(/[^ATGC]/g, '').slice(0, 18);
  const compDna = cleanDna.split('').map((b) => COMPLEMENT[b] ?? '').join('');
  const mrna = cleanDna.split('').map((b) => TO_MRNA[b] ?? '').join('');
  const codons = useMemo(() => {
    const out: Array<{ codon: string; aa: string }> = [];
    for (let i = 0; i + 2 < mrna.length; i += 3) {
      const c = mrna.slice(i, i + 3);
      out.push({ codon: c, aa: CODON_MAP[c] ?? 'Amino' });
    }
    return out;
  }, [mrna]);

  const bioExps = BIO_GRADE_EXPERIMENTS[grade];

  return (
    <div className="space-y-4">
      {/* Grade-matched Biology Experiments */}
      <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/25 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            {GRADE_OPTIONS.find((g) => g.id === grade)?.label} Biology Experiments
          </p>
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Tap any card to load
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {bioExps.map((exp) => {
            const active = activeExpTitle === exp.title;
            return (
              <button
                key={`${grade}-${exp.title}`}
                type="button"
                onClick={() => { playCorrect(); applyBioPreset(exp, true); }}
                className={`rounded-xl p-2.5 text-left border transition-all ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                }`}
              >
                <p className="text-xs font-extrabold flex items-center gap-1.5">
                  <span>{exp.emoji}</span>
                  <span className="truncate">{exp.title}</span>
                </p>
                <p className={`text-[10px] mt-0.5 leading-snug ${active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {exp.goal}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
          {[
            { id: 'cell', label: 'Cell Scope', icon: Microscope },
            { id: 'heart', label: 'Heartbeat ECG', icon: Activity },
            { id: 'photo', label: 'Photosynthesis', icon: Leaf },
            { id: 'dna', label: 'DNA Builder', icon: Dna },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { playTap(); setTool(t.id as typeof tool); }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  tool === t.id ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onAskMork(`For ${GRADE_OPTIONS.find((g) => g.id === grade)?.label}: explain ${tool === 'cell' ? `${selectedOrg.name} in a ${cellKind} cell` : tool === 'heart' ? `why heart rate reaches ${bpm} bpm during activity` : tool === 'photo' ? `how ${limiter} limits photosynthesis` : `how DNA ${cleanDna} becomes mRNA ${mrna}`}.`)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 text-xs font-bold"
        >
          <Bot className="h-3.5 w-3.5" /> Ask Mork
        </button>
      </div>

      {tool === 'cell' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 rounded-2xl border-2 border-blue-500/40 bg-[#0b1e49] p-4 space-y-3 text-white">
            <div className="flex gap-1.5">
              {(['plant', 'animal', 'bacteria'] as CellKind[]).map((ck) => (
                <button
                  key={ck}
                  type="button"
                  onClick={() => { playTap(); setCellKind(ck); }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${
                    cellKind === ck ? 'bg-cyan-400 text-slate-950' : 'bg-blue-950 text-blue-200 border border-blue-400/25'
                  }`}
                >
                  {ck} cell
                </button>
              ))}
            </div>
            <svg viewBox="0 0 360 220" className="w-full h-auto rounded-xl bg-slate-950/60">
              {cellKind === 'plant' ? (
                <rect x="34" y="24" width="292" height="172" rx="28" fill="#064e3b" stroke="#34d399" strokeWidth="6" />
              ) : (
                <ellipse cx="180" cy="110" rx="146" ry="86" fill={cellKind === 'animal' ? '#1e3a8a' : '#312e81'} stroke="#38bdf8" strokeWidth="4" />
              )}
              {visibleOrganelles.map((o) => (
                <g key={o.id} className="cursor-pointer" onClick={() => { playTap(); setSelectedOrg(o); }}>
                  <circle cx={o.x} cy={o.y - 10} r={o.r} fill={o.color} stroke={selectedOrg.id === o.id ? '#ffffff' : 'transparent'} strokeWidth="3" />
                  <text x={o.x} y={o.y - 6} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">{o.name.split(' ')[0]}</text>
                </g>
              ))}
            </svg>
          </div>
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <p className="text-[11px] font-bold uppercase text-blue-600 dark:text-cyan-300">Tap any cell part to inspect</p>
            <h3 className="font-display text-xl font-extrabold">{selectedOrg.name}</h3>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {gradeExplain(grade, {
                simple: selectedOrg.simple,
                mid: selectedOrg.mid,
                advanced: selectedOrg.advanced,
                g4_5: `🔎 Grades 4–5 (${cellKind} cell): ${selectedOrg.simple} Together with the cell wall/membrane, it keeps the cell alive!`,
                g9_10: `📊 Grades 9–10 (${cellKind} cell): ${selectedOrg.mid} (${selectedOrg.advanced})`,
              })}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {visibleOrganelles.map((o) => (
                <button key={o.id} type="button" onClick={() => { playTap(); setSelectedOrg(o); }} className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${selectedOrg.id === o.id ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                  {o.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tool === 'heart' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 rounded-2xl border-2 border-blue-500/40 bg-[#0b1e49] p-4 space-y-2 text-white">
            <canvas ref={ecgRef} width={640} height={210} className="w-full h-auto rounded-xl" />
            <div className="flex items-center justify-between text-xs font-mono px-1">
              <span className="text-emerald-300 font-bold">♥ {bpm} BPM</span>
              <span className="text-cyan-300">Breathing: {breaths} breaths/min</span>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <p className="text-xs font-bold uppercase text-slate-500">Pick Activity Level</p>
            <div className="grid grid-cols-2 gap-2">
              {['Sleep', 'Walk', 'Jog', 'Sprint'].map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => { playTap(); setActivity(idx); }}
                  className={`rounded-xl py-2.5 text-xs font-extrabold border ${
                    activity === idx ? 'bg-rose-600 text-white border-rose-500' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
              {gradeValue(grade, {
                g1_3: `🌟 Grades 1–3: Feel your chest! Running makes your heart drum faster (${bpm} beats/min) to give muscles super fuel!`,
                g4_5: `🔎 Grades 4–5: Faster movement jumps heartbeat to ${bpm} bpm and breathing to ${breaths}/min so blood delivers extra oxygen.`,
                g6_8: `📐 Grades 6–8: Muscles burn more glucose & O₂ during activity, raising heart rate (${bpm} bpm) and respiratory rate (${breaths}/min).`,
                g9_10: `📊 Grades 9–10: Autonomic nervous system boosts sinoatrial (SA) node pacing to ${bpm} bpm and tidal ventilation to support cellular respiration.`,
                g11_12: `🎓 Grades 11–12: Cardiac output Q = HR(${bpm}) × SV surges via β₁-adrenergic signaling; QRS complex period = ${(60 / bpm).toFixed(2)} s.`,
              })}
            </p>
          </div>
        </div>
      )}

      {tool === 'photo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 rounded-2xl border-2 border-blue-500/40 bg-[#0b1e49] p-3">
            <canvas ref={photoRef} width={460} height={240} className="w-full h-auto rounded-xl" />
          </div>
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3.5">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="inline-flex items-center gap-1"><Sun className="h-3.5 w-3.5 text-amber-500" /> Sunlight</span>
                <span className="font-mono">{sunlight}%</span>
              </div>
              <input type="range" min={0} max={100} value={sunlight} onChange={(e) => setSunlight(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>CO₂ Air</span>
                <span className="font-mono">{co2}%</span>
              </div>
              <input type="range" min={0} max={100} value={co2} onChange={(e) => setCo2(Number(e.target.value))} className="w-full accent-slate-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Water</span>
                <span className="font-mono">{water}%</span>
              </div>
              <input type="range" min={0} max={100} value={water} onChange={(e) => setWater(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {gradeValue(grade, {
                g1_3: `🌟 Grades 1–3: Leaves drink water + sunlight + air to bubble fresh oxygen (${photoRate}%)! Give them more ${limiter} to bubble faster!`,
                g4_5: `🔎 Grades 4–5: Plants make their own food in sunlight. Right now the bottleneck holding back oxygen bubbles is ${limiter}.`,
                g6_8: `📐 Grades 6–8: 6CO₂ + 6H₂O + Light → Glucose + 6O₂. Output (${photoRate}%) is capped by the lowest input (${limiter}).`,
                g9_10: `📊 Grades 9–10: Light-dependent & Calvin cycle throughput hits ${photoRate}% — increasing non-limiting factors won't boost O₂ until ${limiter} rises.`,
                g11_12: `🎓 Grades 11–12: Blackman's law of limiting factors caps net O₂ evolution at min(I_light, [CO₂], H₂O) = ${photoRate}% (rate-limited by ${limiter}).`,
              })}
            </p>
          </div>
        </div>
      )}

      {tool === 'dna' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold">Type DNA Letters (A, T, G, C):</label>
            <input
              type="text"
              value={dnaInput}
              onChange={(e) => setDnaInput(e.target.value.toUpperCase().replace(/[^ATGC]/g, '').slice(0, 18))}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 font-mono text-sm font-bold tracking-widest uppercase w-56"
            />
          </div>
          <div className="rounded-2xl bg-[#0b1e49] text-white p-4 font-mono text-sm space-y-2 overflow-x-auto">
            <p><span className="text-blue-200 text-xs mr-2">DNA 1:</span> <span className="tracking-widest text-cyan-300 font-bold">{cleanDna || '—'}</span></p>
            <p><span className="text-blue-200 text-xs mr-2">DNA 2:</span> <span className="tracking-widest text-amber-300 font-bold">{compDna || '—'}</span></p>
            {grade !== 'g1_3' && grade !== 'g4_5' && (
              <p><span className="text-blue-200 text-xs mr-2">mRNA:</span> <span className="tracking-widest text-emerald-300 font-bold">{mrna || '—'}</span></p>
            )}
          </div>
          {(grade === 'g9_10' || grade === 'g11_12') && (
            <div className="flex flex-wrap gap-2">
              {codons.map((c, idx) => (
                <div key={idx} className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 px-3 py-2 text-center">
                  <p className="font-mono text-xs font-bold text-blue-700 dark:text-cyan-300">{c.codon}</p>
                  <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{c.aa}</p>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5">
            {gradeValue(grade, {
              g1_3: `🌟 Grades 1–3: DNA is a secret recipe built from 4 puzzle letters (A, T, G, C) that always match in pairs!`,
              g4_5: `🔎 Grades 4–5: Notice how A pairs with T and G pairs with C across both strands (${cleanDna.length} letters long).`,
              g6_8: `📐 Grades 6–8: Transcription copies DNA into single-strand mRNA (replacing T with U) to carry instructions out of the nucleus.`,
              g9_10: `📊 Grades 9–10: Ribosomes read 3-base mRNA codons (${codons.length} complete triplet${codons.length === 1 ? '' : 's'}) to assemble amino acids.`,
              g11_12: `🎓 Grades 11–12: 5'→3' antisense transcription yields ${codons.map((c) => c.aa).join(' → ') || 'polypeptide chain'}; degeneracy & wobble occur at position 3.`,
            })}
          </p>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// MAIN SCIENCE LAB SCREEN + GRADE 1-12 & LAB GRADING SYSTEM
// =========================================================================
export function ScienceLabScreen({ onAskMork }: ScienceLabScreenProps) {
  const { awardXpAndCoins } = useAuth();
  const [discipline, setDiscipline] = useState<LabDiscipline>('chemistry');
  const [gradeNumber, setGradeNumber] = useState<number>(() => {
    try {
      const savedNum = Number(window.localStorage.getItem(GRADE_NUM_STORAGE_KEY) || 0);
      if (savedNum >= 1 && savedNum <= 12) return savedNum;
      const savedBand = window.localStorage.getItem(GRADE_STORAGE_KEY) as GradeBand | null;
      if (savedBand === 'g1_3') return 2;
      if (savedBand === 'g4_5') return 5;
      if (savedBand === 'g6_8') return 7;
      if (savedBand === 'g9_10') return 10;
      if (savedBand === 'g11_12') return 12;
    } catch {
      // ignore
    }
    return 7;
  });
  const grade = gradeNumberToBand(gradeNumber);

  const [gradebook, setGradebook] = useState<LabGradebook>(() => loadLabGradebook());
  const [examOpen, setExamOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [examDiscipline, setExamDiscipline] = useState<LabDiscipline>('chemistry');
  const [examIdx, setExamIdx] = useState(0);
  const [selectedAns, setSelectedAns] = useState<number | null>(null);
  const [examCorrect, setExamCorrect] = useState(0);
  const [examDone, setExamDone] = useState(false);

  const handleSelectGradeNumber = (num: number) => {
    playTap();
    setGradeNumber(num);
    const band = gradeNumberToBand(num);
    try {
      window.localStorage.setItem(GRADE_NUM_STORAGE_KEY, String(num));
      window.localStorage.setItem(GRADE_STORAGE_KEY, band);
    } catch {
      // ignore
    }
  };

  const recordPracticalAction = useCallback((disc: LabDiscipline) => {
    setGradebook((prev) => {
      const next: LabGradebook = {
        ...prev,
        [disc]: {
          ...prev[disc],
          actionsDone: prev[disc].actionsDone + 1,
          lastUpdatedAt: Date.now(),
        },
      };
      saveLabGradebook(next);
      return next;
    });
  }, []);

  const openPracticalExam = (disc: LabDiscipline) => {
    playTap();
    setExamDiscipline(disc);
    setExamIdx(0);
    setSelectedAns(null);
    setExamCorrect(0);
    setExamDone(false);
    setExamOpen(true);
  };

  const resetAllLabGrades = () => {
    playTap();
    const blank = emptyLabGradebook();
    saveLabGradebook(blank);
    setGradebook(blank);
  };

  const activeGradeMeta = GRADE_OPTIONS.find((g) => g.id === grade) ?? GRADE_OPTIONS[2];
  const examQuestions = useMemo(
    () => getLabQuestions(examDiscipline, grade),
    [examDiscipline, grade]
  );

  const subjectScores = useMemo(() => {
    const map: Record<LabDiscipline, number | null> = {
      chemistry: computeDisciplinePercent(gradebook.chemistry),
      physics: computeDisciplinePercent(gradebook.physics),
      biology: computeDisciplinePercent(gradebook.biology),
    };
    const gradedVals = Object.values(map).filter((v): v is number => v !== null);
    const avgPct =
      gradedVals.length > 0
        ? Math.round(gradedVals.reduce((s, n) => s + n, 0) / gradedVals.length)
        : null;
    const totalExperiments =
      gradebook.chemistry.actionsDone +
      gradebook.physics.actionsDone +
      gradebook.biology.actionsDone;
    return { map, avgPct, totalExperiments };
  }, [gradebook]);

  const currentDiscScore = subjectScores.map[discipline];
  const currentDiscGrade = currentDiscScore !== null ? getLetterGrade(currentDiscScore) : null;
  const overallGrade =
    subjectScores.avgPct !== null ? getLetterGrade(subjectScores.avgPct) : null;

  const handleSubmitExamAnswer = (optIdx: number) => {
    if (selectedAns !== null) return;
    const currentQ = examQuestions[examIdx];
    if (!currentQ) return;
    setSelectedAns(optIdx);
    if (optIdx === currentQ.correctIdx) {
      playCorrect();
      setExamCorrect((c) => c + 1);
    } else {
      playWrong();
    }
  };

  const handleNextExamStep = () => {
    if (selectedAns === null) return;
    if (examIdx + 1 < examQuestions.length) {
      playTap();
      setExamIdx((i) => i + 1);
      setSelectedAns(null);
      return;
    }
    // Finish Practical Exam and compute grade
    const pct = Math.round((examCorrect / Math.max(1, examQuestions.length)) * 100);
    setGradebook((prev) => {
      const existing = prev[examDiscipline];
      const next: LabGradebook = {
        ...prev,
        [examDiscipline]: {
          actionsDone: Math.max(1, existing.actionsDone),
          quizScorePct: pct,
          quizAttempts: existing.quizAttempts + 1,
          lastUpdatedAt: Date.now(),
        },
      };
      saveLabGradebook(next);
      return next;
    });
    if (pct >= 60) {
      playVictory();
      const xpGain = pct >= 90 ? 45 : 25;
      const coinsGain = pct >= 90 ? 25 : 12;
      void awardXpAndCoins(xpGain, coinsGain).catch(() => {});
    }
    setExamDone(true);
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Crisp High-Contrast Royal Blue Header + Grade 1-12 Picker + Live Lab Gradebook */}
      <section className="rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 border border-blue-400/50 text-white p-5 sm:p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <FlaskConical className="h-6 w-6 text-cyan-200" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight">MADSSLAB Science Lab</h1>
              <p className="text-xs text-blue-100">
                Grade {gradeNumber} ({activeGradeMeta.label}) · {activeGradeMeta.kitName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openPracticalExam(discipline)}
              className="min-h-[38px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <ClipboardCheck className="h-4 w-4" />
              Take Graded Practical ({discipline.charAt(0).toUpperCase() + discipline.slice(1)})
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setReportOpen(true);
              }}
              className="min-h-[38px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white px-3.5 text-xs font-extrabold inline-flex items-center gap-1.5 transition"
            >
              <Award className="h-4 w-4 text-amber-300" />
              Report Card
              {overallGrade && (
                <span className="ml-1 rounded-md bg-emerald-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-black">
                  {overallGrade.letter} ({subjectScores.avgPct}%)
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Grade 1 - 12 Individual Selector */}
        <div className="space-y-2 pt-2 border-t border-white/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-100 inline-flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-amber-300" />
              Select Grade (1–12):
            </span>
            <span className="text-[11px] font-semibold text-amber-200">
              {activeGradeMeta.focus}
            </span>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleSelectGradeNumber(num)}
                className={`min-h-[34px] rounded-xl text-xs font-extrabold transition ${
                  gradeNumber === num
                    ? 'bg-amber-400 text-slate-950 shadow-sm scale-[1.03]'
                    : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                }`}
              >
                G{num}
              </button>
            ))}
          </div>
        </div>

        {/* Live Lab Grade Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <div className="rounded-2xl bg-slate-950/35 border border-white/15 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-blue-200 font-bold">Active Lab Grade</p>
            <p className="text-sm font-extrabold mt-0.5">
              {currentDiscGrade ? `${currentDiscGrade.letter} · ${currentDiscScore}%` : 'Not Graded Yet'}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/35 border border-white/15 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-blue-200 font-bold">Overall Lab GPA</p>
            <p className="text-sm font-extrabold mt-0.5">
              {overallGrade ? `${overallGrade.gpa.toFixed(1)} / 4.0 (${overallGrade.letter})` : 'Run Lab + Quiz'}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/35 border border-white/15 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-blue-200 font-bold">Experiments Done</p>
            <p className="text-sm font-extrabold mt-0.5 tabular-nums">{subjectScores.totalExperiments} Runs</p>
          </div>
          <div className="rounded-2xl bg-slate-950/35 border border-white/15 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-blue-200 font-bold">Practical Credit</p>
            <p className="text-sm font-extrabold mt-0.5 tabular-nums">
              {Math.min(100, Math.round((gradebook[discipline].actionsDone / 4) * 100))}% Done
            </p>
          </div>
        </div>
      </section>

      {/* Discipline Tabs */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { id: 'chemistry' as LabDiscipline, label: 'Chemistry', desc: 'Mix-anything beaker & atoms', icon: Beaker },
          { id: 'physics' as LabDiscipline, label: 'Physics', desc: 'Cannon, pendulum & circuits', icon: Zap },
          { id: 'biology' as LabDiscipline, label: 'Biology', desc: 'Cells, ECG, plants & DNA', icon: Microscope },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = discipline === tab.id;
          const discPct = subjectScores.map[tab.id];
          const discInfo = discPct !== null ? getLetterGrade(discPct) : null;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => { playSwitch(); setDiscipline(tab.id); }}
              className={`rounded-2xl p-3.5 text-left border transition flex items-center justify-between gap-2 ${
                active
                  ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-white/20' : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-300'}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-extrabold truncate">{tab.label}</p>
                  <p className={`text-[11px] truncate hidden sm:block ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>{tab.desc}</p>
                </div>
              </div>
              {discInfo && (
                <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-black ${discInfo.badgeClass}`}>
                  {discInfo.letter}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Bench */}
      {discipline === 'chemistry' && (
        <ChemistryBench
          grade={grade}
          onAskMork={onAskMork}
          onPracticalAction={() => recordPracticalAction('chemistry')}
        />
      )}
      {discipline === 'physics' && (
        <PhysicsBench
          grade={grade}
          onAskMork={onAskMork}
          onPracticalAction={() => recordPracticalAction('physics')}
        />
      )}
      {discipline === 'biology' && (
        <BiologyBench
          grade={grade}
          onAskMork={onAskMork}
          onPracticalAction={() => recordPracticalAction('biology')}
        />
      )}

      {/* Graded Lab Practical Exam Modal */}
      {examOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm overflow-y-auto overscroll-contain flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="my-auto w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-cyan-300">
                  Grade {gradeNumber} · {examDiscipline.toUpperCase()} PRACTICAL CHECK
                </span>
                <h2 className="font-display text-lg font-extrabold">Lab Practical Assessment</h2>
              </div>
              <button
                type="button"
                onClick={() => setExamOpen(false)}
                aria-label="Close practical check"
                className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!examDone ? (
              (() => {
                const q = examQuestions[examIdx];
                if (!q) return null;
                return (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                      <span>Question {examIdx + 1} of {examQuestions.length}</span>
                      <span>Score: {examCorrect}/{examQuestions.length}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {q.q}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => {
                        const picked = selectedAns === oIdx;
                        const isCorrect = oIdx === q.correctIdx;
                        let style = 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-400';
                        if (selectedAns !== null) {
                          if (isCorrect) style = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                          else if (picked) style = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={selectedAns !== null}
                            onClick={() => handleSubmitExamAnswer(oIdx)}
                            className={`w-full rounded-2xl border p-3 text-left text-xs font-bold flex items-center justify-between gap-2 transition ${style}`}
                          >
                            <span>{opt}</span>
                            {selectedAns !== null && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
                            {selectedAns !== null && picked && !isCorrect && <XCircle className="h-4 w-4 text-rose-500 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    {selectedAns !== null && (
                      <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 space-y-2">
                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                          {q.explanation}
                        </p>
                        <button
                          type="button"
                          onClick={handleNextExamStep}
                          className="w-full min-h-[40px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold"
                        >
                          {examIdx + 1 < examQuestions.length ? 'Next Question →' : 'Finish & Record Grade'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              (() => {
                const finalPct = subjectScores.map[examDiscipline] ?? 0;
                const gradeInfo = getLetterGrade(finalPct);
                return (
                  <div className="space-y-4 text-center py-2">
                    <div className={`mx-auto w-20 h-20 rounded-3xl flex flex-col items-center justify-center shadow-lg ${gradeInfo.badgeClass}`}>
                      <span className="font-display text-3xl font-black">{gradeInfo.letter}</span>
                      <span className="text-[11px] font-bold">{finalPct}%</span>
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-extrabold">{gradeInfo.summary}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Practical Exam: {examCorrect}/{examQuestions.length} correct · Lab runs logged: {gradebook[examDiscipline].actionsDone}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 justify-center">
                      <button
                        type="button"
                        onClick={() => openPracticalExam(examDiscipline)}
                        className="min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                      >
                        Retake Assessment
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExamOpen(false);
                          onAskMork(`I just scored ${finalPct}% (${gradeInfo.letter}) on Grade ${gradeNumber} ${examDiscipline} lab practical! Give me a quick next tip.`);
                        }}
                        className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                      >
                        <Bot className="h-3.5 w-3.5" />
                        Review with Mork
                      </button>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* Full Lab Report Card Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm overflow-y-auto overscroll-contain flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="my-auto w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                  GRADE {gradeNumber} ACADEMIC RECORD
                </span>
                <h2 className="font-display text-lg font-extrabold">MADSSLAB Official Report Card</h2>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report card"
                className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-blue-100 font-semibold">Cumulative Lab GPA</p>
                <p className="font-display text-2xl font-black">
                  {overallGrade ? `${overallGrade.gpa.toFixed(2)} · ${overallGrade.letter}` : '—'}
                </p>
                <p className="text-[11px] text-blue-100 mt-0.5">
                  {overallGrade ? `${subjectScores.avgPct}% Average · ${overallGrade.summary}` : 'Run experiments & complete Practical Checks'}
                </p>
              </div>
              <Award className="h-10 w-10 text-amber-300 shrink-0" />
            </div>

            <div className="space-y-2.5">
              {(['chemistry', 'physics', 'biology'] as LabDiscipline[]).map((disc) => {
                const rec = gradebook[disc];
                const pct = subjectScores.map[disc];
                const info = pct !== null ? getLetterGrade(pct) : null;
                return (
                  <div
                    key={disc}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-extrabold capitalize">{disc}</p>
                      <p className="text-[11px] text-slate-500">
                        {rec.actionsDone} experiments · Practical exam:{' '}
                        {rec.quizScorePct !== null ? `${rec.quizScorePct}%` : 'Not taken'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {info ? (
                        <span className={`rounded-xl px-2.5 py-1 text-xs font-black ${info.badgeClass}`}>
                          {info.letter} ({pct}%)
                        </span>
                      ) : (
                        <span className="rounded-xl px-2.5 py-1 text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-500">
                          Pending
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setReportOpen(false);
                          setDiscipline(disc);
                          openPracticalExam(disc);
                        }}
                        className="rounded-xl bg-blue-600 text-white px-2.5 py-1 text-[11px] font-bold"
                      >
                        Test
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={resetAllLabGrades}
                className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline"
              >
                Reset Lab Grades
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="min-h-[38px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-extrabold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
