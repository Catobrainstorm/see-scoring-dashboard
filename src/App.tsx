/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  ChartData,
  ChartOptions
} from 'chart.js';
import { Radar as RadarChart } from 'react-chartjs-2';
import { 
  ShieldCheck, 
  Zap, 
  Target, 
  Calculator, 
  Moon, 
  Sun, 
  Info,
  RefreshCw,
  TrendingUp,
  Activity,
  Layers,
  Download,
  FileText,
  Save,
  Loader2,
  Settings2,
  ChevronRight,
  Globe,
  Clock,
  Box,
  Link,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Database,
  ChevronDown,
  ChevronUp,
  History,
  Quote
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Register Chart.js components
ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

/**
 * Utility for merging tailwind classes
 */
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Parameter = {
  id: string;
  name: string;
  description: string;
  value: number;
  // Data Mode properties
  rawValue?: number;
  unit?: string;
  isDataDriven?: boolean;
  thresholds?: { min: number; max: number; inverse: boolean };
  // AI Suggestion properties
  isAiSuggested?: boolean;
  isOverridden?: boolean;
  suggestionReason?: string;
  confidence?: number;
  evidenceSnippet?: string;
  origin?: 'Inferred' | 'Evidence-based' | 'Manual' | 'Initial';
};

type Section = {
  id: 'sufficiency' | 'effectiveness' | 'efficiency';
  title: string;
  description: string;
  testQuestion: string;
  icon: React.ReactNode;
  color: string;
  parameters: Parameter[];
};

type AnalysisSetup = {
  subject: string;
  mode: 'single' | 'compare';
  function: string;
  unit: string;
  context: string;
  horizon: 'short' | 'medium' | 'long';
  isGenerated: boolean;
  // Inferred properties
  inferredCategory?: string;
  inferredEmphasis?: string;
  showInference?: boolean;
};

type EvidenceSource = {
  id: string;
  title: string;
  type: 'report' | 'article' | 'dataset' | 'academic';
  summary: string;
  relevance: 'high' | 'medium' | 'low';
  url: string;
  selected: boolean;
  isMocked?: boolean;
};

type EvidenceState = {
  manualNotes: string;
  links: string[];
  isWebResearchEnabled: boolean;
  discoveredSources: EvidenceSource[];
  isSearching: boolean;
};

const INITIAL_EVIDENCE: EvidenceState = {
  manualNotes: '',
  links: [],
  isWebResearchEnabled: false,
  discoveredSources: [],
  isSearching: false,
};

type SystemCategory = {
  name: string;
  keywords: string[];
  defaultFunction: string;
  defaultUnit: string;
  emphasis: string;
};

const SYSTEM_CATEGORIES: SystemCategory[] = [
  {
    name: "Transport system",
    keywords: ["vehicle", "transport", "car", "bus", "train", "plane", "mobility", "shipping", "logistics"],
    defaultFunction: "Transport people or goods efficiently from A to B",
    defaultUnit: "per km or per passenger-km",
    emphasis: "Efficiency (Energy intensity), Sufficiency (Volume appropriateness)"
  },
  {
    name: "Waste system",
    keywords: ["waste", "collection", "recycling", "landfill", "compost", "circular", "trash", "refuse", "sewage"],
    defaultFunction: "Collect, process, recover, or reduce waste materials",
    defaultUnit: "per ton of waste processed",
    emphasis: "Efficiency (Waste intensity), Effectiveness (Net system benefit)"
  },
  {
    name: "Energy system",
    keywords: ["energy", "power", "solar", "wind", "grid", "electricity", "fuel", "battery", "utility", "nuclear"],
    defaultFunction: "Generate, store, or distribute usable energy",
    defaultUnit: "per kWh or per MWh",
    emphasis: "Efficiency (Energy intensity), Effectiveness (Reliability)"
  },
  {
    name: "Agricultural system",
    keywords: ["farm", "agriculture", "food", "crop", "livestock", "irrigation", "soil", "harvest", "forestry"],
    defaultFunction: "Produce food or fiber sustainably",
    defaultUnit: "per ton of produce or per hectare",
    emphasis: "Efficiency (Water intensity, Land intensity), Sufficiency (Need-fit)"
  },
  {
    name: "City system",
    keywords: ["city", "urban", "municipality", "infrastructure", "district", "housing", "planning", "smart city"],
    defaultFunction: "Provide urban services and high-quality outcomes for residents",
    defaultUnit: "per resident per year",
    emphasis: "Effectiveness (Equity of outcome, Resilience), Sufficiency (System ceiling)"
  },
  {
    name: "Policy",
    keywords: ["policy", "government", "regulation", "law", "mandate", "program", "initiative", "subsidy"],
    defaultFunction: "Deliver public outcomes and social value through regulation or support",
    defaultUnit: "per population served or per year",
    emphasis: "Effectiveness (Goal clarity, Outcome achievement), Sufficiency (Behavioral sufficiency)"
  },
  {
    name: "Business model",
    keywords: ["business", "startup", "revenue", "subscription", "marketplace", "platform", "company", "retail"],
    defaultFunction: "Generate sustainable value for stakeholders and users",
    defaultUnit: "per customer or per transaction",
    emphasis: "Efficiency (Cost efficiency), Sufficiency (Consumption intensity)"
  },
  {
    name: "Service",
    keywords: ["service", "hospitality", "healthcare", "education", "consulting", "maintenance", "software"],
    defaultFunction: "Deliver ongoing value and utility to users",
    defaultUnit: "per user or per service cycle",
    emphasis: "Effectiveness (User usefulness), Efficiency (Labor efficiency)"
  },
  {
    name: "Industry system",
    keywords: ["industry", "manufacturing", "factory", "production", "supply chain", "process", "mining"],
    defaultFunction: "Produce goods through industrial processes",
    defaultUnit: "per unit produced",
    emphasis: "Efficiency (Material intensity), Effectiveness (Functional performance)"
  },
  {
    name: "Product",
    keywords: ["product", "device", "appliance", "tool", "hardware", "gadget", "furniture"],
    defaultFunction: "Deliver a defined user function or utility",
    defaultUnit: "per product or per use cycle",
    emphasis: "Sufficiency (Longevity adequacy), Effectiveness (Functional performance)"
  }
];

const INITIAL_SETUP: AnalysisSetup = {
  subject: '',
  mode: 'single',
  function: '',
  unit: '',
  context: '',
  horizon: 'medium',
  isGenerated: false,
  showInference: false
};

const INITIAL_SECTIONS: Section[] = [
  {
    id: 'sufficiency',
    title: 'Sufficiency',
    description: 'Determine whether something is appropriately sized and restrained, instead of excessive.',
    testQuestion: '“What is enough here, and where does excess begin?”',
    icon: <ShieldCheck className="w-5 h-5" />,
    color: 'blue',
    parameters: [
      { id: 'need_fit', name: 'Need-fit', description: 'Does it solve a real need or create artificial demand?', value: 3 },
      { id: 'demand_threshold', name: 'Demand threshold', description: 'What is the minimum level required to satisfy the function?', value: 3 },
      { id: 'volume_appropriateness', name: 'Volume appropriateness', description: 'Are we producing/consuming too much relative to actual use?', value: 3 },
      { id: 'resource_necessity', name: 'Resource necessity', description: 'Are all inputs necessary, or are some luxury/excess inputs?', value: 3 },
      { id: 'longevity_adequacy', name: 'Longevity adequacy', description: 'Is the solution lasting long enough for its intended purpose?', value: 3 },
      { id: 'functional_completeness', name: 'Functional completeness', description: 'Does it provide enough performance without overengineering?', value: 3 },
      { id: 'consumption_intensity', name: 'Consumption intensity', description: 'How much consumption does it encourage beyond need?', value: 3 },
      { id: 'substitution_potential', name: 'Substitution potential', description: 'Could a lighter, smaller, shared, reused, or lower-impact alternative do the job?', value: 3 },
      { id: 'behavioral_sufficiency', name: 'Behavioral sufficiency', description: 'Does the model encourage moderation, durability, repair, and reuse?', value: 3 },
      { id: 'system_ceiling', name: 'System ceiling', description: 'At what point does more become wasteful, harmful, or counterproductive?', value: 3 },
    ],
  },
  {
    id: 'effectiveness',
    title: 'Effectiveness',
    description: 'Check whether the thing actually delivers the intended outcome.',
    testQuestion: '“Does this truly work for the purpose it claims to serve?”',
    icon: <Target className="w-5 h-5" />,
    color: 'emerald',
    parameters: [
      { id: 'goal_clarity', name: 'Goal clarity', description: 'Is the intended outcome clearly defined?', value: 3 },
      { id: 'outcome_achievement', name: 'Outcome achievement', description: 'Does it actually solve the problem?', value: 3 },
      { id: 'functional_performance', name: 'Functional performance', description: 'How well does it perform the task it exists for?', value: 3 },
      { id: 'reliability', name: 'Reliability', description: 'Does it work consistently over time?', value: 3 },
      { id: 'user_usefulness', name: 'User usefulness', description: 'Does it create real value for the user or system?', value: 3 },
      { id: 'context_fit', name: 'Context fit', description: 'Does it work in the real environment where it is deployed?', value: 3 },
      { id: 'equity_of_outcome', name: 'Equity of outcome', description: 'Who benefits, who is excluded, and who bears the cost?', value: 3 },
      { id: 'resilience', name: 'Resilience', description: 'Does it remain useful under stress, shock, or changing conditions?', value: 3 },
      { id: 'unintended_consequences', name: 'Unintended consequences', description: 'Does solving one problem create another?', value: 3 },
      { id: 'net_system_benefit', name: 'Net system benefit', description: 'Does it improve the broader system, not just one isolated metric?', value: 3 },
    ],
  },
  {
    id: 'efficiency',
    title: 'Efficiency',
    description: 'Measure how well inputs are converted into outputs.',
    testQuestion: '“How much input is required for each unit of valuable result?”',
    icon: <Zap className="w-5 h-5" />,
    color: 'amber',
    parameters: [
      { id: 'material_intensity', name: 'Material intensity', description: 'Material used per unit of outcome', value: 3 },
      { 
        id: 'energy_intensity', 
        name: 'Energy intensity', 
        description: 'Energy used per unit of outcome', 
        value: 3,
        isDataDriven: true,
        unit: 'kWh',
        rawValue: 50,
        thresholds: { min: 0, max: 100, inverse: true }
      },
      { id: 'water_intensity', name: 'Water intensity', description: 'Water used per unit of outcome', value: 3 },
      { id: 'land_intensity', name: 'Land intensity', description: 'Land occupied per unit of outcome', value: 3 },
      { id: 'time_efficiency', name: 'Time efficiency', description: 'Time required per unit of result', value: 3 },
      { id: 'labor_efficiency', name: 'Labor efficiency', description: 'Human effort needed per unit of result', value: 3 },
      { 
        id: 'cost_efficiency', 
        name: 'Cost efficiency', 
        description: 'Financial input per unit of useful outcome', 
        value: 3,
        isDataDriven: true,
        unit: '$',
        rawValue: 500,
        thresholds: { min: 0, max: 1000, inverse: true }
      },
      { 
        id: 'emission_intensity', 
        name: 'Emission intensity', 
        description: 'Carbon or pollution per unit of outcome', 
        value: 3,
        isDataDriven: true,
        unit: 'kgCO2',
        rawValue: 25,
        thresholds: { min: 0, max: 50, inverse: true }
      },
      { 
        id: 'waste_intensity', 
        name: 'Waste intensity', 
        description: 'Waste generated per unit of outcome', 
        value: 3,
        isDataDriven: true,
        unit: 'kg',
        rawValue: 5,
        thresholds: { min: 0, max: 10, inverse: true }
      },
      { id: 'circular_recovery_rate', name: 'Circular recovery rate', description: 'Share of material recovered, reused, repaired, or recycled', value: 3 },
    ],
  },
];

export default function App() {
  const [setup, setSetup] = useState<AnalysisSetup>(() => {
    const saved = localStorage.getItem('see-dashboard-setup');
    return saved ? JSON.parse(saved) : INITIAL_SETUP;
  });
  const [evidence, setEvidence] = useState<EvidenceState>(() => {
    const saved = localStorage.getItem('see-dashboard-evidence');
    return saved ? JSON.parse(saved) : INITIAL_EVIDENCE;
  });
  const [sections, setSections] = useState<Section[]>(() => {
    const saved = localStorage.getItem('see-dashboard-sections');
    if (!saved) return INITIAL_SECTIONS;
    
    try {
      const savedData = JSON.parse(saved);
      return INITIAL_SECTIONS.map(initialSection => {
        const savedSection = savedData.find((s: any) => s.id === initialSection.id);
        if (!savedSection) return initialSection;
        
        return {
          ...initialSection,
          parameters: initialSection.parameters.map(initialParam => {
            const savedParam = savedSection.parameters.find((p: any) => p.id === initialParam.id);
            if (!savedParam) return initialParam;
            return { 
              ...initialParam, 
              value: savedParam.value, 
              rawValue: savedParam.rawValue,
              isAiSuggested: savedParam.isAiSuggested,
              isOverridden: savedParam.isOverridden,
              suggestionReason: savedParam.suggestionReason,
              confidence: savedParam.confidence,
              evidenceSnippet: savedParam.evidenceSnippet,
              origin: savedParam.origin || 'Initial'
            };
          })
        };
      });
    } catch (e) {
      console.error("Failed to parse saved sections", e);
      return INITIAL_SECTIONS;
    }
  });
  const [expandedParams, setExpandedParams] = useState<Record<string, boolean>>({});
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('see-dashboard-theme');
    return saved ? saved === 'dark' : false;
  });
  const [showResults, setShowResults] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [evaluationMode, setEvaluationMode] = useState<'manual' | 'data'>(() => {
    const saved = localStorage.getItem('see-dashboard-mode');
    return saved === 'data' ? 'data' : 'manual';
  });

  // Persist state
  useEffect(() => {
    localStorage.setItem('see-dashboard-setup', JSON.stringify(setup));
  }, [setup]);

  useEffect(() => {
    localStorage.setItem('see-dashboard-evidence', JSON.stringify(evidence));
  }, [evidence]);

  useEffect(() => {
    const dataToSave = sections.map(s => ({
      id: s.id,
      parameters: s.parameters.map(p => ({
        id: p.id,
        value: p.value,
        rawValue: p.rawValue
      }))
    }));
    localStorage.setItem('see-dashboard-sections', JSON.stringify(dataToSave));
  }, [sections]);

  useEffect(() => {
    localStorage.setItem('see-dashboard-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('see-dashboard-mode', evaluationMode);
  }, [evaluationMode]);

  // Toggle dark mode
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const calculateScoreFromRaw = (value: number, min: number, max: number, inverse: boolean) => {
    if (inverse) {
      // Lower is better: min = 5, max = 1
      const score = 5 - (4 * (value - min) / (max - min));
      return Math.min(5, Math.max(1, Number(score.toFixed(1))));
    } else {
      // Higher is better: min = 1, max = 5
      const score = 1 + (4 * (value - min) / (max - min));
      return Math.min(5, Math.max(1, Number(score.toFixed(1))));
    }
  };

  const handleValueChange = (sectionId: string, paramId: string, newValue: number) => {
    setSections(prev => prev.map(section => {
      if (section.id === sectionId) {
        return {
          ...section,
          parameters: section.parameters.map(param => 
            param.id === paramId ? { 
              ...param, 
              value: newValue,
              isOverridden: true,
              origin: 'Manual'
            } : param
          )
        };
      }
      return section;
    }));
    setShowResults(false);
  };

  const handleGenerateSuggestedScores = () => {
    setIsCalculating(true);
    
    setTimeout(() => {
      const allEvidenceText = [
        evidence.manualNotes,
        ...evidence.discoveredSources.filter(s => s.selected).map(s => s.summary),
        setup.subject,
        setup.function
      ].join(' ').toLowerCase();

      const scoringRules: Record<string, { keywords: string[], score: number, reason: string }> = {
        'waste_intensity': { 
          keywords: ['high waste', 'pollution', 'landfill', 'trash', 'disposable'], 
          score: 1.5, 
          reason: "Evidence indicates high waste generation or pollution." 
        },
        'emission_intensity': { 
          keywords: ['high emissions', 'carbon', 'co2', 'greenhouse', 'pollution'], 
          score: 1.2, 
          reason: "Evidence points to significant carbon footprint or emissions." 
        },
        'longevity_adequacy': { 
          keywords: ['durable', 'long lifespan', 'repairable', 'lasting', 'sturdy'], 
          score: 4.5, 
          reason: "Evidence suggests high durability and long-term utility." 
        },
        'circular_recovery_rate': { 
          keywords: ['recyclable', 'circular', 'reused', 'repaired', 'recovered'], 
          score: 4.2, 
          reason: "Evidence highlights strong circularity and material recovery." 
        },
        'outcome_achievement': { 
          keywords: ['does not reach users', 'poor adoption', 'unreliable', 'failed', 'ineffective'], 
          score: 1.8, 
          reason: "Evidence suggests failure to deliver intended outcomes." 
        },
        'volume_appropriateness': { 
          keywords: ['overproduction', 'oversized', 'underutilized', 'excess', 'wasteful'], 
          score: 1.5, 
          reason: "Evidence indicates excessive production or sizing relative to need." 
        },
        'energy_intensity': {
          keywords: ['energy-intensive', 'high power', 'inefficient energy', 'heavy consumption'],
          score: 1.4,
          reason: "Evidence suggests high energy consumption per unit of outcome."
        },
        'user_usefulness': {
          keywords: ['valuable', 'essential', 'useful', 'high demand', 'problem-solving'],
          score: 4.8,
          reason: "Evidence indicates strong user value and utility."
        }
      };

      setSections(prev => prev.map(section => ({
        ...section,
        parameters: section.parameters.map(param => {
          const rule = scoringRules[param.id];
          if (rule && rule.keywords.some(k => allEvidenceText.includes(k))) {
            return {
              ...param,
              value: rule.score,
              isAiSuggested: true,
              isOverridden: false,
              origin: 'Evidence-based',
              suggestionReason: rule.reason,
              confidence: 0.85,
              evidenceSnippet: rule.keywords.find(k => allEvidenceText.includes(k))
            };
          }
          return param;
        })
      })));

      setIsCalculating(false);
      setShowResults(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 1500);
  };

  const toggleParamExpansion = (paramId: string) => {
    setExpandedParams(prev => ({
      ...prev,
      [paramId]: !prev[paramId]
    }));
  };

  const getOriginBadge = (origin?: string) => {
    switch (origin) {
      case 'Inferred':
        return <span className="bg-purple-500/10 text-purple-500 border border-purple-500/20 px-2 py-0.5 rounded text-[8px] font-black uppercase">Inferred</span>;
      case 'Evidence-based':
        return <span className="bg-blue-500/10 text-blue-500 border border-blue-500/20 px-2 py-0.5 rounded text-[8px] font-black uppercase">Evidence-based</span>;
      case 'Manual':
        return <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded text-[8px] font-black uppercase">Manual Override</span>;
      default:
        return <span className="bg-slate-100 text-slate-400 dark:bg-slate-800 px-2 py-0.5 rounded text-[8px] font-black uppercase">Initial</span>;
    }
  };

  const handleRawValueChange = (sectionId: string, paramId: string, newRawValue: number) => {
    setSections(prev => prev.map(section => {
      if (section.id === sectionId) {
        return {
          ...section,
          parameters: section.parameters.map(param => {
            if (param.id === paramId && param.thresholds) {
              const newScore = calculateScoreFromRaw(
                newRawValue, 
                param.thresholds.min, 
                param.thresholds.max, 
                param.thresholds.inverse
              );
              return { ...param, rawValue: newRawValue, value: newScore };
            }
            return param;
          })
        };
      }
      return section;
    }));
    setShowResults(false);
  };

  const getScoreColor = (score: number) => {
    if (score >= 4) return 'text-emerald-500';
    if (score >= 2.5) return 'text-amber-500';
    return 'text-rose-500';
  };

  const getScoreBg = (score: number) => {
    if (score >= 4) return 'bg-emerald-500/10 border-emerald-500/20';
    if (score >= 2.5) return 'bg-amber-500/10 border-amber-500/20';
    return 'bg-rose-500/10 border-rose-500/20';
  };

  const getInterpretation = (score: number) => {
    if (score >= 4.5) return { label: "Elite System", color: "text-emerald-500" };
    if (score >= 3.5) return { label: "Strong", color: "text-blue-500" };
    if (score >= 2.5) return { label: "Moderate", color: "text-amber-500" };
    return { label: "Weak", color: "text-rose-500" };
  };

  const scores = useMemo(() => {
    const sectionScores = sections.map(section => {
      const sum = section.parameters.reduce((acc, p) => acc + p.value, 0);
      return {
        id: section.id,
        title: section.title,
        score: Number((sum / section.parameters.length).toFixed(2))
      };
    });

    const finalScore = Number((sectionScores.reduce((acc, s) => acc + s.score, 0) / 3).toFixed(2));
    const minScore = Math.min(...sectionScores.map(s => s.score));
    const maxScore = Math.max(...sectionScores.map(s => s.score));
    
    const primaryLowest = sectionScores.find(s => s.score === minScore) || sectionScores[0];
    const primaryHighest = sectionScores.find(s => s.score === maxScore) || sectionScores[1];
    
    // Diagnosis Engine
    let diagnosis = "";
    if (primaryLowest.id === 'sufficiency') diagnosis = "Overdesign / overconsumption issue";
    else if (primaryLowest.id === 'effectiveness') diagnosis = "System not solving the real problem";
    else if (primaryLowest.id === 'efficiency') diagnosis = "Resource inefficiency issue";

    // Insight Engine
    const sufficiency = sectionScores.find(s => s.id === 'sufficiency')?.score || 0;
    const effectiveness = sectionScores.find(s => s.id === 'effectiveness')?.score || 0;
    const efficiency = sectionScores.find(s => s.id === 'efficiency')?.score || 0;

    let recommendedAction = "";
    if (sufficiency < 3) {
      recommendedAction = "Simplify system architecture and reduce overproduction immediately.";
    } else if (efficiency < 3) {
      recommendedAction = "Audit material and energy flows to minimize intensity and waste.";
    } else if (effectiveness > 4 && sufficiency < 3) {
      recommendedAction = "Downsize infrastructure; the system works well but is significantly oversized.";
    } else {
      recommendedAction = `Optimize ${primaryLowest.title.toLowerCase()} parameters to reach elite performance levels.`;
    }

    // Projection: 20% Efficiency Improvement
    const projectedEfficiency = Math.min(5, efficiency * 1.2);
    const projectedSEE = Number(((sufficiency + effectiveness + projectedEfficiency) / 3).toFixed(2));

    return {
      sections: sectionScores,
      final: finalScore,
      diagnosis,
      interpretation: getInterpretation(finalScore),
      insights: {
        weakness: primaryLowest.title,
        opportunity: primaryLowest.title, // Improving the weakest link is the biggest opportunity
        action: recommendedAction,
        projection: projectedSEE
      }
    };
  }, [sections]);

  const chartData: ChartData<'radar'> = useMemo(() => ({
    labels: scores.sections.map(s => s.title),
    datasets: [
      {
        label: 'System Score',
        data: scores.sections.map(s => s.score),
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        borderColor: '#3b82f6',
        borderWidth: 3,
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#3b82f6',
        pointRadius: 4,
        tension: 0.1
      },
    ],
  }), [scores]);

  const chartOptions: ChartOptions<'radar'> = {
    scales: {
      r: {
        min: 0,
        max: 5,
        beginAtZero: true,
        grid: {
          color: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        },
        angleLines: {
          color: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        },
        pointLabels: {
          color: isDarkMode ? '#94a3b8' : '#64748b',
          font: {
            size: 12,
            weight: 'bold'
          }
        },
        ticks: {
          display: false,
          stepSize: 1
        }
      }
    },
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: isDarkMode ? '#1e293b' : '#fff',
        titleColor: isDarkMode ? '#fff' : '#1e293b',
        bodyColor: isDarkMode ? '#cbd5e1' : '#475569',
        borderColor: isDarkMode ? '#334155' : '#e2e8f0',
        borderWidth: 1,
        padding: 12,
        displayColors: false
      }
    },
    animation: {
      duration: 1000,
      easing: 'easeOutQuart'
    }
  };

  const resetDashboard = () => {
    if (window.confirm("Are you sure you want to reset all parameters? This will clear your current session.")) {
      setSections(INITIAL_SECTIONS);
      setSetup(INITIAL_SETUP);
      setEvidence(INITIAL_EVIDENCE);
      setShowResults(false);
      localStorage.removeItem('see-dashboard-sections');
      localStorage.removeItem('see-dashboard-setup');
      localStorage.removeItem('see-dashboard-evidence');
    }
  };

  const handleAddLink = (url: string) => {
    if (!url.trim()) return;
    setEvidence(prev => ({
      ...prev,
      links: [...prev.links, url]
    }));
  };

  const handleRemoveLink = (index: number) => {
    setEvidence(prev => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== index)
    }));
  };

  const handleFindSources = () => {
    setEvidence(prev => ({ ...prev, isSearching: true }));
    
    // Mocked source discovery flow
    setTimeout(() => {
      const mockSources: EvidenceSource[] = [
        {
          id: '1',
          title: `Sustainability Report: ${setup.subject || 'System'} Analysis`,
          type: 'report',
          summary: "Comprehensive breakdown of resource intensity and lifecycle impacts within the specified context.",
          relevance: 'high',
          url: 'https://example.com/report',
          selected: true,
          isMocked: true
        },
        {
          id: '2',
          title: "Industry Benchmark Data 2026",
          type: 'dataset',
          summary: "Aggregated performance metrics for similar systems across the global manufacturing sector.",
          relevance: 'medium',
          url: 'https://example.com/data',
          selected: false,
          isMocked: true
        },
        {
          id: '3',
          title: "Academic Review: Efficiency Bottlenecks",
          type: 'academic',
          summary: "Peer-reviewed study on the fundamental limits of effectiveness in modern urban infrastructure.",
          relevance: 'high',
          url: 'https://example.com/academic',
          selected: false,
          isMocked: true
        }
      ];
      
      setEvidence(prev => ({
        ...prev,
        isSearching: false,
        discoveredSources: mockSources
      }));
    }, 1500);
  };

  const toggleSourceSelection = (id: string) => {
    setEvidence(prev => ({
      ...prev,
      discoveredSources: prev.discoveredSources.map(s => 
        s.id === id ? { ...s, selected: !s.selected } : s
      )
    }));
  };

  const evidenceSummary = useMemo(() => {
    const selectedSources = evidence.discoveredSources.filter(s => s.selected);
    const sourceCount = selectedSources.length + evidence.links.length;
    
    if (!evidence.manualNotes && sourceCount === 0) return null;
    
    return {
      notePreview: evidence.manualNotes.slice(0, 150) + (evidence.manualNotes.length > 150 ? '...' : ''),
      sourceCount,
      selectedTitles: selectedSources.map(s => s.title)
    };
  }, [evidence]);

  const handleSubjectChange = (val: string) => {
    const lower = val.toLowerCase();
    
    // Find matching category
    const matchedCategory = SYSTEM_CATEGORIES.find(cat => 
      cat.keywords.some(keyword => lower.includes(keyword))
    );

    if (matchedCategory && val.length > 3) {
      setSetup(prev => ({
        ...prev,
        subject: val,
        inferredCategory: matchedCategory.name,
        inferredEmphasis: matchedCategory.emphasis,
        // We don't overwrite user's manual edits if they've already started typing in those fields
        // but for a fresh subject, we show the inference
        showInference: true,
        // Store the inferred values temporarily to be "Accepted"
        tempFunction: matchedCategory.defaultFunction,
        tempUnit: matchedCategory.defaultUnit
      }));
    } else {
      setSetup(prev => ({
        ...prev,
        subject: val,
        showInference: false
      }));
    }
  };

  const acceptInference = () => {
    const matchedCategory = SYSTEM_CATEGORIES.find(cat => cat.name === setup.inferredCategory);
    if (matchedCategory) {
      setSetup(prev => ({
        ...prev,
        function: matchedCategory.defaultFunction,
        unit: matchedCategory.defaultUnit,
        showInference: false
      }));
      
      // Also tag parameters with inferred origin if they match emphasis
      setSections(prev => prev.map(section => ({
        ...section,
        parameters: section.parameters.map(param => {
          if (matchedCategory.emphasis.includes(param.name)) {
            return {
              ...param,
              origin: 'Inferred',
              suggestionReason: `System category '${matchedCategory.name}' typically prioritizes this parameter.`
            };
          }
          return param;
        })
      })));
    }
  };

  const handleGenerateStructure = () => {
    if (!setup.subject.trim()) {
      alert("Please enter a subject of analysis.");
      return;
    }
    setSetup(prev => ({ ...prev, isGenerated: true }));
    window.scrollTo({ top: 400, behavior: 'smooth' });
  };

  const handleCalculate = () => {
    setIsCalculating(true);
    // Simulate engine processing for high-end feel
    setTimeout(() => {
      setIsCalculating(false);
      setShowResults(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 1200);
  };

  const downloadChart = async () => {
    const chartElement = document.getElementById('radar-chart-container');
    if (!chartElement) return;
    
    const canvas = await html2canvas(chartElement, {
      backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
      scale: 2
    });
    
    const link = document.createElement('a');
    link.download = `see-radar-analysis-${new Date().toISOString().split('T')[0]}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const exportPDF = async () => {
    const resultsElement = document.getElementById('results-panel');
    if (!resultsElement) return;

    const canvas = await html2canvas(resultsElement, {
      backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
      scale: 2
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`see-evaluation-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-500 font-sans selection:bg-blue-100 dark:selection:bg-blue-900">
      {/* High-end Header */}
      <header className="sticky top-0 z-50 w-full bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4 group cursor-default">
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center text-white shadow-xl shadow-blue-500/20 group-hover:scale-110 transition-transform duration-300">
                <Activity className="w-6 h-6" />
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-slate-950 rounded-full" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-400">
                SEE DASHBOARD
              </h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] -mt-1">Analytics Engine v2.0</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center bg-slate-100 dark:bg-slate-900 rounded-xl p-1 border border-slate-200 dark:border-slate-800 mr-4">
              <button
                onClick={() => setEvaluationMode('manual')}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                  evaluationMode === 'manual' 
                    ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
              >
                MANUAL MODE
              </button>
              <button
                onClick={() => setEvaluationMode('data')}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                  evaluationMode === 'data' 
                    ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
              >
                DATA MODE
              </button>
            </div>

            <div className="hidden md:flex items-center gap-6 mr-6 text-sm font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Strong</span>
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-amber-500" /> Moderate</span>
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-rose-500" /> Weak</span>
            </div>
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition-all duration-300 shadow-sm"
              aria-label="Toggle theme"
            >
              {isDarkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-blue-600" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Input Sections */}
          <div className="lg:col-span-7 space-y-10">
            
            {/* Analysis Setup Section */}
            <motion.section 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm overflow-hidden"
            >
              <div className="px-8 py-8 border-b border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-800/20">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 rounded-2xl shadow-sm text-blue-600 bg-white dark:bg-blue-900/20 dark:text-blue-400">
                    <Settings2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black tracking-tight">Analysis Setup</h2>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Define System Boundaries</p>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Subject of Analysis</label>
                    <input 
                      type="text" 
                      placeholder="e.g., Electric vehicle, Urban transport system"
                      value={setup.subject}
                      onChange={(e) => handleSubjectChange(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Analysis Mode</label>
                    <div className="flex gap-4">
                      <label className="flex-1 flex items-center gap-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 cursor-pointer hover:border-blue-500 transition-all">
                        <input 
                          type="radio" 
                          name="mode" 
                          checked={setup.mode === 'single'}
                          onChange={() => setSetup(prev => ({ ...prev, mode: 'single' }))}
                          className="w-4 h-4 accent-blue-600"
                        />
                        <span className="text-xs font-bold">Single System</span>
                      </label>
                      <label className="flex-1 flex items-center gap-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 cursor-pointer hover:border-blue-500 transition-all">
                        <input 
                          type="radio" 
                          name="mode" 
                          checked={setup.mode === 'compare'}
                          onChange={() => setSetup(prev => ({ ...prev, mode: 'compare' }))}
                          className="w-4 h-4 accent-blue-600"
                        />
                        <span className="text-xs font-bold">Compare Two</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Subject Intelligence Engine: Inferred Analysis Model */}
                <AnimatePresence>
                  {setup.showInference && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/50 rounded-2xl p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                            <h3 className="text-xs font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">Inferred Analysis Model</h3>
                          </div>
                          <button 
                            onClick={acceptInference}
                            className="text-[10px] font-black bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            ACCEPT SUGGESTIONS
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">System Category</p>
                            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{setup.inferredCategory}</p>
                          </div>
                          <div className="space-y-1 md:col-span-2">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Parameter Emphasis</p>
                            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{setup.inferredEmphasis}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Suggested Function</p>
                            <p className="text-xs font-medium text-slate-500 italic">"{SYSTEM_CATEGORIES.find(c => c.name === setup.inferredCategory)?.defaultFunction}"</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Suggested Unit</p>
                            <p className="text-xs font-medium text-slate-500 italic">"{SYSTEM_CATEGORIES.find(c => c.name === setup.inferredCategory)?.defaultUnit}"</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Function / Intended Purpose</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder="What is the system's core job?"
                        value={setup.function}
                        onChange={(e) => setSetup(prev => ({ ...prev, function: e.target.value }))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      />
                      <Box className="absolute right-4 top-3.5 w-4 h-4 text-slate-300" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Unit of Analysis</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder="e.g., per km, per ton, per kWh"
                        value={setup.unit}
                        onChange={(e) => setSetup(prev => ({ ...prev, unit: e.target.value }))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      />
                      <Layers className="absolute right-4 top-3.5 w-4 h-4 text-slate-300" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Context / Location</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder="e.g., Lagos, Global, Manufacturing"
                        value={setup.context}
                        onChange={(e) => setSetup(prev => ({ ...prev, context: e.target.value }))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      />
                      <Globe className="absolute right-4 top-3.5 w-4 h-4 text-slate-300" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Time Horizon</label>
                    <div className="relative">
                      <select 
                        value={setup.horizon}
                        onChange={(e) => setSetup(prev => ({ ...prev, horizon: e.target.value as any }))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none"
                      >
                        <option value="short">Short-term (1-2 years)</option>
                        <option value="medium">Medium-term (5-10 years)</option>
                        <option value="long">Long-term (25+ years)</option>
                      </select>
                      <Clock className="absolute right-4 top-3.5 w-4 h-4 text-slate-300 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {!setup.isGenerated && (
                  <button
                    onClick={handleGenerateStructure}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-500/20 transition-all flex items-center justify-center gap-2 group"
                  >
                    GENERATE ANALYSIS STRUCTURE
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
              </div>
            </motion.section>

            {/* Evidence Inputs Section */}
            <motion.section 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm overflow-hidden"
            >
              <div className="px-8 py-8 border-b border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-800/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-2xl shadow-sm text-indigo-600 bg-white dark:bg-indigo-900/20 dark:text-indigo-400">
                      <Database className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black tracking-tight">Evidence Inputs</h2>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Support Analysis with Data</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Web Research</span>
                    <button 
                      onClick={() => setEvidence(prev => ({ ...prev, isWebResearchEnabled: !prev.isWebResearchEnabled }))}
                      className={cn(
                        "w-10 h-5 rounded-full transition-colors relative",
                        evidence.isWebResearchEnabled ? "bg-blue-500" : "bg-slate-300 dark:bg-slate-700"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-3 h-3 bg-white rounded-full transition-all",
                        evidence.isWebResearchEnabled ? "left-6" : "left-1"
                      )} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-8">
                <div className="space-y-4">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">User-Provided Evidence</label>
                  <textarea 
                    placeholder="Paste facts, notes, stats, or report excerpts here..."
                    value={evidence.manualNotes}
                    onChange={(e) => setEvidence(prev => ({ ...prev, manualNotes: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-6 py-4 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[120px] resize-none"
                  />
                </div>

                <div className="space-y-4">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Source Links</label>
                  <div className="flex gap-3">
                    <div className="relative flex-1">
                      <input 
                        type="url" 
                        placeholder="Add a source URL (e.g., https://...)"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleAddLink((e.target as HTMLInputElement).value);
                            (e.target as HTMLInputElement).value = '';
                          }
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      />
                      <Link className="absolute right-4 top-3.5 w-4 h-4 text-slate-300" />
                    </div>
                    <button 
                      onClick={() => {
                        const input = document.querySelector('input[type="url"]') as HTMLInputElement;
                        handleAddLink(input.value);
                        input.value = '';
                      }}
                      className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 rounded-xl font-black text-xs hover:opacity-90 transition-opacity"
                    >
                      ADD
                    </button>
                  </div>
                  
                  {evidence.links.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {evidence.links.map((link, i) => (
                        <div key={i} className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 group">
                          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 max-w-[150px] truncate">{link}</span>
                          <button onClick={() => handleRemoveLink(i)} className="text-slate-400 hover:text-rose-500 transition-colors">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {evidence.isWebResearchEnabled && (
                  <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-6">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest block">Online-Discovered Evidence</label>
                      <button 
                        onClick={handleFindSources}
                        disabled={evidence.isSearching}
                        className="flex items-center gap-2 text-[10px] font-black bg-indigo-600 text-white px-4 py-2 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
                      >
                        {evidence.isSearching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
                        FIND SUPPORTING SOURCES
                      </button>
                    </div>

                    {evidence.discoveredSources.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {evidence.discoveredSources.map(source => (
                          <div 
                            key={source.id} 
                            onClick={() => toggleSourceSelection(source.id)}
                            className={cn(
                              "p-4 rounded-2xl border transition-all cursor-pointer group relative",
                              source.selected 
                                ? "bg-blue-50/50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800" 
                                : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700"
                            )}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className={cn(
                                "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest",
                                source.type === 'report' && "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
                                source.type === 'dataset' && "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
                                source.type === 'academic' && "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                              )}>
                                {source.type}
                              </div>
                              <div className={cn(
                                "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest",
                                source.relevance === 'high' ? "text-blue-500" : "text-slate-400"
                              )}>
                                {source.relevance} relevance
                              </div>
                            </div>
                            <h4 className="text-xs font-black mb-1 group-hover:text-blue-600 transition-colors">{source.title}</h4>
                            <p className="text-[10px] text-slate-500 leading-relaxed line-clamp-2 mb-3">{source.summary}</p>
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1">
                                <ExternalLink className="w-2.5 h-2.5" />
                                {new URL(source.url).hostname}
                              </span>
                              {source.selected && <CheckCircle2 className="w-4 h-4 text-blue-500" />}
                            </div>
                            {source.isMocked && (
                              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-[7px] font-black text-slate-300 uppercase">Mocked Result</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {evidenceSummary && (
                  <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
                    <div className="bg-slate-900 dark:bg-blue-950/30 rounded-2xl p-6 border border-white/5 shadow-inner">
                      <div className="flex items-center gap-3 mb-4">
                        <FileSearch className="w-4 h-4 text-blue-400" />
                        <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Final Evidence Summary</h3>
                      </div>
                      <div className="space-y-4">
                        {evidence.manualNotes && (
                          <div>
                            <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Extracted from Notes</p>
                            <p className="text-xs text-slate-300 italic leading-relaxed">"{evidenceSummary.notePreview}"</p>
                          </div>
                        )}
                        {evidenceSummary.sourceCount > 0 && (
                          <div>
                            <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Validated Sources ({evidenceSummary.sourceCount})</p>
                            <div className="flex flex-wrap gap-2">
                              {evidenceSummary.selectedTitles.map((t, i) => (
                                <span key={i} className="text-[9px] font-bold text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{t}</span>
                              ))}
                              {evidence.links.map((_, i) => (
                                <span key={i} className="text-[9px] font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">External Link #{i+1}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-6 flex gap-4">
                  <button
                    onClick={handleGenerateSuggestedScores}
                    disabled={isCalculating || (!evidence.manualNotes && evidence.links.length === 0)}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                  >
                    {isCalculating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Calculator className="w-5 h-5" />}
                    GENERATE SUGGESTED SCORES
                  </button>
                </div>
              </div>
            </motion.section>

            <AnimatePresence>
              {setup.isGenerated && sections.map((section, idx) => (
              <motion.section 
                key={section.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm overflow-hidden"
              >
                <div className={cn(
                  "px-8 py-8 border-b border-slate-100 dark:border-slate-800/50",
                  section.color === 'blue' && "bg-blue-50/30 dark:bg-blue-900/5",
                  section.color === 'emerald' && "bg-emerald-50/30 dark:bg-emerald-900/5",
                  section.color === 'amber' && "bg-amber-50/30 dark:bg-amber-900/5"
                )}>
                  <div className="flex items-center gap-4 mb-4">
                    <div className={cn(
                      "p-3 rounded-2xl shadow-sm",
                      section.color === 'blue' && "text-blue-600 bg-white dark:bg-blue-900/20 dark:text-blue-400",
                      section.color === 'emerald' && "text-emerald-600 bg-white dark:bg-emerald-900/20 dark:text-emerald-400",
                      section.color === 'amber' && "text-amber-600 bg-white dark:bg-amber-900/20 dark:text-amber-400"
                    )}>
                      {section.icon}
                    </div>
                    <div>
                      <h2 className="text-2xl font-black tracking-tight">{section.title}</h2>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Category Evaluation</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6 max-w-2xl">
                    {section.description}
                  </p>
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <Info className="w-3.5 h-3.5 text-blue-500" />
                    {section.testQuestion}
                  </div>
                </div>

                <div className="p-8 space-y-10">
                  {section.parameters.map((param) => (
                    <div key={param.id} className="group border-b border-slate-100 dark:border-slate-800/50 pb-8 last:border-0 last:pb-0">
                      <div className="flex justify-between items-start mb-4">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-3">
                            <label htmlFor={`${section.id}-${param.id}`} className="font-bold text-sm tracking-tight group-hover:text-blue-600 transition-colors">
                              {param.name}
                            </label>
                            {getOriginBadge(param.origin)}
                            <button 
                              onClick={() => toggleParamExpansion(param.id)}
                              className="text-slate-400 hover:text-blue-500 transition-colors"
                              title="View Traceability Details"
                            >
                              {expandedParams[param.id] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                          </div>
                          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-md">
                            {param.description}
                            {evaluationMode === 'data' && param.isDataDriven && param.thresholds && (
                              <span className="block mt-1 text-[10px] font-medium text-slate-500">
                                Range: {param.thresholds.min} - {param.thresholds.max} {param.unit} 
                                ({param.thresholds.inverse ? 'Lower is better' : 'Higher is better'})
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          {evaluationMode === 'data' && param.isDataDriven && (
                            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1">
                              <input
                                type="number"
                                value={param.rawValue}
                                onChange={(e) => handleRawValueChange(section.id, param.id, parseFloat(e.target.value) || 0)}
                                className="w-16 bg-transparent text-right font-bold text-sm outline-none"
                              />
                              <span className="text-[10px] font-bold text-slate-400 uppercase">{param.unit}</span>
                            </div>
                          )}
                          <div className={cn(
                            "text-xl font-black tabular-nums px-3 py-1 rounded-lg border transition-colors duration-300",
                            getScoreColor(param.value),
                            getScoreBg(param.value)
                          )}>
                            {param.value}
                          </div>
                        </div>
                      </div>
                      
                      <AnimatePresence>
                        {expandedParams[param.id] && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mb-6 overflow-hidden"
                          >
                            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 space-y-4">
                              <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                <History className="w-3 h-3" />
                                Score Traceability
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Reasoning Summary</p>
                                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-relaxed">
                                    {param.suggestionReason || "No specific reasoning recorded for this score."}
                                  </p>
                                </div>
                                <div className="space-y-2">
                                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Confidence Level</p>
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-blue-500" 
                                        style={{ width: `${(param.confidence || 0.5) * 100}%` }} 
                                      />
                                    </div>
                                    <span className="text-[10px] font-bold text-blue-500">{Math.round((param.confidence || 0.5) * 100)}%</span>
                                  </div>
                                </div>
                              </div>

                              {param.evidenceSnippet && (
                                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                    <Quote className="w-3 h-3" />
                                    Evidence Excerpt
                                  </p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 italic bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                                    "...{param.evidenceSnippet}..."
                                  </p>
                                </div>
                              )}
                              
                              <div className="flex items-center justify-between pt-2">
                                <div className="flex items-center gap-2">
                                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Source Label:</p>
                                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                    {param.origin === 'Evidence-based' ? 'Web Research Engine' : param.origin === 'Inferred' ? 'Subject Intelligence Engine' : 'User Manual Input'}
                                  </span>
                                </div>
                                <div className="text-[9px] font-bold text-slate-400">
                                  Last updated: {new Date().toLocaleTimeString()}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="relative h-6 flex items-center">
                        {evaluationMode === 'data' && param.isDataDriven ? (
                          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${(param.value / 5) * 100}%` }}
                              className={cn(
                                "h-full transition-colors duration-500",
                                param.value >= 4 ? "bg-emerald-500" : param.value >= 2.5 ? "bg-amber-500" : "bg-rose-500"
                              )}
                            />
                          </div>
                        ) : (
                          <input
                            id={`${section.id}-${param.id}`}
                            type="range"
                            min="1"
                            max="5"
                            step="0.1"
                            value={param.value}
                            onChange={(e) => handleValueChange(section.id, param.id, parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.section>
              ))}
            </AnimatePresence>

            {setup.isGenerated && (
              <div className="flex gap-6 pt-6 pb-20">
                <button
                  onClick={handleCalculate}
                  disabled={isCalculating}
                  className={cn(
                    "flex-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-lg py-6 px-8 rounded-3xl shadow-2xl shadow-slate-900/20 dark:shadow-white/10 transition-all flex items-center justify-center gap-3",
                    isCalculating ? "opacity-80 cursor-not-allowed" : "hover:-translate-y-1 active:scale-[0.98]"
                  )}
                >
                  {isCalculating ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      PROCESSING...
                    </>
                  ) : (
                    <>
                      <TrendingUp className="w-6 h-6" />
                      GENERATE ANALYTICS
                    </>
                  )}
                </button>
                <button
                  onClick={resetDashboard}
                  className="w-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl hover:border-rose-500 transition-all flex items-center justify-center text-slate-400 hover:text-rose-500"
                  title="Reset Dashboard"
                >
                  <RefreshCw className={cn("w-6 h-6", isCalculating && "animate-spin")} />
                </button>
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="lg:col-span-5">
            <div className="sticky top-28">
              <AnimatePresence mode="wait">
                {!showResults ? (
                  <motion.div 
                    key="empty"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 border-dashed border-slate-200 dark:border-slate-800 p-16 text-center flex flex-col items-center justify-center gap-6 min-h-[600px]"
                  >
                    <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800/50 rounded-full flex items-center justify-center text-slate-300 dark:text-slate-700 animate-pulse">
                      <Layers className="w-12 h-12" />
                    </div>
                    <div>
                      <h3 className="font-black text-2xl tracking-tight mb-2">Engine Idle</h3>
                      <p className="text-sm text-slate-400 dark:text-slate-500 max-w-[280px] mx-auto leading-relaxed">
                        Configure the system parameters to initialize the SEE evaluation engine.
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="results"
                    id="results-panel"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    {/* Main Analytics Card */}
                    <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200/50 dark:border-slate-800/50 shadow-2xl shadow-slate-200/50 dark:shadow-black/50 overflow-hidden">
                      <div className="p-10 text-center bg-slate-900 dark:bg-slate-800 text-white relative overflow-hidden">
                        {/* Background Decoration */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 blur-[100px] -mr-32 -mt-32" />
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-600/20 blur-[100px] -ml-32 -mb-32" />
                        
                        <div className="relative z-10">
                          <div className="flex justify-center gap-2 mb-6">
                            <button 
                              onClick={exportPDF}
                              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-white/60 hover:text-white"
                              title="Export PDF Report"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={downloadChart}
                              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-white/60 hover:text-white"
                              title="Download Chart Image"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => alert("Session saved to local storage.")}
                              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-white/60 hover:text-white"
                              title="Session Auto-saved"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                          </div>

                          <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] mb-4">Composite Score</p>
                          <motion.div 
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', damping: 12 }}
                            className="text-8xl font-black tracking-tighter mb-4"
                          >
                            {scores.final.toFixed(2)}
                          </motion.div>
                          
                          <div className="flex flex-col items-center gap-4">
                            <div className={cn(
                              "px-6 py-2 rounded-2xl font-black text-sm tracking-widest uppercase border-2",
                              scores.interpretation.color === 'text-emerald-500' && "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
                              scores.interpretation.color === 'text-blue-500' && "bg-blue-500/10 border-blue-500/20 text-blue-400",
                              scores.interpretation.color === 'text-amber-500' && "bg-amber-500/10 border-amber-500/20 text-amber-400",
                              scores.interpretation.color === 'text-rose-500' && "bg-rose-500/10 border-rose-500/20 text-rose-400",
                            )}>
                              {scores.interpretation.label}
                            </div>
                            
                            <div className="w-full h-px bg-white/10 my-2" />
                            
                            <div className="space-y-4">
                              <div>
                                <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest mb-1">Subject of Analysis</p>
                                <p className="text-lg font-black text-white leading-tight">{setup.subject}</p>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest mb-1">Function</p>
                                  <p className="text-[11px] font-bold text-slate-300 leading-tight">{setup.function}</p>
                                </div>
                                <div>
                                  <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest mb-1">Unit</p>
                                  <p className="text-[11px] font-bold text-slate-300 leading-tight">{setup.unit}</p>
                                </div>
                              </div>
                              <div className="pt-2">
                                <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest mb-1">Primary Diagnosis</p>
                                <p className="text-sm font-bold text-blue-400">
                                  {scores.diagnosis}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-8 grid grid-cols-3 gap-6 border-b border-slate-100 dark:border-slate-800">
                        {scores.sections.map((s) => (
                          <div key={s.id} className="text-center group">
                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-2 group-hover:text-blue-500 transition-colors">{s.title}</p>
                            <p className={cn("text-2xl font-black tabular-nums", getScoreColor(s.score))}>
                              {s.score.toFixed(2)}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="p-10" id="radar-chart-container">
                        <div className="flex items-center justify-between mb-8">
                          <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Radar Analysis</h3>
                          <div className="flex gap-2">
                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                            <div className="w-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700" />
                          </div>
                        </div>
                        <div className="h-[320px] w-full flex items-center justify-center">
                          <RadarChart data={chartData} options={chartOptions} />
                        </div>
                      </div>
                    </div>

                    {/* Insight Engine Card */}
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200/50 dark:border-slate-800/50 shadow-xl overflow-hidden"
                    >
                      <div className="p-8 space-y-6">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Insight Engine</h3>
                          <div className="px-2 py-1 rounded bg-blue-500/10 text-blue-500 text-[9px] font-black uppercase">AI Analysis</div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Biggest Weakness</p>
                            <p className="text-sm font-bold text-rose-500">{scores.insights.weakness}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Biggest Opportunity</p>
                            <p className="text-sm font-bold text-emerald-500">{scores.insights.opportunity}</p>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Recommended Action</p>
                          <p className="text-sm font-bold leading-relaxed text-slate-700 dark:text-slate-300">
                            {scores.insights.action}
                          </p>
                        </div>

                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-900/30">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-[9px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">Efficiency Projection</p>
                            <span className="text-[10px] font-bold text-blue-500">+20% Improvement</span>
                          </div>
                          <div className="flex items-end gap-2">
                            <span className="text-2xl font-black text-blue-700 dark:text-blue-300">{scores.insights.projection.toFixed(2)}</span>
                            <span className="text-[10px] font-bold text-blue-500/60 mb-1.5 uppercase tracking-tighter">Estimated SEE Score</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/50 dark:border-slate-800/50 mt-20">
        <div className="flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3 opacity-50 grayscale hover:grayscale-0 transition-all">
            <Activity className="w-5 h-5" />
            <span className="text-sm font-black tracking-tighter">SEE ENGINE</span>
          </div>
          <div className="flex gap-10 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            <a href="#" className="hover:text-blue-500 transition-colors">Methodology</a>
            <a href="#" className="hover:text-blue-500 transition-colors">API Access</a>
            <a href="#" className="hover:text-blue-500 transition-colors">Enterprise</a>
          </div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">© 2026 AIS BUILD SYSTEMS</p>
        </div>
      </footer>
    </div>
  );
}
