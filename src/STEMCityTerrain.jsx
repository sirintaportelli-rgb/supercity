import { useState, useRef, useCallback, useEffect, useMemo } from "react";

// ═══ TERRAIN THEMES BY CLIMATE ═══
const CLIMATE_THEMES = {
  tropical: { ground: "#2d5a27", groundAlt: "#3a6b33", water: "#1a8a7a", waterDeep: "#0d6b5e", tree: "#1e7a22", treeAlt: "#4a9a30", sand: "#c4a44a", sky: "linear-gradient(180deg, #1a6090 0%, #5ab0d0 40%, #2d5a27 100%)", ambient: "#e8f5e0", name: "Tropical" },
  dry: { ground: "#b8956a", groundAlt: "#a88555", water: "#5a9ab5", waterDeep: "#3a7a9a", tree: "#7a8a3a", treeAlt: "#9a9a4a", sand: "#d4b87a", sky: "linear-gradient(180deg, #c4880a 0%, #e8c060 40%, #b8956a 100%)", ambient: "#f8f0e0", name: "Arid" },
  temperate: { ground: "#4a7a3a", groundAlt: "#5a8a4a", water: "#3a7ab0", waterDeep: "#2a5a8a", tree: "#2a6a25", treeAlt: "#5a9a40", sand: "#c4b07a", sky: "linear-gradient(180deg, #4a80b0 0%, #8ac0e0 40%, #4a7a3a 100%)", ambient: "#f0f5f0", name: "Temperate" },
  continental: { ground: "#5a6a4a", groundAlt: "#6a7a5a", water: "#4a6a8a", waterDeep: "#3a5a7a", tree: "#3a5a30", treeAlt: "#5a7a45", sand: "#9a8a6a", sky: "linear-gradient(180deg, #4a5a7a 0%, #8a9ab0 40%, #5a6a4a 100%)", ambient: "#e8eae0", name: "Continental" },
  polar: { ground: "#c8d8e8", groundAlt: "#b0c4d8", water: "#4a7090", waterDeep: "#3a5a7a", tree: "#4a6a5a", treeAlt: "#6a8a7a", sand: "#a0b0c0", sky: "linear-gradient(180deg, #2a3a5a 0%, #6a8aaa 40%, #c8d8e8 100%)", ambient: "#f0f4f8", name: "Polar" },
};

const TERRAIN_FEATURES = {
  island: { waterPct: 0.4, label: "Island" },
  rural: { waterPct: 0.08, label: "Rural" },
  coastal: { waterPct: 0.25, label: "Coastal" },
  town: { waterPct: 0.05, label: "Town" },
  busy: { waterPct: 0.03, label: "Metropolis" },
};

// ═══ BUILDING CATALOG ═══
const BUILDINGS = {
  road: { icon: "🛤️", name: "Road", cat: "infra", cost: 10, size: 1, color: "#555" },
  house: { icon: "🏠", name: "House", cat: "residential", cost: 50, size: 1, color: "#4ade80" },
  apartment: { icon: "🏢", name: "Apartment", cat: "residential", cost: 120, size: 1, color: "#22c55e" },
  shop: { icon: "🏪", name: "Shop", cat: "commercial", cost: 80, size: 1, color: "#3b82f6" },
  office: { icon: "🏬", name: "Office", cat: "commercial", cost: 150, size: 1, color: "#2563eb" },
  factory: { icon: "🏭", name: "Factory", cat: "industrial", cost: 200, size: 1, color: "#f59e0b" },
  school: { icon: "🏫", name: "School", cat: "civic", cost: 300, size: 1, color: "#8b5cf6" },
  hospital: { icon: "🏥", name: "Hospital", cat: "civic", cost: 500, size: 1, color: "#ec4899" },
  park: { icon: "🌳", name: "Park", cat: "civic", cost: 100, size: 1, color: "#10b981" },
  power: { icon: "⚡", name: "Power Plant", cat: "utility", cost: 400, size: 1, color: "#ef4444" },
  water: { icon: "💧", name: "Water Tower", cat: "utility", cost: 250, size: 1, color: "#06b6d4" },
  fire: { icon: "🚒", name: "Fire Station", cat: "civic", cost: 350, size: 1, color: "#f97316" },
  police: { icon: "🚔", name: "Police", cat: "civic", cost: 300, size: 1, color: "#6366f1" },
  temple: { icon: "🕌", name: "Temple", cat: "culture", cost: 200, size: 1, color: "#a855f7" },
  market: { icon: "🏪", name: "Market", cat: "commercial", cost: 60, size: 1, color: "#14b8a6" },
  port: { icon: "⚓", name: "Port", cat: "infra", cost: 400, size: 1, color: "#0ea5e9" },
  fort: { icon: "🏰", name: "Fort", cat: "military", cost: 500, size: 1, color: "#78716c" },
};

const TOOL_CATEGORIES = [
  { id: "select", icon: "🖱️", name: "Select" },
  { id: "road", icon: "🛤️", name: "Roads" },
  { id: "zone", icon: "🗺️", name: "Zones" },
  { id: "build", icon: "🏗️", name: "Build" },
  { id: "demolish", icon: "🗑️", name: "Demolish" },
  { id: "info", icon: "ℹ️", name: "Info" },
];

const ZONE_TYPES = [
  { id: "residential", color: "#4ade8060", border: "#4ade80", icon: "🏠", name: "Residential" },
  { id: "commercial", color: "#3b82f660", border: "#3b82f6", icon: "🏪", name: "Commercial" },
  { id: "industrial", color: "#f59e0b60", border: "#f59e0b", icon: "🏭", name: "Industrial" },
];

const BUILD_ITEMS = [
  { section: "Civic", items: ["school", "hospital", "park", "fire", "police"] },
  { section: "Utility", items: ["power", "water"] },
  { section: "Commercial", items: ["shop", "office", "market"] },
  { section: "Residential", items: ["house", "apartment"] },
  { section: "Industrial", items: ["factory"] },
  { section: "Culture", items: ["temple"] },
  { section: "Special", items: ["port", "fort"] },
];

const GRID_W = 40;
const GRID_H = 30;
const METERS_PER_CELL = 100; // Each grid cell = 100m × 100m

export default function STEMCityTerrain({ config }) {
  const climate = config?.climate || "temperate";
  const terrain = config?.terrain || "rural";
  const government = config?.government || "education";
  const civics = config?.civics || "technologist";
  const cityName = config?.cityName || "New City";
  const calcMode = config?.calcMode !== false;
  const startingMoney = config?.startMoney || 5000000;

  const theme = CLIMATE_THEMES[climate];
  const terrainCfg = TERRAIN_FEATURES[terrain];

  // ═══ STATE ═══
  const [cells, setCells] = useState(() => generateTerrain(climate, terrain));
  const [placed, setPlaced] = useState({}); // "x,y" → { type, rotation }
  const [zones, setZones] = useState({}); // "x,y" → zoneType
  const [tool, setTool] = useState("select");
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [coins, setCoins] = useState(config?.startMoney || 5000000);
  const [population, setPopulation] = useState(0);
  const [happiness, setHappiness] = useState(70);
  const [power, setPower] = useState(0);
  const [waterSupply, setWaterSupply] = useState(0);
  const [research, setResearch] = useState(0);
  const [materials, setMaterials] = useState(500);
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [hoverCell, setHoverCell] = useState(null);
  const [selectedCell, setSelectedCell] = useState(null);
  const [showMinimap, setShowMinimap] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [notifications, setNotifications] = useState([]);
  const [dragStart, setDragStart] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [bottomCategory, setBottomCategory] = useState(null);
  const [showTaskPopup, setShowTaskPopup] = useState(true);
  const [currentTask, setCurrentTask] = useState({ id: 1, title: "Power Up!", desc: "Your city needs energy to grow. Build 5 energy generators to power the grid.", target: 5, type: "energy" });
  const [taskComplete, setTaskComplete] = useState(false);
  const [selectedGenerator, setSelectedGenerator] = useState(null);
  const [showCalcChallenge, setShowCalcChallenge] = useState(false);
  const [calcAnswerEnergy, setCalcAnswerEnergy] = useState("");
  const [calcAnswerCost, setCalcAnswerCost] = useState("");
  const [calcAttempts, setCalcAttempts] = useState(0);
  const [calcFeedback, setCalcFeedback] = useState(null);
  const [calcPassed, setCalcPassed] = useState(false);

  // ═══ PIPE STATE ═══
  const [pipeMode, setPipeMode] = useState(null); // "water" | "sewage" | null
  const [pipeDragStart, setPipeDragStart] = useState(null); // {x, y} grid coords
  const [pipeDragEnd, setPipeDragEnd] = useState(null); // {x, y} grid coords while dragging
  const [placedPipes, setPlacedPipes] = useState([]); // [{type, x1, y1, x2, y2, lengthM, radiusCm, volumeM3, flowRate}]
  const [showPipeCalc, setShowPipeCalc] = useState(false);
  const [pendingPipe, setPendingPipe] = useState(null); // pipe awaiting calculation
  const [pipeCalcAnswer, setPipeCalcAnswer] = useState({ h: "", v: "", q: "" });
  const [pipeCalcStep, setPipeCalcStep] = useState(1); // 1=distance, 2=volume, 3=flow rate
  const [pipeCalcFeedback, setPipeCalcFeedback] = useState(null);
  const [pipeAttempts, setPipeAttempts] = useState(0);
  const [pipeCalcDone, setPipeCalcDone] = useState(new Set()); // pipe types already calculated

  // ═══ HOUSING STATE ═══
  const [selectedHousing, setSelectedHousing] = useState(null); // "house" | "condo" | null

  const HOUSING_TYPES = {
    house: { id: "house", name: "Houses", icon: "🏠", cost: 0, energyCost: 20, population: 10, desc: "5 family homes. Free to build, 20 kW/turn.", size: "1×1",
      ratio: { adults: 5, children: 4, elderly: 1 }, // 5:4:1 out of 10
      svg: <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><path d="M4 16L16 6l12 10" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M7 14v13h18V14" fill="#1e3a5f" stroke="#60a5fa" strokeWidth="2"/><rect x="13" y="20" width="6" height="7" rx="1" fill="#3b82f6"/><rect x="10" y="16" width="4" height="4" rx="0.5" fill="#93c5fd" opacity="0.6"/><rect x="18" y="16" width="4" height="4" rx="0.5" fill="#93c5fd" opacity="0.6"/></svg> },
    condo: { id: "condo", name: "Condo Block", icon: "🏢", cost: 0, energyCost: 40, population: 50, desc: "Apartment complex. Free to build, 40 kW/turn.", size: "1×1",
      ratio: { adults: 8, children: 1, elderly: 1 }, // 8:1:1 out of 10
      svg: <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><rect x="6" y="4" width="20" height="24" rx="2" fill="#1e293b" stroke="#6366f1" strokeWidth="1.5"/><rect x="9" y="7" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.5"/><rect x="15" y="7" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.5"/><rect x="21" y="7" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.3"/><rect x="9" y="12" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.5"/><rect x="15" y="12" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.5"/><rect x="21" y="12" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.3"/><rect x="9" y="17" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.5"/><rect x="15" y="17" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.5"/><rect x="21" y="17" width="4" height="3" rx="0.5" fill="#818cf8" opacity="0.3"/><rect x="13" y="22" width="6" height="6" rx="1" fill="#4f46e5"/></svg> },
  };

  // ═══ DEMOGRAPHICS ═══
  const INITIAL_POP = { adults: 70, children: 20, elderly: 10 }; // 100 starting citizens
  const demographics = useMemo(() => {
    const d = { adults: INITIAL_POP.adults, children: INITIAL_POP.children, elderly: INITIAL_POP.elderly };
    Object.values(placed).forEach(b => {
      const h = HOUSING_TYPES[b.type];
      if (!h) return;
      const totalParts = h.ratio.adults + h.ratio.children + h.ratio.elderly;
      const perPart = h.population / totalParts;
      d.adults += Math.round(h.ratio.adults * perPart);
      d.children += Math.round(h.ratio.children * perPart);
      d.elderly += Math.round(h.ratio.elderly * perPart);
    });
    return d;
  }, [placed]);
  const totalPop = demographics.adults + demographics.children + demographics.elderly;

  // ═══ DEMOGRAPHICS CHALLENGE ═══
  const [showDemoCalc, setShowDemoCalc] = useState(false);
  const [demoCalcAnswers, setDemoCalcAnswers] = useState({ adults: "", children: "", elderly: "" });
  const [demoCalcFeedback, setDemoCalcFeedback] = useState(null);
  const [demoCalcPassed, setDemoCalcPassed] = useState(false);
  const [demoCalcAttempts, setDemoCalcAttempts] = useState(0);

  // ═══ JOB SECTOR RANDOMIZER ═══
  const [showJobRandom, setShowJobRandom] = useState(false);
  const [jobBallPos, setJobBallPos] = useState(0.5); // 0-1 position on bar
  const [jobTimerRunning, setJobTimerRunning] = useState(false);
  const [jobTimeLeft, setJobTimeLeft] = useState(5);
  const [jobResult, setJobResult] = useState(null); // { dominant: "primary"|"secondary"|"tertiary", split: {primary, secondary, tertiary} }
  const [jobResultLocked, setJobResultLocked] = useState(false);

  // Bar distribution based on civics
  const jobBarSections = useMemo(() => {
    if (civics === "technologist") {
      return [
        { id: "primary", label: "Primary", color: "#ef4444", start: 0, end: 0.25 },
        { id: "secondary", label: "Secondary", color: "#eab308", start: 0.25, end: 0.50 },
        { id: "tertiary", label: "Tertiary", color: "#22c55e", start: 0.50, end: 1.0 },
      ];
    }
    return [
      { id: "primary", label: "Primary", color: "#ef4444", start: 0, end: 0.3333 },
      { id: "secondary", label: "Secondary", color: "#eab308", start: 0.3333, end: 0.6667 },
      { id: "tertiary", label: "Tertiary", color: "#22c55e", start: 0.6667, end: 1.0 },
    ];
  }, [civics]);

  // Ball animation
  useEffect(() => {
    if (!jobTimerRunning) return;
    const ballInterval = setInterval(() => {
      setJobBallPos(prev => {
        const speed = 0.02 + Math.random() * 0.06;
        const direction = Math.random() > 0.5 ? 1 : -1;
        const next = prev + speed * direction;
        return Math.max(0.02, Math.min(0.98, next));
      });
    }, 50);
    return () => clearInterval(ballInterval);
  }, [jobTimerRunning]);

  // Timer countdown
  useEffect(() => {
    if (!jobTimerRunning || jobTimeLeft <= 0) return;
    const timer = setTimeout(() => {
      setJobTimeLeft(prev => {
        const next = prev - 0.1;
        if (next <= 0) {
          setJobTimerRunning(false);
          // Determine result
          const section = jobBarSections.find(s => jobBallPos >= s.start && jobBallPos < s.end) || jobBarSections[jobBarSections.length - 1];
          const dominant = section.id;
          const others = ["primary", "secondary", "tertiary"].filter(s => s !== dominant);
          const split = { [dominant]: 60, [others[0]]: 20, [others[1]]: 20 };
          setJobResult({ dominant, split });
          return 0;
        }
        return next;
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [jobTimerRunning, jobTimeLeft, jobBallPos, jobBarSections]);

  // Trigger job randomizer after demographics passed
  useEffect(() => {
    if (demoCalcPassed && !showJobRandom && !jobResultLocked) {
      setTimeout(() => setShowJobRandom(true), 1500);
    }
  }, [demoCalcPassed, showJobRandom, jobResultLocked]);
  const housingCount = useMemo(() => {
    let houses = 0, condos = 0;
    Object.values(placed).forEach(b => { if (b.type === "house") houses++; if (b.type === "condo") condos++; });
    return { houses, condos, total: houses + condos };
  }, [placed]);

  // Trigger demographics challenge after 3+ housing placed
  useEffect(() => {
    if (housingCount.total >= 3 && !demoCalcPassed && !showDemoCalc && taskComplete) {
      setShowDemoCalc(true);
      setDemoCalcAnswers({ adults: "", children: "", elderly: "" });
      setDemoCalcFeedback(null);
    }
  }, [housingCount.total, demoCalcPassed, showDemoCalc, taskComplete]);

  const checkDemoCalc = () => {
    const a = parseInt(demoCalcAnswers.adults);
    const c = parseInt(demoCalcAnswers.children);
    const e = parseInt(demoCalcAnswers.elderly);
    const correct = a === demographics.adults && c === demographics.children && e === demographics.elderly;
    if (correct) {
      setDemoCalcFeedback({ type: "success", msg: `✓ Correct! Adults: ${demographics.adults}, Children: ${demographics.children}, Elderly: ${demographics.elderly}. Total: ${totalPop}` });
      setDemoCalcPassed(true);
      setTimeout(() => { setShowDemoCalc(false); addNotification("🎉 Demographics verified! City planning unlocked."); }, 2000);
    } else {
      setDemoCalcAttempts(prev => prev + 1);
      const penalty = Math.floor(coins * 0.1);
      setCoins(prev => prev - penalty);
      let msg = "❌ Not quite. ";
      if (a !== demographics.adults) msg += "Adults incorrect. ";
      if (c !== demographics.children) msg += "Children incorrect. ";
      if (e !== demographics.elderly) msg += "Elderly incorrect. ";
      msg += `(-§${penalty.toLocaleString()})`;
      setDemoCalcFeedback({ type: "error", msg });
    }
  };

  // Pipe specs shown to student
  const PIPE_SPECS = {
    water: { label: "Water Pipe", color: "#22d3ee", radiusCm: 15, timeSeconds: 60, icon: "💧", costPerM: 500 },
    sewage: { label: "Sewage Pipe", color: "#a3e635", radiusCm: 20, timeSeconds: 90, icon: "🟢", costPerM: 350 },
  };

  // Water sources are cells adjacent to water
  const waterSources = useMemo(() => {
    const sources = [];
    cells.forEach((row, y) => row.forEach((cell, x) => {
      if (cell.type !== "land") return;
      const adj = [[0,1],[0,-1],[1,0],[-1,0]];
      const nearWater = adj.some(([dx, dy]) => cells[y + dy]?.[x + dx]?.type === "water");
      if (nearWater) sources.push({ x, y });
    }));
    return sources;
  }, [cells]);

  // ═══ TECH TREE ═══
  const TECH_TREE = {
    // Science branch
    science_1: { id: "science_1", name: "Basic Science", branch: "science", level: 1, cost: 50, icon: "🔬", desc: "Fundamental research principles", requires: [], unlocks: ["science_2", "inverter"] },
    science_2: { id: "science_2", name: "Advanced Science", branch: "science", level: 2, cost: 150, icon: "🧬", desc: "Complex systems analysis", requires: ["science_1"], unlocks: ["science_3", "heat_pumps"] },
    science_3: { id: "science_3", name: "Applied Physics", branch: "science", level: 3, cost: 400, icon: "⚛️", desc: "Particle physics and energy theory", requires: ["science_2"], unlocks: ["science_4", "fission"] },
    science_4: { id: "science_4", name: "Theoretical Physics", branch: "science", level: 4, cost: 800, icon: "🌌", desc: "Cutting-edge energy science", requires: ["science_3"], unlocks: [] },
    // Engineering branch
    engineering_1: { id: "engineering_1", name: "Basic Engineering", branch: "engineering", level: 1, cost: 50, icon: "🔧", desc: "Structural and mechanical basics", requires: [], unlocks: ["engineering_2", "drilling_1", "transformer"] },
    engineering_2: { id: "engineering_2", name: "Advanced Engineering", branch: "engineering", level: 2, cost: 150, icon: "⚙️", desc: "Complex construction methods", requires: ["engineering_1"], unlocks: ["engineering_3", "drilling_2"] },
    engineering_3: { id: "engineering_3", name: "Industrial Engineering", branch: "engineering", level: 3, cost: 400, icon: "🏗️", desc: "Large-scale infrastructure", requires: ["engineering_2"], unlocks: ["engineering_4"] },
    engineering_4: { id: "engineering_4", name: "Nuclear Engineering", branch: "engineering", level: 4, cost: 800, icon: "☢️", desc: "Reactor design and containment", requires: ["engineering_3"], unlocks: ["reactor_material"] },
    // Specific techs
    drilling_1: { id: "drilling_1", name: "Drilling", branch: "tech", level: 1, cost: 80, icon: "⛏️", desc: "Extract underground resources", requires: ["engineering_1"], unlocks: ["drilling_2"] },
    drilling_2: { id: "drilling_2", name: "Deep Drilling", branch: "tech", level: 2, cost: 200, icon: "🕳️", desc: "Access deep geothermal reserves", requires: ["drilling_1", "engineering_2"], unlocks: ["exotic_mining"] },
    inverter: { id: "inverter", name: "Inverter Technology", branch: "tech", level: 1, cost: 100, icon: "🔄", desc: "Convert DC to AC — enables solar power", requires: ["science_1"], unlocks: [] },
    transformer: { id: "transformer", name: "Transformer Tech", branch: "tech", level: 1, cost: 100, icon: "🔌", desc: "Step-up voltage for transmission — enables hydro", requires: ["engineering_1"], unlocks: [] },
    heat_pumps: { id: "heat_pumps", name: "Heat Pumps", branch: "tech", level: 2, cost: 200, icon: "🌡️", desc: "Extract thermal energy from the ground", requires: ["science_2"], unlocks: [] },
    fission: { id: "fission", name: "Fission Technology", branch: "tech", level: 3, cost: 500, icon: "💥", desc: "Controlled nuclear chain reactions", requires: ["science_3"], unlocks: [] },
    reactor_material: { id: "reactor_material", name: "Reactor Materials", branch: "tech", level: 4, cost: 600, icon: "🧱", desc: "Radiation-resistant containment alloys", requires: ["engineering_4"], unlocks: [] },
    exotic_mining: { id: "exotic_mining", name: "Exotic Mining", branch: "tech", level: 3, cost: 400, icon: "💎", desc: "Extract rare materials including uranium", requires: ["drilling_2"], unlocks: [] },
  };

  const [unlockedTechs, setUnlockedTechs] = useState(new Set());
  const [showTechTree, setShowTechTree] = useState(false);

  const hasTech = useCallback((techId) => unlockedTechs.has(techId), [unlockedTechs]);
  const canUnlockTech = useCallback((techId) => {
    const tech = TECH_TREE[techId];
    if (!tech || unlockedTechs.has(techId)) return false;
    return tech.requires.every(r => unlockedTechs.has(r));
  }, [unlockedTechs]);
  const unlockTech = (techId) => {
    const tech = TECH_TREE[techId];
    if (!tech || !canUnlockTech(techId)) return;
    if (research < tech.cost) { addNotification(`Need ${tech.cost} research points!`); return; }
    setResearch(r => r - tech.cost);
    setUnlockedTechs(prev => new Set([...prev, techId]));
    addNotification(`🔓 Unlocked: ${tech.name}`);
  };

  // ═══ ENERGY GENERATORS ═══
  const GENERATORS = {
    wind: { id: "wind", icon: "🌬️", name: "Wind Turbine", cost: 150000, power: 80, co2: 0, radiusM: 300, reliability: "Variable — depends on wind",
      techReqs: [], techLabel: "No research needed",
      svg: <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><rect x="15" y="12" width="2" height="18" fill="#94a3b8"/><circle cx="16" cy="12" r="2.5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1"/><path d="M16 12L10 4" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round"/><path d="M16 12L24 8" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round"/><path d="M16 12L14 22" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round"/></svg> },
    oil: { id: "oil", icon: "🛢️", name: "Oil Power Plant", cost: 400000, power: 300, co2: 85, radiusM: 500, reliability: "High — runs continuously",
      techReqs: ["drilling_1"], techLabel: "Requires: Drilling",
      svg: <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><rect x="4" y="14" width="16" height="14" rx="2" fill="#44403c" stroke="#78716c" strokeWidth="1.5"/><rect x="22" y="8" width="5" height="20" rx="1" fill="#57534e" stroke="#78716c" strokeWidth="1.5"/><path d="M24 4v4" stroke="#a8a29e" strokeWidth="2" strokeLinecap="round"/><circle cx="24" cy="3" r="1.5" fill="#78716c"/><rect x="7" y="18" width="4" height="3" rx="0.5" fill="#fbbf24" opacity="0.6"/><rect x="13" y="18" width="4" height="3" rx="0.5" fill="#fbbf24" opacity="0.6"/></svg> },
    solar: { id: "solar", icon: "☀️", name: "Solar Power Plant", cost: 250000, power: 120, co2: 0, radiusM: 400, reliability: "Daytime only — reduced in cloudy/polar",
      techReqs: ["inverter"], techLabel: "Requires: Inverter Tech",
      svg: <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><rect x="4" y="16" width="24" height="2" fill="#475569" rx="1"/><rect x="6" y="8" width="20" height="8" rx="1" fill="#1e3a5f" stroke="#3b82f6" strokeWidth="1.5"/><line x1="10" y1="8" x2="10" y2="16" stroke="#3b82f6" strokeWidth="0.5"/><line x1="16" y1="8" x2="16" y2="16" stroke="#3b82f6" strokeWidth="0.5"/><line x1="22" y1="8" x2="22" y2="16" stroke="#3b82f6" strokeWidth="0.5"/><line x1="6" y1="12" x2="26" y2="12" stroke="#3b82f6" strokeWidth="0.5"/><rect x="14" y="18" width="4" height="10" fill="#475569" rx="0.5"/></svg> },
    hydro: { id: "hydro", icon: "🌊", name: "Hydro Power Plant", cost: 500000, power: 400, co2: 0, radiusM: 600, reliability: "Steady — requires river or coast",
      techReqs: ["transformer"], techLabel: "Requires: Transformer Tech",
      svg: <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><rect x="4" y="10" width="24" height="16" rx="2" fill="#1e3a5f" stroke="#0ea5e9" strokeWidth="1.5"/><path d="M4 18c4-3 8 3 12 0s8 3 12 0" stroke="#38bdf8" strokeWidth="2" fill="none"/><path d="M4 22c4-3 8 3 12 0s8 3 12 0" stroke="#38bdf8" strokeWidth="1.5" fill="none" opacity="0.5"/><rect x="12" y="4" width="8" height="6" rx="1" fill="#0c4a6e" stroke="#0ea5e9" strokeWidth="1"/></svg> },
    geothermal: { id: "geothermal", icon: "🌋", name: "Geothermal Plant", cost: 600000, power: 350, co2: 5, radiusM: 500, reliability: "Very steady — location dependent",
      techReqs: ["science_2", "drilling_2", "heat_pumps"], techLabel: "Requires: Science L2 + Deep Drilling + Heat Pumps",
      svg: <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><rect x="6" y="14" width="20" height="14" rx="2" fill="#7c2d12" stroke="#ea580c" strokeWidth="1.5"/><path d="M12 14V8c0-2 2-4 4-4s4 2 4 4v6" stroke="#f97316" strokeWidth="2" fill="none"/><path d="M14 6c0 0 1-3 2-3s2 3 2 3" stroke="#fbbf24" strokeWidth="1.5" fill="none"/><rect x="9" y="18" width="3" height="3" rx="0.5" fill="#f97316" opacity="0.5"/><rect x="20" y="18" width="3" height="3" rx="0.5" fill="#f97316" opacity="0.5"/><path d="M10 28v2M16 28v2M22 28v2" stroke="#ea580c" strokeWidth="1.5" strokeLinecap="round"/></svg> },
    nuclear: { id: "nuclear", icon: "☢️", name: "Nuclear Power Plant", cost: 1000000, power: 800, co2: 0, radiusM: 800, reliability: "Extremely high — expensive",
      techReqs: ["science_4", "engineering_4", "fission", "reactor_material", "exotic_mining"], techLabel: "Requires: Science L4 + Engineering L4 + Fission + Reactor Materials + Exotic Mining",
      svg: <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><rect x="4" y="16" width="24" height="12" rx="2" fill="#1e293b" stroke="#6366f1" strokeWidth="1.5"/><path d="M10 16V6c0-1 1-2 2-2h0c1 0 2 1 2 2v10" fill="#334155" stroke="#6366f1" strokeWidth="1.5"/><path d="M18 16V6c0-1 1-2 2-2h0c1 0 2 1 2 2v10" fill="#334155" stroke="#6366f1" strokeWidth="1.5"/><circle cx="16" cy="22" r="3" fill="none" stroke="#a5b4fc" strokeWidth="1.5"/><circle cx="16" cy="22" r="1" fill="#a5b4fc"/></svg> },
  };

  // Convert radius in metres to grid tiles (Euclidean / Pythagoras)
  const radiusInTiles = (radiusM) => radiusM / METERS_PER_CELL;
  const distanceBetween = (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  const distanceInMeters = (x1, y1, x2, y2) => distanceBetween(x1, y1, x2, y2) * METERS_PER_CELL;

  const isGenUnlocked = useCallback((genId) => {
    const gen = GENERATORS[genId];
    if (!gen) return false;
    return gen.techReqs.every(t => unlockedTechs.has(t));
  }, [unlockedTechs]);

  // Track energy generators placed
  const energyCount = useMemo(() => {
    return Object.values(placed).filter(b => Object.keys(GENERATORS).includes(b.type)).length;
  }, [placed]);

  // Calculate correct totals for the challenge
  const generatorTotals = useMemo(() => {
    let totalMW = 0, totalCost = 0;
    const breakdown = [];
    Object.values(placed).forEach(b => {
      const gen = GENERATORS[b.type];
      if (gen) {
        totalMW += gen.power;
        totalCost += gen.cost;
        breakdown.push({ name: gen.name, power: gen.power, cost: gen.cost });
      }
    });
    return { totalMW, totalCost, breakdown };
  }, [placed]);

  // When 5 generators placed → trigger calculation challenge (not instant completion)
  useEffect(() => {
    if (currentTask?.type === "energy" && energyCount >= currentTask.target && !taskComplete && !showCalcChallenge && !calcPassed) {
      setShowCalcChallenge(true);
      setCalcAnswerEnergy("");
      setCalcAnswerCost("");
      setCalcFeedback(null);
    }
  }, [energyCount, currentTask, taskComplete, showCalcChallenge, calcPassed]);

  const checkCalcChallenge = () => {
    const ansEnergy = parseInt(calcAnswerEnergy.replace(/[^0-9]/g, ""));
    const ansCost = parseInt(calcAnswerCost.replace(/[^0-9]/g, ""));
    const correctEnergy = generatorTotals.totalMW;
    const correctCost = generatorTotals.totalCost;

    const energyCorrect = ansEnergy === correctEnergy;
    const costCorrect = ansCost === correctCost;

    if (energyCorrect && costCorrect) {
      setCalcPassed(true);
      setCalcFeedback({ type: "success", msg: `Perfect! Total energy: ${correctEnergy} MW, Total cost: §${correctCost.toLocaleString()}` });
      setTaskComplete(true);
      setTimeout(() => {
        setShowCalcChallenge(false);
        setShowTaskPopup(true);
        addNotification("🎉 Task complete! +500,000 coins");
        setCoins(c => c + 500000);
      }, 2000);
    } else {
      const newAttempts = calcAttempts + 1;
      setCalcAttempts(newAttempts);
      const penalty = Math.floor(coins * 0.1);
      setCoins(c => c - penalty);
      let msg = "❌ Incorrect. ";
      if (!energyCorrect && !costCorrect) msg += "Both answers are wrong.";
      else if (!energyCorrect) msg += "Total energy is wrong. Check your MW values.";
      else msg += "Total cost is wrong. Check your §prices.";
      msg += ` (-§${penalty.toLocaleString()} penalty, 10% of treasury)`;
      setCalcFeedback({ type: "error", msg });
      addNotification(`❌ Wrong answer — lost §${penalty.toLocaleString()}`);
    }
  };

  // ═══ PIPE HANDLERS ═══
  const isWaterSource = (x, y) => waterSources.some(s => s.x === x && s.y === y);

  const handlePipeClick = (x, y) => {
    if (!pipeMode) return;
    const cell = cells[y]?.[x];
    if (!cell || cell.type === "water") return;

    if (!pipeDragStart) {
      // Must start from a water source
      if (!isWaterSource(x, y)) {
        addNotification("🚰 Pipes must start from a water source (cells next to water)");
        return;
      }
      setPipeDragStart({ x, y });
      addNotification(`Pipe start: (${x}, ${y}) — click destination to complete`);
    } else {
      // Finish pipe
      if (x === pipeDragStart.x && y === pipeDragStart.y) {
        setPipeDragStart(null);
        setPipeDragEnd(null);
        return;
      }
      const spec = PIPE_SPECS[pipeMode];
      const hMeters = distanceInMeters(pipeDragStart.x, pipeDragStart.y, x, y);
      const pipeCost = Math.round(hMeters * spec.costPerM);

      if (coins < pipeCost) {
        addNotification(`Not enough funds! Pipe costs §${pipeCost.toLocaleString()} (${Math.round(hMeters)}m × §${spec.costPerM}/m)`);
        return;
      }

      // Check if this pipe type has already been calculated once
      if (pipeCalcDone.has(pipeMode)) {
        // Auto-place without calculation
        setPlacedPipes(prev => [...prev, {
          type: pipeMode, x1: pipeDragStart.x, y1: pipeDragStart.y, x2: x, y2: y,
          lengthM: hMeters, radiusCm: spec.radiusCm, rMeters, volumeM3: volume, flowRate, timeSeconds: spec.timeSeconds, cost: pipeCost,
        }]);
        setCoins(c => c - pipeCost);
        setPipeDragStart(null);
        setPipeDragEnd(null);
        addNotification(`✓ ${spec.label}: ${Math.round(hMeters)}m, Q = ${flowRate.toFixed(4)} m³/s (-§${pipeCost.toLocaleString()})`);
        return;
      }

      // First time — set up the calculation challenge
      const rMeters = spec.radiusCm / 100; // convert cm to m
      const volume = Math.PI * rMeters * rMeters * hMeters; // πr²h in m³
      const flowRate = volume / spec.timeSeconds; // m³/s

      setPendingPipe({
        type: pipeMode,
        x1: pipeDragStart.x, y1: pipeDragStart.y,
        x2: x, y2: y,
        lengthM: hMeters,
        radiusCm: spec.radiusCm,
        rMeters,
        volumeM3: volume,
        flowRate,
        timeSeconds: spec.timeSeconds,
        cost: pipeCost,
      });
      setShowPipeCalc(true);
      setPipeCalcStep(1);
      setPipeCalcAnswer({ h: "", v: "", q: "" });
      setPipeCalcFeedback(null);
      setPipeAttempts(0);
      setPipeDragStart(null);
      setPipeDragEnd(null);
    }
  };

  const checkPipeCalc = () => {
    if (!pendingPipe) return;
    const step = pipeCalcStep;
    const spec = PIPE_SPECS[pendingPipe.type];

    if (step === 1) {
      // Check distance h
      const ans = parseFloat(pipeCalcAnswer.h);
      const correct = pendingPipe.lengthM;
      // Allow 1m tolerance for rounding
      if (!isNaN(ans) && Math.abs(ans - correct) <= 1) {
        setPipeCalcFeedback({ type: "success", msg: `✓ Correct! h = ${correct.toFixed(1)}m` });
        setTimeout(() => { setPipeCalcStep(2); setPipeCalcFeedback(null); }, 1200);
      } else {
        const penalty = Math.floor(coins * 0.1);
        setCoins(c => c - penalty);
        setPipeAttempts(a => a + 1);
        setPipeCalcFeedback({ type: "error", msg: `❌ Incorrect. Use d = √((x₂−x₁)² + (y₂−y₁)²) × ${METERS_PER_CELL}m. (-§${penalty.toLocaleString()})` });
      }
    } else if (step === 2) {
      // Check volume V = πr²h
      const ans = parseFloat(pipeCalcAnswer.v);
      const correct = pendingPipe.volumeM3;
      // Allow 5% tolerance
      if (!isNaN(ans) && Math.abs(ans - correct) / correct <= 0.05) {
        setPipeCalcFeedback({ type: "success", msg: `✓ Correct! V = ${correct.toFixed(2)} m³` });
        setTimeout(() => { setPipeCalcStep(3); setPipeCalcFeedback(null); }, 1200);
      } else {
        const penalty = Math.floor(coins * 0.1);
        setCoins(c => c - penalty);
        setPipeAttempts(a => a + 1);
        setPipeCalcFeedback({ type: "error", msg: `❌ Incorrect. V = π × r² × h. Remember r = ${pendingPipe.radiusCm}cm = ${pendingPipe.rMeters}m. (-§${penalty.toLocaleString()})` });
      }
    } else if (step === 3) {
      // Check flow rate Q = V/T
      const ans = parseFloat(pipeCalcAnswer.q);
      const correct = pendingPipe.flowRate;
      if (!isNaN(ans) && Math.abs(ans - correct) / correct <= 0.05) {
        setPipeCalcFeedback({ type: "success", msg: `✓ Correct! Q = ${correct.toFixed(4)} m³/s` });
        // Place the pipe
        setTimeout(() => {
          setPlacedPipes(prev => [...prev, pendingPipe]);
          setCoins(c => c - pendingPipe.cost);
          setPipeCalcDone(prev => new Set([...prev, pendingPipe.type]));
          setShowPipeCalc(false);
          setPendingPipe(null);
          addNotification(`✓ ${spec.label} laid: ${Math.round(pendingPipe.lengthM)}m, Q = ${pendingPipe.flowRate.toFixed(4)} m³/s (-§${pendingPipe.cost.toLocaleString()})`);
        }, 1500);
      } else {
        const penalty = Math.floor(coins * 0.1);
        setCoins(c => c - penalty);
        setPipeAttempts(a => a + 1);
        setPipeCalcFeedback({ type: "error", msg: `❌ Incorrect. Q = V ÷ T. T = ${pendingPipe.timeSeconds} seconds. (-§${penalty.toLocaleString()})` });
      }
    }
  };

  const containerRef = useRef(null);

  // ═══ DERIVED ═══
  const popCount = useMemo(() => totalPop, [totalPop]);

  const powerCap = useMemo(() => {
    let total = 0;
    Object.values(placed).forEach(b => {
      if (b.type === "power") total += 500;
      if (GENERATORS[b.type]) total += GENERATORS[b.type].power;
    });
    return total;
  }, [placed]);
  const energyConsumption = useMemo(() => {
    let total = 0;
    Object.values(placed).forEach(b => {
      if (HOUSING_TYPES[b.type]) total += HOUSING_TYPES[b.type].energyCost;
    });
    return total;
  }, [placed]);
  const energyBalance = powerCap - energyConsumption;

  // Check if a cell is within radius of any placed generator (Euclidean, in metres)
  const isCellPowered = useCallback((cx, cy) => {
    return Object.entries(placed).some(([k, b]) => {
      if (!GENERATORS[b.type]) return false;
      const [gx, gy] = k.split(",").map(Number);
      return distanceInMeters(cx, cy, gx, gy) <= GENERATORS[b.type].radiusM;
    });
  }, [placed]);

  const waterCap = useMemo(() => {
    let total = Object.values(placed).filter(b => b.type === "water").length * 300;
    placedPipes.filter(p => p.type === "water").forEach(p => { total += Math.round(p.flowRate * 1000); });
    return total;
  }, [placed, placedPipes]);
  const roadCount = useMemo(() => Object.values(placed).filter(b => b.type === "road").length, [placed]);
  const researchPts = useMemo(() => {
    let r = 0;
    Object.values(placed).forEach(b => {
      if (b.type === "school") r += 15;
      if (b.type === "hospital") r += 5;
    });
    if (government === "education") r = Math.floor(r * 1.25);
    if (government === "technological") r = Math.floor(r * 1.15);
    return r;
  }, [placed, government]);
  const materialsProd = useMemo(() => {
    let m = 0;
    Object.values(placed).forEach(b => {
      if (b.type === "factory") m += 40;
    });
    if (civics === "merchant") m = Math.floor(m * 1.2);
    return m;
  }, [placed, civics]);

  useEffect(() => { setPopulation(popCount); }, [popCount]);
  useEffect(() => { setPower(powerCap); }, [powerCap]);
  useEffect(() => { setWaterSupply(waterCap); }, [waterCap]);
  useEffect(() => { setResearch(researchPts); }, [researchPts]);
  useEffect(() => { setMaterials(prev => 500 + materialsProd); }, [materialsProd]);

  // ═══ TERRAIN GENERATION ═══
  function generateTerrain(clim, terr) {
    const grid = [];
    const waterPct = TERRAIN_FEATURES[terr]?.waterPct || 0.1;
    for (let y = 0; y < GRID_H; y++) {
      const row = [];
      for (let x = 0; x < GRID_W; x++) {
        let type = "land";
        // Water generation based on terrain type
        if (terr === "island") {
          const cx = GRID_W / 2, cy = GRID_H / 2;
          const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
          const maxR = Math.min(GRID_W, GRID_H) * 0.42;
          const noise = Math.sin(x * 0.5) * 1.5 + Math.cos(y * 0.7) * 1.2;
          if (dist + noise > maxR) type = "water";
        } else if (terr === "coastal") {
          const noise = Math.sin(x * 0.3 + y * 0.1) * 3 + Math.cos(x * 0.1) * 2;
          if (x + noise > GRID_W * 0.72) type = "water";
        } else if (terr === "town") {
          // Small river through town
          const riverX = GRID_W * 0.5 + Math.sin(y * 0.4) * 3;
          if (Math.abs(x - riverX) < 1.2) type = "water";
        } else {
          // Random water features
          const noise = Math.sin(x * 0.8 + y * 0.3) * Math.cos(y * 0.5 - x * 0.2);
          if (noise > (1 - waterPct * 3)) type = "water";
        }
        // Trees
        let hasTree = false;
        if (type === "land") {
          const treeChance = clim === "tropical" ? 0.3 : clim === "temperate" ? 0.15 : clim === "continental" ? 0.1 : clim === "polar" ? 0.03 : 0.05;
          const noise = Math.sin(x * 1.3 + y * 0.7) * Math.cos(y * 1.1 - x * 0.4);
          if (noise > (1 - treeChance * 4)) hasTree = true;
        }
        // Elevation hint
        const elevation = Math.sin(x * 0.15) * Math.cos(y * 0.12) * 0.5 + 0.5;
        row.push({ type, hasTree, elevation, x, y });
      }
      grid.push(row);
    }
    return grid;
  }

  // ═══ CELL SIZE ═══
  const CELL_SIZE = 24 * camera.zoom;

  // ═══ HANDLERS ═══
  const handleCellClick = (x, y) => {
    const cell = cells[y]?.[x];
    if (!cell || cell.type === "water") return;
    const key = `${x},${y}`;

    if (tool === "demolish") {
      if (placed[key]) {
        const b = BUILDINGS[placed[key].type];
        setPlaced(prev => { const n = { ...prev }; delete n[key]; return n; });
        setCoins(c => c + Math.floor((b?.cost || 0) * 0.3));
        addNotification(`Demolished ${b?.name || "building"} (+${Math.floor((b?.cost || 0) * 0.3)} coins)`);
      }
      return;
    }

    if (tool === "road") {
      if (placed[key]?.type === "road") return;
      if (coins < BUILDINGS.road.cost) { addNotification("Not enough coins!"); return; }
      setPlaced(prev => ({ ...prev, [key]: { type: "road" } }));
      setCoins(c => c - BUILDINGS.road.cost);
      return;
    }

    if (tool === "zone" && selectedZone) {
      setZones(prev => {
        const n = { ...prev };
        if (n[key] === selectedZone) { delete n[key]; } else { n[key] = selectedZone; }
        return n;
      });
      return;
    }

    if (tool === "build" && selectedBuilding) {
      if (placed[key]) { addNotification("Space occupied!"); return; }
      const b = BUILDINGS[selectedBuilding];
      if (!b) return;
      if (coins < b.cost) { addNotification("Not enough coins!"); return; }
      setPlaced(prev => ({ ...prev, [key]: { type: selectedBuilding } }));
      setCoins(c => c - b.cost);
      addNotification(`Built ${b.name} (-${b.cost} coins)`);
      return;
    }

    if (tool === "select" || tool === "info") {
      setSelectedCell(selectedCell?.x === x && selectedCell?.y === y ? null : { x, y });
    }

    // Generator placement from bottom energy menu
    if (selectedGenerator) {
      if (placed[key]) { addNotification("Space occupied!"); return; }
      const gen = GENERATORS[selectedGenerator];
      if (!gen) return;
      if (!isGenUnlocked(selectedGenerator)) { addNotification("🔒 Research required: " + gen.techLabel); return; }
      if (coins < gen.cost) { addNotification("Not enough funds! Need §" + gen.cost.toLocaleString()); return; }
      setPlaced(prev => ({ ...prev, [key]: { type: selectedGenerator } }));
      setCoins(c => c - gen.cost);
      addNotification(`Built ${gen.name} (-§${gen.cost.toLocaleString()}) +${gen.power} MW · Radius: ${gen.radiusM}m`);
    }

    // Pipe placement from bottom utilities menu
    if (pipeMode) {
      handlePipeClick(x, y);
    }

    // Housing placement from bottom housing menu
    if (selectedHousing) {
      if (placed[key]) { addNotification("Space occupied!"); return; }
      const h = HOUSING_TYPES[selectedHousing];
      if (!h) return;
      // Must be within a generator's energy radius (loci check)
      if (!isCellPowered(x, y)) {
        addNotification("⚡ No power! Housing must be within an energy generator's radius. Check your loci calculations.");
        return;
      }
      // Check energy balance
      if (energyBalance < h.energyCost) {
        addNotification(`⚡ Not enough energy! Need ${h.energyCost} kW but only ${energyBalance} kW available. Build more generators.`);
        return;
      }
      setPlaced(prev => ({ ...prev, [key]: { type: selectedHousing } }));
      addNotification(`Built ${h.name} (+${h.population} pop, -${h.energyCost} kW/turn) — FREE`);
    }
  };

  const addNotification = (msg) => {
    const id = Date.now();
    setNotifications(prev => [...prev.slice(-4), { id, msg }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 3000);
  };

  // Pan with drag
  const handleMouseDown = (e) => {
    if (tool === "select") {
      setDragStart({ x: e.clientX - camera.x, y: e.clientY - camera.y });
      setIsDragging(false);
    }
  };
  const handleMouseMove = (e) => {
    if (dragStart) {
      setCamera(prev => ({ ...prev, x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }));
      setIsDragging(true);
    }
  };
  const handleMouseUp = () => { setDragStart(null); };

  // Zoom
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    setCamera(prev => ({
      ...prev,
      zoom: Math.max(0.4, Math.min(2.5, prev.zoom + (e.deltaY > 0 ? -0.1 : 0.1)))
    }));
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (el) { el.addEventListener("wheel", handleWheel, { passive: false }); return () => el.removeEventListener("wheel", handleWheel); }
  }, [handleWheel]);

  // ═══ RENDER ═══
  return (
    <div style={{ ...S.app, background: theme.sky }}>
      {/* ═══ TOP HUD ═══ */}
      <div style={S.topHud}>
        <div style={S.hudLeft}>
          <span style={S.cityLabel}>🏙️ {cityName}</span>
          <span style={S.climateLabel}>{theme.name} · {TERRAIN_FEATURES[terrain]?.label} · {calcMode ? "🧮 Calc ON" : "✏️ Calc OFF"}</span>
        </div>
        <div style={S.hudStats}>
          {/* Energy */}
          <div style={S.resourceBox}>
            <div style={S.resourceIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <div style={S.resourceInfo}>
              <div style={S.resourceLabel}>Energy</div>
              <div style={{...S.resourceVal, color: energyBalance > 0 ? "#facc15" : energyBalance === 0 ? "#fb923c" : "#ef4444"}}>{powerCap > 0 ? `${energyBalance}` : "0"}</div>
              <div style={{ fontSize: "7px", color: "#64748b", fontFamily: "monospace" }}>{powerCap}−{energyConsumption} kW</div>
            </div>
          </div>
          {/* Population */}
          <div style={S.resourceBox}>
            <div style={S.resourceIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div style={S.resourceInfo}>
              <div style={S.resourceLabel}>Population</div>
              <div style={{...S.resourceVal, color: "#60a5fa"}}>{totalPop.toLocaleString()}</div>
              <div style={{ fontSize: "7px", color: "#64748b", fontFamily: "monospace" }}>👤{demographics.adults} 👶{demographics.children} 👴{demographics.elderly}</div>
            </div>
          </div>
          {/* Satisfaction */}
          <div style={S.resourceBox}>
            <div style={S.resourceIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={happiness >= 60 ? "#4ade80" : happiness >= 30 ? "#fb923c" : "#ef4444"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d={happiness >= 60 ? "M8 14s1.5 2 4 2 4-2 4-2" : happiness >= 30 ? "M8 15h8" : "M16 16s-1.5-2-4-2-4 2-4 2"}/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
            </div>
            <div style={S.resourceInfo}>
              <div style={S.resourceLabel}>Satisfaction</div>
              <div style={S.satisfactionBar}>
                <div style={{...S.satisfactionFill, width: `${happiness}%`, background: happiness >= 60 ? "#4ade80" : happiness >= 30 ? "#fb923c" : "#ef4444" }}/>
              </div>
              <div style={{...S.resourceVal, color: happiness >= 60 ? "#4ade80" : happiness >= 30 ? "#fb923c" : "#ef4444", fontSize: "10px"}}>{happiness}%</div>
            </div>
          </div>
          {/* Research */}
          <div style={S.resourceBox}>
            <div style={S.resourceIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c084fc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="10.5" cy="10.5" r="7"/><path d="M15.5 15.5L10.5 10.5"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><path d="M7 3v2"/><path d="M3 7h2"/><path d="M7.5 7.5L6 6"/></svg>
            </div>
            <div style={S.resourceInfo}>
              <div style={S.resourceLabel}>Research</div>
              <div style={{...S.resourceVal, color: "#c084fc"}}>{research}/turn</div>
            </div>
          </div>
          {/* Materials */}
          <div style={S.resourceBox}>
            <div style={S.resourceIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v4l4 4-4 4v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15l2 2 4-4"/></svg>
            </div>
            <div style={S.resourceInfo}>
              <div style={S.resourceLabel}>Materials</div>
              <div style={{...S.resourceVal, color: "#fb923c"}}>{materials.toLocaleString()}</div>
            </div>
          </div>
          {/* Water */}
          <div style={S.resourceBox}>
            <div style={S.resourceIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
            </div>
            <div style={S.resourceInfo}>
              <div style={S.resourceLabel}>Water</div>
              <div style={{...S.resourceVal, color: "#22d3ee"}}>{waterCap.toLocaleString()}</div>
            </div>
          </div>
          {/* Money */}
          <div style={S.resourceBox}>
            <div style={S.resourceIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v12"/><path d="M15.5 9.5c0-1.1-1.6-2-3.5-2s-3.5.9-3.5 2 1.6 2 3.5 2 3.5.9 3.5 2-1.6 2-3.5 2-3.5-.9-3.5-2"/></svg>
            </div>
            <div style={S.resourceInfo}>
              <div style={S.resourceLabel}>Treasury</div>
              <div style={{...S.resourceVal, color: coins < 500000 ? "#ef4444" : "#fbbf24"}}>§{coins >= 1000000 ? (coins / 1000000).toFixed(1) + "M" : coins >= 1000 ? (coins / 1000).toFixed(0) + "K" : coins}</div>
            </div>
          </div>
        </div>
        <div style={S.hudRight}>
          <div style={S.speedControls}>
            {[{s:1,l:"▶"},{s:2,l:"▶▶"},{s:3,l:"▶▶▶"}].map(({s,l}) => <button key={s} onClick={() => setSpeed(s)} style={{ ...S.speedBtn, background: speed === s ? "#f59e0b" : "#1a2a4a", color: speed === s ? "#000" : "#fff" }}>{l}</button>)}
          </div>
        </div>
      </div>

      {/* ═══ MAIN AREA ═══ */}
      <div style={S.mainArea}>
        {/* Left toolbar */}
        <div style={S.toolbar}>
          {TOOL_CATEGORIES.map(t => (
            <button key={t.id} onClick={() => { setTool(t.id); setSelectedBuilding(null); setSelectedZone(null); setSelectedCell(null); setPipeMode(null); setPipeDragStart(null); setSelectedGenerator(null); setSelectedHousing(null); }} style={{ ...S.toolBtn, background: tool === t.id ? "#f59e0b22" : "transparent", borderColor: tool === t.id ? "#f59e0b" : "transparent" }} title={t.name}>
              <span style={{ fontSize: "18px" }}>{t.icon}</span>
              <span style={{ ...S.toolLabel, color: tool === t.id ? "#f59e0b" : "#64748b" }}>{t.name}</span>
            </button>
          ))}
        </div>

        {/* Grid viewport */}
        <div ref={containerRef} style={S.viewport} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
          <div style={{ position: "absolute", left: camera.x, top: camera.y, transition: isDragging ? "none" : "transform 0.1s" }}>
            {cells.map((row, y) => (
              <div key={y} style={{ display: "flex" }}>
                {row.map((cell, x) => {
                  const key = `${x},${y}`;
                  const building = placed[key];
                  const zone = zones[key];
                  const isHover = hoverCell?.x === x && hoverCell?.y === y;
                  const isSelected = selectedCell?.x === x && selectedCell?.y === y;
                  const bDef = building ? BUILDINGS[building.type] : null;

                  let bg;
                  if (cell.type === "water") {
                    bg = cell.elevation > 0.6 ? theme.water : theme.waterDeep;
                  } else {
                    const base = (x + y) % 3 === 0 ? theme.groundAlt : theme.ground;
                    bg = building?.type === "road" ? "#555" : base;
                  }

                  // Radius highlight check (Euclidean distance in metres)
                  const inPlacementRadius = selectedGenerator && hoverCell && cell.type !== "water" &&
                    distanceInMeters(x, y, hoverCell.x, hoverCell.y) <= (GENERATORS[selectedGenerator]?.radiusM || 0) &&
                    !(x === hoverCell.x && y === hoverCell.y);
                  // Check if cell is powered (within radius of any placed generator)
                  let isPowered = false;
                  let nearestGenDist = Infinity;
                  Object.entries(placed).forEach(([k, b]) => {
                    if (GENERATORS[b.type]) {
                      const [gx, gy] = k.split(",").map(Number);
                      const dMeters = distanceInMeters(x, y, gx, gy);
                      if (dMeters <= GENERATORS[b.type].radiusM) isPowered = true;
                      if (dMeters < nearestGenDist) nearestGenDist = dMeters;
                    }
                  });

                  return (
                    <div key={x} onClick={() => !isDragging && handleCellClick(x, y)} onMouseEnter={() => setHoverCell({ x, y })} onMouseLeave={() => setHoverCell(null)}
                      style={{
                        width: CELL_SIZE, height: CELL_SIZE, background: bg,
                        borderRight: `1px solid ${cell.type === "water" ? theme.waterDeep : theme.groundAlt}20`,
                        borderBottom: `1px solid ${cell.type === "water" ? theme.waterDeep : theme.groundAlt}20`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        cursor: tool === "select" ? "grab" : "pointer", position: "relative",
                        outline: isSelected ? "2px solid #fff" : isHover && cell.type !== "water" ? `2px solid ${tool === "demolish" ? "#ef4444" : "#f59e0b"}88` : "none",
                        outlineOffset: "-2px", transition: "outline 0.1s",
                        boxShadow: zone ? `inset 0 0 0 2px ${ZONE_TYPES.find(z => z.id === zone)?.border || "#fff"}40` : "none",
                      }}>
                      {/* Water source marker */}
                      {pipeMode && isWaterSource(x, y) && !building && <div style={{ position: "absolute", inset: 0, border: "2px solid #22d3ee", borderRadius: "2px", pointerEvents: "none", opacity: 0.6 }}><div style={{ position: "absolute", top: "1px", left: "1px", fontSize: Math.max(6, CELL_SIZE * 0.3), lineHeight: 1 }}>🚰</div></div>}
                      {/* Pipe start marker */}
                      {pipeDragStart && pipeDragStart.x === x && pipeDragStart.y === y && <div style={{ position: "absolute", inset: 0, border: "3px solid #22d3ee", borderRadius: "2px", background: "#22d3ee30", pointerEvents: "none" }} />}
                      {/* Zone tint */}
                      {zone && !building && <div style={{ position: "absolute", inset: 0, background: ZONE_TYPES.find(z => z.id === zone)?.color, pointerEvents: "none" }} />}
                      {/* Radius preview when placing generator */}
                      {inPlacementRadius && <div style={{ position: "absolute", inset: 0, background: "#facc1520", border: "1px solid #facc1540", pointerEvents: "none", borderRadius: "2px" }} />}
                      {/* Powered indicator (subtle) */}
                      {isPowered && !building && !inPlacementRadius && cell.type !== "water" && <div style={{ position: "absolute", bottom: "1px", right: "1px", width: "4px", height: "4px", borderRadius: "50%", background: "#facc15", opacity: 0.4, pointerEvents: "none" }} />}
                      {/* Tree */}
                      {cell.hasTree && !building && <span style={{ fontSize: Math.max(8, CELL_SIZE * 0.5), opacity: 0.7, pointerEvents: "none", filter: `hue-rotate(${climate === "polar" ? "180deg" : climate === "dry" ? "40deg" : "0deg"})` }}>🌲</span>}
                      {/* Water detail */}
                      {cell.type === "water" && cell.elevation > 0.55 && <span style={{ fontSize: Math.max(6, CELL_SIZE * 0.3), opacity: 0.3, pointerEvents: "none" }}>~</span>}
                      {/* Building */}
                      {bDef && building.type !== "road" && <span style={{ fontSize: Math.max(10, CELL_SIZE * 0.6), pointerEvents: "none", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.4))" }}>{bDef.icon}</span>}
                      {/* Generator rendering */}
                      {building && GENERATORS[building.type] && <div style={{ pointerEvents: "none", transform: `scale(${Math.max(0.5, CELL_SIZE / 28)})`, display: "flex", alignItems: "center", justifyContent: "center" }}>{GENERATORS[building.type].svg}</div>}
                      {/* Housing rendering */}
                      {building && HOUSING_TYPES[building.type] && <div style={{ pointerEvents: "none", transform: `scale(${Math.max(0.5, CELL_SIZE / 28)})`, display: "flex", alignItems: "center", justifyContent: "center" }}>{HOUSING_TYPES[building.type].svg}</div>}
                      {/* Road */}
                      {building?.type === "road" && <div style={{ width: "80%", height: "80%", background: "#666", borderRadius: "2px" }} />}
                      {/* Coordinate (on hover) */}
                      {isHover && camera.zoom >= 0.8 && <div style={{ position: "absolute", top: "-22px", left: "50%", transform: "translateX(-50%)", background: "#000d", color: "#fff", padding: "2px 6px", borderRadius: "4px", fontSize: "7px", fontFamily: "monospace", whiteSpace: "nowrap", pointerEvents: "none", zIndex: 10, lineHeight: 1.3, textAlign: "center" }}>
                        <div>({x},{y}) · {x * METERS_PER_CELL}m, {y * METERS_PER_CELL}m</div>
                        {selectedGenerator && hoverCell?.x === x && hoverCell?.y === y && <div style={{ color: "#facc15" }}>Range: {GENERATORS[selectedGenerator]?.radiusM}m</div>}
                        {isPowered && <div style={{ color: "#4ade80" }}>⚡ Powered</div>}
                        {!isPowered && nearestGenDist < Infinity && <div style={{ color: "#f87171" }}>{Math.round(nearestGenDist)}m to nearest</div>}
                      </div>}
                    </div>
                  );
                })}
              </div>
            ))}
            {/* Pipe overlay */}
            <svg style={{ position: "absolute", top: 0, left: 0, width: GRID_W * CELL_SIZE, height: GRID_H * CELL_SIZE, pointerEvents: "none", zIndex: 5 }}>
              {placedPipes.map((p, i) => (
                <g key={`pipe-${i}`}>
                  <line x1={(p.x1 + 0.5) * CELL_SIZE} y1={(p.y1 + 0.5) * CELL_SIZE} x2={(p.x2 + 0.5) * CELL_SIZE} y2={(p.y2 + 0.5) * CELL_SIZE} stroke={PIPE_SPECS[p.type]?.color || "#22d3ee"} strokeWidth={Math.max(3, CELL_SIZE * 0.15)} strokeLinecap="round" opacity={0.8}/>
                  <circle cx={(p.x1 + 0.5) * CELL_SIZE} cy={(p.y1 + 0.5) * CELL_SIZE} r={Math.max(3, CELL_SIZE * 0.12)} fill={PIPE_SPECS[p.type]?.color || "#22d3ee"}/>
                  <circle cx={(p.x2 + 0.5) * CELL_SIZE} cy={(p.y2 + 0.5) * CELL_SIZE} r={Math.max(3, CELL_SIZE * 0.12)} fill={PIPE_SPECS[p.type]?.color || "#22d3ee"}/>
                  <text x={((p.x1 + p.x2) / 2 + 0.5) * CELL_SIZE} y={((p.y1 + p.y2) / 2 + 0.5) * CELL_SIZE - 6} textAnchor="middle" fill="#fff" fontSize={Math.max(7, CELL_SIZE * 0.3)} fontFamily="monospace" fontWeight="700">{Math.round(p.lengthM)}m</text>
                </g>
              ))}
              {pipeDragStart && hoverCell && !(pipeDragStart.x === hoverCell.x && pipeDragStart.y === hoverCell.y) && (
                <g>
                  <line x1={(pipeDragStart.x + 0.5) * CELL_SIZE} y1={(pipeDragStart.y + 0.5) * CELL_SIZE} x2={(hoverCell.x + 0.5) * CELL_SIZE} y2={(hoverCell.y + 0.5) * CELL_SIZE} stroke={PIPE_SPECS[pipeMode]?.color || "#22d3ee"} strokeWidth={Math.max(2, CELL_SIZE * 0.1)} strokeLinecap="round" strokeDasharray="6 4" opacity={0.6}/>
                  <text x={((pipeDragStart.x + hoverCell.x) / 2 + 0.5) * CELL_SIZE} y={((pipeDragStart.y + hoverCell.y) / 2 + 0.5) * CELL_SIZE - 8} textAnchor="middle" fill="#fff" fontSize={Math.max(8, CELL_SIZE * 0.35)} fontFamily="monospace" fontWeight="800">{Math.round(distanceInMeters(pipeDragStart.x, pipeDragStart.y, hoverCell.x, hoverCell.y))}m</text>
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* Right panel */}
        <div style={S.rightPanel}>
          {/* Build submenu */}
          {tool === "build" && <div style={S.subPanel}>
            <div style={S.subTitle}>🏗️ Buildings</div>
            {BUILD_ITEMS.map(section => (
              <div key={section.section}>
                <div style={S.sectionLabel}>{section.section}</div>
                <div style={S.buildGrid}>
                  {section.items.map(id => {
                    const b = BUILDINGS[id];
                    const sel = selectedBuilding === id;
                    return (
                      <button key={id} onClick={() => setSelectedBuilding(sel ? null : id)} style={{ ...S.buildItem, borderColor: sel ? "#f59e0b" : "#2a3a5e", background: sel ? "#f59e0b18" : "#0d1520" }}>
                        <span style={{ fontSize: "18px" }}>{b.icon}</span>
                        <span style={S.buildName}>{b.name}</span>
                        <span style={S.buildCost}>🪙 {b.cost}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>}

          {/* Zone submenu */}
          {tool === "zone" && <div style={S.subPanel}>
            <div style={S.subTitle}>🗺️ Zones</div>
            {ZONE_TYPES.map(z => (
              <button key={z.id} onClick={() => setSelectedZone(selectedZone === z.id ? null : z.id)} style={{ ...S.zoneBtn, borderColor: selectedZone === z.id ? z.border : "#2a3a5e", background: selectedZone === z.id ? z.color : "#0d1520" }}>
                <span>{z.icon}</span>
                <span style={S.zoneName}>{z.name}</span>
              </button>
            ))}
            <div style={S.zoneHint}>Click cells to paint zones. Click again to remove.</div>
          </div>}

          {/* Road submenu */}
          {tool === "road" && <div style={S.subPanel}>
            <div style={S.subTitle}>🛤️ Roads</div>
            <div style={S.roadInfo}>
              <div style={S.roadCost}>🪙 {BUILDINGS.road.cost} per tile</div>
              <div style={S.roadHint}>Click cells to place road segments. Roads are required for buildings to function.</div>
            </div>
          </div>}

          {/* Demolish submenu */}
          {tool === "demolish" && <div style={S.subPanel}>
            <div style={S.subTitle}>🗑️ Demolish</div>
            <div style={S.roadHint}>Click buildings to demolish. You'll receive 30% of the original cost back.</div>
          </div>}

          {/* Cell info */}
          {selectedCell && <div style={S.subPanel}>
            <div style={S.subTitle}>ℹ️ Cell Info</div>
            <div style={S.infoGrid}>
              <div style={S.infoRow}><span style={S.infoLabel}>Grid Position</span><span style={S.infoVal}>({selectedCell.x}, {selectedCell.y})</span></div>
              <div style={S.infoRow}><span style={S.infoLabel}>Position (m)</span><span style={S.infoVal}>{selectedCell.x * METERS_PER_CELL}m, {selectedCell.y * METERS_PER_CELL}m</span></div>
              <div style={S.infoRow}><span style={S.infoLabel}>Terrain</span><span style={S.infoVal}>{cells[selectedCell.y]?.[selectedCell.x]?.type || "?"}</span></div>
              {placed[`${selectedCell.x},${selectedCell.y}`] && <div style={S.infoRow}><span style={S.infoLabel}>Building</span><span style={S.infoVal}>{BUILDINGS[placed[`${selectedCell.x},${selectedCell.y}`].type]?.name || GENERATORS[placed[`${selectedCell.x},${selectedCell.y}`].type]?.name}</span></div>}
              {placed[`${selectedCell.x},${selectedCell.y}`] && GENERATORS[placed[`${selectedCell.x},${selectedCell.y}`].type] && <div style={S.infoRow}><span style={S.infoLabel}>Radius</span><span style={S.infoVal}>{GENERATORS[placed[`${selectedCell.x},${selectedCell.y}`].type].radiusM}m</span></div>}
              {placed[`${selectedCell.x},${selectedCell.y}`] && GENERATORS[placed[`${selectedCell.x},${selectedCell.y}`].type] && <div style={S.infoRow}><span style={S.infoLabel}>Power Output</span><span style={S.infoVal}>{GENERATORS[placed[`${selectedCell.x},${selectedCell.y}`].type].power} MW</span></div>}
              {zones[`${selectedCell.x},${selectedCell.y}`] && <div style={S.infoRow}><span style={S.infoLabel}>Zone</span><span style={S.infoVal}>{zones[`${selectedCell.x},${selectedCell.y}`]}</span></div>}
              <div style={S.infoRow}><span style={S.infoLabel}>Elevation</span><span style={S.infoVal}>{(cells[selectedCell.y]?.[selectedCell.x]?.elevation * 100 || 0).toFixed(0)}m</span></div>
              <div style={S.infoRow}><span style={S.infoLabel}>Powered</span><span style={{...S.infoVal, color: (()=>{let p=false;Object.entries(placed).forEach(([k,b])=>{if(GENERATORS[b.type]){const[gx,gy]=k.split(",").map(Number);if(distanceInMeters(selectedCell.x,selectedCell.y,gx,gy)<=GENERATORS[b.type].radiusM)p=true;}});return p;})()?"#4ade80":"#ef4444"}}>{(()=>{let p=false;Object.entries(placed).forEach(([k,b])=>{if(GENERATORS[b.type]){const[gx,gy]=k.split(",").map(Number);if(distanceInMeters(selectedCell.x,selectedCell.y,gx,gy)<=GENERATORS[b.type].radiusM)p=true;}});return p;})()?"Yes ⚡":"No"}</span></div>
              <div style={{ marginTop: "6px", padding: "6px 8px", borderRadius: "6px", background: "#1a2a4a", fontSize: "8px", color: "#64748b", fontFamily: "monospace", lineHeight: 1.4 }}>
                💡 Distance formula:<br/>d = √((x₂−x₁)² + (y₂−y₁)²) × {METERS_PER_CELL}m
              </div>
            </div>
          </div>}

          {/* Minimap */}
          {showMinimap && <div style={S.minimapWrap}>
            <div style={S.minimapTitle}>Minimap</div>
            <div style={S.minimap}>
              {cells.map((row, y) => (
                <div key={y} style={{ display: "flex" }}>
                  {row.map((cell, x) => {
                    const key = `${x},${y}`;
                    const b = placed[key];
                    let c = cell.type === "water" ? theme.water : theme.ground;
                    if (b?.type === "road") c = "#666";
                    else if (b) c = BUILDINGS[b.type]?.color || "#fff";
                    return <div key={x} style={{ width: 3, height: 3, background: c }} />;
                  })}
                </div>
              ))}
            </div>
          </div>}
        </div>
      </div>

      {/* Tech Tree Modal */}
      {showTechTree && (
        <div style={S.popupOverlay} onClick={() => setShowTechTree(false)}>
          <div style={{ background: "#0d1520", border: "1px solid #1a2a4a", borderRadius: "16px", padding: "24px", maxWidth: "680px", width: "95%", maxHeight: "85vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 900, color: "#fff" }}>🔬 Tech Tree</h2>
                <p style={{ margin: "2px 0 0", fontSize: "11px", color: "#94a3b8" }}>Research points: <strong style={{ color: "#c084fc", fontSize: "14px" }}>{research}</strong> available</p>
              </div>
              <button onClick={() => setShowTechTree(false)} style={{ background: "none", border: "none", color: "#64748b", fontSize: "24px", cursor: "pointer" }}>×</button>
            </div>

            {/* Science Branch */}
            {["science", "engineering", "tech"].map(branch => (
              <div key={branch} style={{ marginBottom: "16px" }}>
                <div style={{ fontSize: "11px", fontWeight: 800, color: branch === "science" ? "#c084fc" : branch === "engineering" ? "#fb923c" : "#22d3ee", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px", padding: "4px 10px", borderRadius: "4px", background: branch === "science" ? "#c084fc15" : branch === "engineering" ? "#fb923c15" : "#22d3ee15", display: "inline-block" }}>
                  {branch === "science" ? "🔬 Science" : branch === "engineering" ? "⚙️ Engineering" : "💡 Technologies"}
                </div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {Object.values(TECH_TREE).filter(t => t.branch === branch).sort((a, b) => a.level - b.level).map(tech => {
                    const owned = hasTech(tech.id);
                    const canBuy = canUnlockTech(tech.id);
                    const affordable = research >= tech.cost;
                    const missingReqs = tech.requires.filter(r => !hasTech(r));
                    return (
                      <div key={tech.id} style={{
                        padding: "10px 14px", borderRadius: "10px", minWidth: "140px", flex: "1 1 140px",
                        border: owned ? "2px solid #4ade80" : canBuy ? "2px solid #c084fc" : "2px solid #1a2a4a",
                        background: owned ? "#4ade8010" : canBuy ? "#c084fc10" : "#0a0f1a",
                        opacity: owned || canBuy ? 1 : 0.5,
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                          <span style={{ fontSize: "18px" }}>{tech.icon}</span>
                          <span style={{ fontSize: "9px", fontWeight: 700, padding: "1px 6px", borderRadius: "4px", background: owned ? "#4ade8030" : "#1a2a4a", color: owned ? "#4ade80" : "#64748b" }}>L{tech.level}</span>
                        </div>
                        <div style={{ fontSize: "11px", fontWeight: 800, color: owned ? "#4ade80" : "#e2e8f0", marginBottom: "2px" }}>{tech.name}</div>
                        <div style={{ fontSize: "9px", color: "#94a3b8", marginBottom: "6px", lineHeight: 1.3 }}>{tech.desc}</div>
                        {!owned && missingReqs.length > 0 && <div style={{ fontSize: "8px", color: "#ef4444", marginBottom: "4px" }}>Needs: {missingReqs.map(r => TECH_TREE[r]?.name).join(", ")}</div>}
                        {owned ? (
                          <div style={{ fontSize: "10px", color: "#4ade80", fontWeight: 700 }}>✓ Researched</div>
                        ) : (
                          <button disabled={!canBuy || !affordable} onClick={() => unlockTech(tech.id)} style={{
                            width: "100%", padding: "5px", borderRadius: "6px", fontSize: "10px", fontWeight: 700, cursor: canBuy && affordable ? "pointer" : "not-allowed",
                            border: "none", fontFamily: "inherit",
                            background: canBuy && affordable ? "#c084fc" : "#1a2a4a",
                            color: canBuy && affordable ? "#fff" : "#64748b",
                            opacity: canBuy ? 1 : 0.5,
                          }}>
                            {!canBuy ? "🔒 Locked" : !affordable ? `Need ${tech.cost} RP` : `Research (${tech.cost} RP)`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Demographics Calculation Challenge */}
      {showDemoCalc && !demoCalcPassed && (
        <div style={S.popupOverlay}>
          <div style={{ ...S.popup, maxWidth: "520px", textAlign: "left" }}>
            <div style={S.popupGlow} />
            <div style={{ textAlign: "center", marginBottom: "16px", position: "relative" }}>
              <div style={{ fontSize: "48px", marginBottom: "4px" }}>👥</div>
              <div style={{ ...S.popupBadge, background: "#60a5fa20", borderColor: "#60a5fa40", color: "#60a5fa" }}>DEMOGRAPHICS CHALLENGE</div>
            </div>

            <p style={{ fontSize: "13px", color: "#e2e8f0", lineHeight: 1.6, marginBottom: "16px", position: "relative" }}>
              Your city is growing! Calculate the <strong style={{ color: "#60a5fa" }}>total number of adults, children, and elderly</strong> in your city to continue planning services.
            </p>

            {/* Given data */}
            <div style={{ background: "#0a0f1a", borderRadius: "10px", padding: "14px", marginBottom: "16px", border: "1px solid #1a2a4a", position: "relative" }}>
              <div style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "10px" }}>City Data</div>

              <div style={{ padding: "8px 10px", borderRadius: "6px", background: "#1a2a4a40", marginBottom: "8px" }}>
                <div style={{ fontSize: "10px", color: "#64748b", marginBottom: "2px" }}>Starting population</div>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0", fontFamily: "monospace" }}>100 citizens ({INITIAL_POP.adults} adults, {INITIAL_POP.children} children, {INITIAL_POP.elderly} elderly)</div>
              </div>

              {housingCount.houses > 0 && <div style={{ padding: "8px 10px", borderRadius: "6px", background: "#1a2a4a40", marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>🏠 Houses built</div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#60a5fa", fontFamily: "monospace" }}>{housingCount.houses} × {HOUSING_TYPES.house.population} people = {housingCount.houses * HOUSING_TYPES.house.population}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "9px", color: "#facc15" }}>Ratio 5 : 4 : 1</div>
                    <div style={{ fontSize: "8px", color: "#94a3b8" }}>adults : children : elderly</div>
                  </div>
                </div>
              </div>}

              {housingCount.condos > 0 && <div style={{ padding: "8px 10px", borderRadius: "6px", background: "#1a2a4a40", marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: "10px", color: "#64748b" }}>🏢 Condo Blocks built</div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#818cf8", fontFamily: "monospace" }}>{housingCount.condos} × {HOUSING_TYPES.condo.population} people = {housingCount.condos * HOUSING_TYPES.condo.population}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "9px", color: "#facc15" }}>Ratio 8 : 1 : 1</div>
                    <div style={{ fontSize: "8px", color: "#94a3b8" }}>adults : children : elderly</div>
                  </div>
                </div>
              </div>}

              <div style={{ padding: "6px 8px", borderRadius: "6px", background: "#f59e0b10", border: "1px solid #f59e0b30", fontSize: "9px", color: "#f59e0b", fontFamily: "monospace", lineHeight: 1.5 }}>
                💡 For each housing type, split the population using the ratio.<br/>
                e.g. Houses: 10 people in ratio 5:4:1 → total parts = 10<br/>
                Adults = (5÷10) × 10 = 5, Children = (4÷10) × 10 = 4, Elderly = (1÷10) × 10 = 1<br/>
                Then add the starting population + all housing demographics.
              </div>
            </div>

            {/* Answer inputs */}
            <div style={{ display: "flex", gap: "10px", marginBottom: "16px", position: "relative" }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "#60a5fa", display: "block", marginBottom: "4px" }}>👤 Adults</label>
                <input value={demoCalcAnswers.adults} onChange={e => setDemoCalcAnswers(p => ({ ...p, adults: e.target.value }))} onKeyDown={e => e.key === "Enter" && demoCalcAnswers.adults && demoCalcAnswers.children && demoCalcAnswers.elderly && checkDemoCalc()} placeholder="?" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "2px solid #1a2a4a", background: "#080f1e", color: "#fff", fontSize: "18px", fontWeight: 700, fontFamily: "monospace", textAlign: "center", outline: "none" }} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "#4ade80", display: "block", marginBottom: "4px" }}>👶 Children</label>
                <input value={demoCalcAnswers.children} onChange={e => setDemoCalcAnswers(p => ({ ...p, children: e.target.value }))} onKeyDown={e => e.key === "Enter" && demoCalcAnswers.adults && demoCalcAnswers.children && demoCalcAnswers.elderly && checkDemoCalc()} placeholder="?" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "2px solid #1a2a4a", background: "#080f1e", color: "#fff", fontSize: "18px", fontWeight: 700, fontFamily: "monospace", textAlign: "center", outline: "none" }} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "#fb923c", display: "block", marginBottom: "4px" }}>👴 Elderly</label>
                <input value={demoCalcAnswers.elderly} onChange={e => setDemoCalcAnswers(p => ({ ...p, elderly: e.target.value }))} onKeyDown={e => e.key === "Enter" && demoCalcAnswers.adults && demoCalcAnswers.children && demoCalcAnswers.elderly && checkDemoCalc()} placeholder="?" style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "2px solid #1a2a4a", background: "#080f1e", color: "#fff", fontSize: "18px", fontWeight: 700, fontFamily: "monospace", textAlign: "center", outline: "none" }} />
              </div>
            </div>

            {demoCalcFeedback && (
              <div style={{ padding: "10px 14px", borderRadius: "8px", marginBottom: "12px", fontSize: "12px", fontWeight: 600, position: "relative",
                background: demoCalcFeedback.type === "success" ? "#4ade8015" : "#ef444415",
                border: `1px solid ${demoCalcFeedback.type === "success" ? "#4ade8040" : "#ef444440"}`,
                color: demoCalcFeedback.type === "success" ? "#4ade80" : "#fca5a5",
              }}>{demoCalcFeedback.msg}</div>
            )}

            {demoCalcAttempts > 0 && <div style={{ fontSize: "10px", color: "#ef4444", textAlign: "center", marginBottom: "8px", position: "relative" }}>Attempts: {demoCalcAttempts}</div>}

            <button onClick={checkDemoCalc} disabled={!demoCalcAnswers.adults || !demoCalcAnswers.children || !demoCalcAnswers.elderly} style={{ ...S.popupBtn, width: "100%", textAlign: "center", background: "linear-gradient(135deg, #3b82f6, #2563eb)", opacity: demoCalcAnswers.adults && demoCalcAnswers.children && demoCalcAnswers.elderly ? 1 : 0.4 }}>
              ✓ Submit Demographics
            </button>
            <div style={{ textAlign: "center", marginTop: "8px", fontSize: "9px", color: "#475569", position: "relative" }}>⚠ Each wrong answer costs 10% of your treasury</div>
          </div>
        </div>
      )}

      {/* Job Sector Randomizer */}
      {showJobRandom && !jobResultLocked && (
        <div style={S.popupOverlay}>
          <div style={{ ...S.popup, maxWidth: "480px" }}>
            <div style={S.popupGlow} />
            <div style={{ textAlign: "center", marginBottom: "12px", position: "relative" }}>
              <div style={{ fontSize: "48px", marginBottom: "4px" }}>💼</div>
              <div style={{ ...S.popupBadge, background: "#eab30820", borderColor: "#eab30840", color: "#eab308" }}>
                {jobResult ? "JOB SECTOR RESULT" : "JOB SECTOR LOTTERY"}
              </div>
            </div>

            <p style={{ fontSize: "13px", color: "#e2e8f0", lineHeight: 1.6, marginBottom: "6px", textAlign: "center", position: "relative" }}>
              {jobResult
                ? `Your city's economy is dominated by the ${jobResult.dominant} sector!`
                : "What type of economy will your city develop? The ball decides your fate!"}
            </p>

            {civics === "technologist" && !jobResult && (
              <div style={{ textAlign: "center", fontSize: "10px", color: "#c084fc", marginBottom: "12px", fontWeight: 600, position: "relative" }}>
                ⚡ Technologist bonus: Tertiary sector has 50% probability
              </div>
            )}

            {/* The bar */}
            <div style={{ position: "relative", marginBottom: "20px" }}>
              {/* Section labels above */}
              <div style={{ display: "flex", marginBottom: "4px", position: "relative" }}>
                {jobBarSections.map(s => (
                  <div key={s.id} style={{ flex: s.end - s.start, textAlign: "center", fontSize: "9px", fontWeight: 700, color: s.color }}>
                    {s.label} ({Math.round((s.end - s.start) * 100)}%)
                  </div>
                ))}
              </div>

              {/* Bar */}
              <div style={{ display: "flex", height: "60px", borderRadius: "12px", overflow: "hidden", border: "2px solid #2a3a5e", position: "relative" }}>
                {jobBarSections.map(s => (
                  <div key={s.id} style={{
                    flex: s.end - s.start,
                    background: `linear-gradient(180deg, ${s.color}cc 0%, ${s.color}88 100%)`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    borderRight: s.id !== "tertiary" ? "2px solid #1a2a4a" : "none",
                    transition: "opacity 0.3s",
                    opacity: jobResult ? (jobResult.dominant === s.id ? 1 : 0.3) : 1,
                  }}>
                    <span style={{ fontSize: "16px", fontWeight: 900, color: "#fff", textShadow: "0 1px 4px rgba(0,0,0,0.5)" }}>
                      {s.id === "primary" ? "🏭" : s.id === "secondary" ? "🔧" : "💻"}
                    </span>
                  </div>
                ))}

                {/* Ball */}
                <div style={{
                  position: "absolute", top: "50%", left: `${jobBallPos * 100}%`,
                  transform: "translate(-50%, -50%)",
                  width: "28px", height: "28px", borderRadius: "50%",
                  background: "radial-gradient(circle at 40% 35%, #fff 0%, #e2e8f0 40%, #94a3b8 100%)",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.5), inset 0 -2px 4px rgba(0,0,0,0.2)",
                  border: "2px solid #fff",
                  transition: jobTimerRunning ? "left 0.05s linear" : "left 0.3s ease-out",
                  zIndex: 2,
                }} />
              </div>

              {/* Timer bar */}
              {!jobResult && (
                <div style={{ marginTop: "8px", height: "6px", background: "#1a2a4a", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ height: "100%", background: jobTimeLeft > 2 ? "#22c55e" : jobTimeLeft > 1 ? "#eab308" : "#ef4444", borderRadius: "3px", width: `${(jobTimeLeft / 5) * 100}%`, transition: "width 0.1s linear" }} />
                </div>
              )}
              {!jobResult && <div style={{ textAlign: "center", marginTop: "4px", fontSize: "20px", fontWeight: 900, color: jobTimeLeft > 2 ? "#22c55e" : jobTimeLeft > 1 ? "#eab308" : "#ef4444", fontFamily: "monospace", position: "relative" }}>
                {jobTimerRunning ? jobTimeLeft.toFixed(1) + "s" : "Ready"}
              </div>}
            </div>

            {/* Result display */}
            {jobResult && (
              <div style={{ background: "#0a0f1a", borderRadius: "12px", padding: "16px", border: "1px solid #1a2a4a", marginBottom: "16px", position: "relative" }}>
                <div style={{ textAlign: "center", marginBottom: "12px" }}>
                  <span style={{ fontSize: "14px", fontWeight: 800, color: jobBarSections.find(s => s.id === jobResult.dominant)?.color }}>
                    {jobResult.dominant === "primary" ? "🏭 Primary" : jobResult.dominant === "secondary" ? "🔧 Secondary" : "💻 Tertiary"} sector dominates at 60%
                  </span>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  {["primary", "secondary", "tertiary"].map(s => {
                    const section = jobBarSections.find(b => b.id === s);
                    const pct = jobResult.split[s];
                    const count = Math.round(demographics.adults * pct / 100);
                    return (
                      <div key={s} style={{ flex: 1, padding: "10px", borderRadius: "8px", background: `${section.color}15`, border: `1px solid ${section.color}40`, textAlign: "center" }}>
                        <div style={{ fontSize: "10px", fontWeight: 700, color: section.color }}>{s === "primary" ? "🏭 Primary" : s === "secondary" ? "🔧 Secondary" : "💻 Tertiary"}</div>
                        <div style={{ fontSize: "24px", fontWeight: 900, color: section.color, fontFamily: "monospace" }}>{pct}%</div>
                        <div style={{ fontSize: "9px", color: "#94a3b8" }}>{count} workers</div>
                        <div style={{ fontSize: "8px", color: "#64748b", marginTop: "2px" }}>{s === "primary" ? "Farming, Mining" : s === "secondary" ? "Manufacturing" : "Services, Tech"}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Probability explanation */}
            {!jobResult && !jobTimerRunning && (
              <div style={{ background: "#1a2a4a40", borderRadius: "8px", padding: "8px 10px", marginBottom: "12px", fontSize: "9px", color: "#c084fc", fontFamily: "monospace", lineHeight: 1.5, position: "relative" }}>
                💡 Probability: Each section's width = its probability.<br/>
                {civics === "technologist"
                  ? "Technologist civic: P(Tertiary) = 0.50, P(Primary) = P(Secondary) = 0.25"
                  : "Equal distribution: P(Primary) = P(Secondary) = P(Tertiary) = 0.33"}
                <br/>The ball moves randomly — where it stops is weighted by section size.
              </div>
            )}

            <div style={{ display: "flex", gap: "8px", position: "relative" }}>
              {!jobTimerRunning && !jobResult && (
                <button onClick={() => { setJobTimerRunning(true); setJobTimeLeft(5); setJobBallPos(0.5); }} style={{ ...S.popupBtn, flex: 1, textAlign: "center", background: "linear-gradient(135deg, #eab308, #ca8a04)" }}>
                  🎲 Spin!
                </button>
              )}
              {jobResult && (
                <button onClick={() => { setJobResultLocked(true); setShowJobRandom(false); addNotification(`💼 Economy set: ${jobResult.dominant} sector dominant (${jobResult.split.primary}/${jobResult.split.secondary}/${jobResult.split.tertiary})`); }} style={{ ...S.popupBtn, flex: 1, textAlign: "center" }}>
                  Accept & Continue →
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pipe Calculation Challenge */}
      {showPipeCalc && pendingPipe && (
        <div style={S.popupOverlay}>
          <div style={{ ...S.popup, maxWidth: "520px", textAlign: "left" }}>
            <div style={S.popupGlow} />
            <div style={{ textAlign: "center", marginBottom: "16px", position: "relative" }}>
              <div style={{ fontSize: "48px", marginBottom: "4px" }}>{PIPE_SPECS[pendingPipe.type]?.icon}</div>
              <div style={{ ...S.popupBadge, background: "#22d3ee20", borderColor: "#22d3ee40", color: "#22d3ee" }}>PIPE CALCULATION</div>
            </div>

            <p style={{ fontSize: "13px", color: "#e2e8f0", lineHeight: 1.6, marginBottom: "16px", position: "relative" }}>
              Calculate the water flow through your {PIPE_SPECS[pendingPipe.type]?.label.toLowerCase()}.
            </p>

            {/* Given values */}
            <div style={{ background: "#0a0f1a", borderRadius: "10px", padding: "12px", marginBottom: "16px", border: "1px solid #1a2a4a", position: "relative" }}>
              <div style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px" }}>Given values</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", fontSize: "12px" }}>
                <div style={{ padding: "6px 8px", borderRadius: "6px", background: "#1a2a4a40" }}>
                  <div style={{ fontSize: "9px", color: "#64748b" }}>Start point</div>
                  <div style={{ fontWeight: 700, color: "#22d3ee", fontFamily: "monospace" }}>({pendingPipe.x1}, {pendingPipe.y1})</div>
                </div>
                <div style={{ padding: "6px 8px", borderRadius: "6px", background: "#1a2a4a40" }}>
                  <div style={{ fontSize: "9px", color: "#64748b" }}>End point</div>
                  <div style={{ fontWeight: 700, color: "#22d3ee", fontFamily: "monospace" }}>({pendingPipe.x2}, {pendingPipe.y2})</div>
                </div>
                <div style={{ padding: "6px 8px", borderRadius: "6px", background: "#1a2a4a40" }}>
                  <div style={{ fontSize: "9px", color: "#64748b" }}>Pipe radius (r)</div>
                  <div style={{ fontWeight: 700, color: "#facc15", fontFamily: "monospace" }}>{pendingPipe.radiusCm} cm = {pendingPipe.rMeters} m</div>
                </div>
                <div style={{ padding: "6px 8px", borderRadius: "6px", background: "#1a2a4a40" }}>
                  <div style={{ fontSize: "9px", color: "#64748b" }}>Time (T)</div>
                  <div style={{ fontWeight: 700, color: "#fb923c", fontFamily: "monospace" }}>{pendingPipe.timeSeconds} seconds</div>
                </div>
                <div style={{ padding: "6px 8px", borderRadius: "6px", background: "#1a2a4a40", gridColumn: "span 2" }}>
                  <div style={{ fontSize: "9px", color: "#64748b" }}>Grid scale</div>
                  <div style={{ fontWeight: 700, color: "#94a3b8", fontFamily: "monospace" }}>1 cell = {METERS_PER_CELL}m</div>
                </div>
              </div>
            </div>

            {/* Step progress */}
            <div style={{ display: "flex", gap: "4px", marginBottom: "16px", position: "relative" }}>
              {[{n:1,l:"Distance (h)"},{n:2,l:"Volume (V)"},{n:3,l:"Flow Rate (Q)"}].map(s => (
                <div key={s.n} style={{ flex: 1, padding: "6px", borderRadius: "6px", textAlign: "center", fontSize: "10px", fontWeight: 700,
                  background: pipeCalcStep === s.n ? "#22d3ee20" : pipeCalcStep > s.n ? "#4ade8020" : "#1a2a4a",
                  border: `1px solid ${pipeCalcStep === s.n ? "#22d3ee" : pipeCalcStep > s.n ? "#4ade80" : "#2a3a5e"}`,
                  color: pipeCalcStep === s.n ? "#22d3ee" : pipeCalcStep > s.n ? "#4ade80" : "#475569",
                }}>{pipeCalcStep > s.n ? "✓ " : ""}{s.l}</div>
              ))}
            </div>

            {/* Current step input */}
            <div style={{ marginBottom: "16px", position: "relative" }}>
              {pipeCalcStep === 1 && <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "#22d3ee", marginBottom: "4px" }}>Step 1: Calculate the pipe length (h) in metres</div>
                <div style={{ fontSize: "10px", color: "#94a3b8", marginBottom: "8px", fontFamily: "monospace" }}>h = √((x₂−x₁)² + (y₂−y₁)²) × {METERS_PER_CELL}</div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#22d3ee" }}>h =</span>
                  <input value={pipeCalcAnswer.h} onChange={e => setPipeCalcAnswer(p => ({ ...p, h: e.target.value }))} onKeyDown={e => e.key === "Enter" && checkPipeCalc()} placeholder="metres" style={{ flex: 1, padding: "10px 14px", borderRadius: "8px", border: "2px solid #1a2a4a", background: "#080f1e", color: "#fff", fontSize: "16px", fontWeight: 700, fontFamily: "monospace", textAlign: "center", outline: "none" }} />
                  <span style={{ fontSize: "12px", color: "#64748b" }}>m</span>
                </div>
              </div>}
              {pipeCalcStep === 2 && <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "#facc15", marginBottom: "4px" }}>Step 2: Calculate the volume (V) of the cylindrical pipe</div>
                <div style={{ fontSize: "10px", color: "#94a3b8", marginBottom: "4px", fontFamily: "monospace" }}>V = π × r² × h</div>
                <div style={{ fontSize: "10px", color: "#64748b", marginBottom: "8px" }}>r = {pendingPipe.rMeters}m, h = {pendingPipe.lengthM.toFixed(1)}m</div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#facc15" }}>V =</span>
                  <input value={pipeCalcAnswer.v} onChange={e => setPipeCalcAnswer(p => ({ ...p, v: e.target.value }))} onKeyDown={e => e.key === "Enter" && checkPipeCalc()} placeholder="m³" style={{ flex: 1, padding: "10px 14px", borderRadius: "8px", border: "2px solid #1a2a4a", background: "#080f1e", color: "#fff", fontSize: "16px", fontWeight: 700, fontFamily: "monospace", textAlign: "center", outline: "none" }} />
                  <span style={{ fontSize: "12px", color: "#64748b" }}>m³</span>
                </div>
              </div>}
              {pipeCalcStep === 3 && <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "#4ade80", marginBottom: "4px" }}>Step 3: Calculate the flow rate (Q)</div>
                <div style={{ fontSize: "10px", color: "#94a3b8", marginBottom: "4px", fontFamily: "monospace" }}>Q = V ÷ T</div>
                <div style={{ fontSize: "10px", color: "#64748b", marginBottom: "8px" }}>V = {pendingPipe.volumeM3.toFixed(2)} m³, T = {pendingPipe.timeSeconds}s</div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#4ade80" }}>Q =</span>
                  <input value={pipeCalcAnswer.q} onChange={e => setPipeCalcAnswer(p => ({ ...p, q: e.target.value }))} onKeyDown={e => e.key === "Enter" && checkPipeCalc()} placeholder="m³/s" style={{ flex: 1, padding: "10px 14px", borderRadius: "8px", border: "2px solid #1a2a4a", background: "#080f1e", color: "#fff", fontSize: "16px", fontWeight: 700, fontFamily: "monospace", textAlign: "center", outline: "none" }} />
                  <span style={{ fontSize: "12px", color: "#64748b" }}>m³/s</span>
                </div>
              </div>}
            </div>

            {/* Feedback */}
            {pipeCalcFeedback && (
              <div style={{ padding: "10px 14px", borderRadius: "8px", marginBottom: "12px", fontSize: "12px", fontWeight: 600, position: "relative",
                background: pipeCalcFeedback.type === "success" ? "#4ade8015" : "#ef444415",
                border: `1px solid ${pipeCalcFeedback.type === "success" ? "#4ade8040" : "#ef444440"}`,
                color: pipeCalcFeedback.type === "success" ? "#4ade80" : "#fca5a5",
              }}>{pipeCalcFeedback.msg}</div>
            )}

            {pipeAttempts > 0 && <div style={{ fontSize: "10px", color: "#ef4444", textAlign: "center", marginBottom: "8px", position: "relative" }}>Attempts: {pipeAttempts}</div>}

            <div style={{ display: "flex", gap: "8px", position: "relative" }}>
              <button onClick={checkPipeCalc} style={{ ...S.popupBtn, flex: 1, textAlign: "center", background: "linear-gradient(135deg, #22d3ee, #0891b2)" }}>✓ Submit Step {pipeCalcStep}</button>
              <button onClick={() => { setShowPipeCalc(false); setPendingPipe(null); setPipeDragStart(null); }} style={{ padding: "10px 16px", borderRadius: "10px", background: "#1a2a4a", border: "1px solid #2a3a5e", color: "#94a3b8", cursor: "pointer", fontWeight: 600, fontSize: "12px", fontFamily: "inherit" }}>Cancel</button>
            </div>

            {!calcMode && <div style={{ textAlign: "center", marginTop: "10px", fontSize: "9px", color: "#f59e0b", position: "relative" }}>✏️ Calculator is OFF — show your working!</div>}
            <div style={{ textAlign: "center", marginTop: "6px", fontSize: "9px", color: "#475569", position: "relative" }}>⚠ Each wrong answer costs 10% of your treasury</div>
          </div>
        </div>
      )}

      {/* Calculation Challenge */}
      {showCalcChallenge && !calcPassed && (
        <div style={S.popupOverlay}>
          <div style={{ ...S.popup, maxWidth: "500px", textAlign: "left" }}>
            <div style={S.popupGlow} />
            <div style={{ textAlign: "center", marginBottom: "16px", position: "relative" }}>
              <div style={{ fontSize: "48px", marginBottom: "4px" }}>🧮</div>
              <div style={{ ...S.popupBadge, background: "#3b82f620", borderColor: "#3b82f640", color: "#60a5fa" }}>CALCULATION CHALLENGE</div>
            </div>

            <p style={{ fontSize: "13px", color: "#e2e8f0", lineHeight: 1.6, marginBottom: "16px", position: "relative" }}>
              You've placed {energyCount} energy generators. Now calculate the <strong style={{ color: "#facc15" }}>total energy output</strong> and <strong style={{ color: "#4ade80" }}>total cost</strong> of all your generators.
            </p>

            {/* Generator breakdown (visible hint) */}
            <div style={{ background: "#0a0f1a", borderRadius: "10px", padding: "12px", marginBottom: "16px", border: "1px solid #1a2a4a", position: "relative" }}>
              <div style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px" }}>Your generators</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {generatorTotals.breakdown.map((g, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 8px", borderRadius: "6px", background: "#1a2a4a40", fontSize: "12px" }}>
                    <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{g.name}</span>
                    <div style={{ display: "flex", gap: "12px" }}>
                      <span style={{ color: "#22d3ee", fontFamily: "monospace", fontWeight: 700 }}>{g.power} MW</span>
                      <span style={{ color: "#fbbf24", fontFamily: "monospace", fontWeight: 700 }}>§{g.cost.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
              {!calcMode && <div style={{ marginTop: "8px", padding: "6px 8px", borderRadius: "6px", background: "#f59e0b15", border: "1px solid #f59e0b30", fontSize: "9px", color: "#f59e0b" }}>✏️ Calculator is OFF — work it out yourself!</div>}
            </div>

            {/* Input fields */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px", position: "relative" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: 700, color: "#22d3ee", display: "block", marginBottom: "4px" }}>⚡ Total Energy Output (MW)</label>
                <input
                  type="text"
                  value={calcAnswerEnergy}
                  onChange={e => setCalcAnswerEnergy(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && calcAnswerCost && checkCalcChallenge()}
                  placeholder="e.g. 960"
                  style={{ width: "100%", padding: "12px 16px", borderRadius: "10px", border: "2px solid #1a2a4a", background: "#080f1e", color: "#fff", fontSize: "18px", fontWeight: 700, fontFamily: "monospace", textAlign: "center", outline: "none" }}
                />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: 700, color: "#fbbf24", display: "block", marginBottom: "4px" }}>💰 Total Cost (§)</label>
                <input
                  type="text"
                  value={calcAnswerCost}
                  onChange={e => setCalcAnswerCost(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && calcAnswerEnergy && checkCalcChallenge()}
                  placeholder="e.g. 2350000"
                  style={{ width: "100%", padding: "12px 16px", borderRadius: "10px", border: "2px solid #1a2a4a", background: "#080f1e", color: "#fff", fontSize: "18px", fontWeight: 700, fontFamily: "monospace", textAlign: "center", outline: "none" }}
                />
              </div>
            </div>

            {/* Feedback */}
            {calcFeedback && (
              <div style={{
                padding: "10px 14px", borderRadius: "8px", marginBottom: "12px", fontSize: "12px", fontWeight: 600, lineHeight: 1.4, position: "relative",
                background: calcFeedback.type === "success" ? "#4ade8015" : "#ef444415",
                border: `1px solid ${calcFeedback.type === "success" ? "#4ade8040" : "#ef444440"}`,
                color: calcFeedback.type === "success" ? "#4ade80" : "#fca5a5",
              }}>
                {calcFeedback.msg}
              </div>
            )}

            {/* Attempts counter */}
            {calcAttempts > 0 && !calcPassed && (
              <div style={{ fontSize: "10px", color: "#ef4444", textAlign: "center", marginBottom: "8px", position: "relative" }}>
                Attempts: {calcAttempts} · Total penalties: §{Math.floor(coins * (1 - Math.pow(0.9, calcAttempts))).toLocaleString()} lost
              </div>
            )}

            {/* Submit */}
            <div style={{ display: "flex", gap: "8px", position: "relative" }}>
              <button
                onClick={checkCalcChallenge}
                disabled={!calcAnswerEnergy || !calcAnswerCost}
                style={{
                  ...S.popupBtn, flex: 1, textAlign: "center",
                  opacity: calcAnswerEnergy && calcAnswerCost ? 1 : 0.4,
                  cursor: calcAnswerEnergy && calcAnswerCost ? "pointer" : "not-allowed",
                }}
              >
                ✓ Submit Answer
              </button>
            </div>

            <div style={{ textAlign: "center", marginTop: "10px", fontSize: "9px", color: "#475569", position: "relative" }}>
              ⚠ Each wrong answer costs 10% of your treasury
            </div>
          </div>
        </div>
      )}

      {/* Task Popup */}
      {showTaskPopup && currentTask && (
        <div style={S.popupOverlay}>
          <div style={S.popup}>
            <div style={S.popupGlow} />
            <div style={S.popupIcon}>{taskComplete ? "🎉" : "📋"}</div>
            <div style={S.popupBadge}>{taskComplete ? "TASK COMPLETE" : "NEW TASK"}</div>
            <h2 style={S.popupTitle}>{taskComplete ? "Well done!" : currentTask.title}</h2>
            <p style={S.popupDesc}>{taskComplete ? `You built ${energyCount} energy generators! Your city now produces ${powerCap} MW.` : currentTask.desc}</p>
            {!taskComplete && (
              <div style={S.popupProgress}>
                <div style={S.popupProgressBar}>
                  <div style={{ ...S.popupProgressFill, width: `${Math.min(100, (energyCount / currentTask.target) * 100)}%` }} />
                </div>
                <span style={S.popupProgressText}>{energyCount} / {currentTask.target}</span>
              </div>
            )}
            {taskComplete && <div style={S.popupReward}>+§500,000 reward</div>}
            <button style={S.popupBtn} onClick={() => { setShowTaskPopup(false); if (!taskComplete) setBottomCategory("energy"); }}>
              {taskComplete ? "Continue Building →" : "Let's Go! ⚡"}
            </button>
          </div>
        </div>
      )}

      {/* Task tracker (small, top-right) */}
      {!showTaskPopup && currentTask && !taskComplete && (
        <div style={S.taskTracker} onClick={() => setShowTaskPopup(true)}>
          <span style={S.taskTrackerIcon}>⚡</span>
          <div>
            <div style={S.taskTrackerTitle}>{currentTask.title}</div>
            <div style={S.taskTrackerProgress}>{energyCount}/{currentTask.target} generators</div>
          </div>
        </div>
      )}

      {/* Notifications */}
      <div style={S.notifArea}>
        {notifications.map(n => (
          <div key={n.id} style={S.notif}>{n.msg}</div>
        ))}
      </div>

      {/* Building category dock */}
      <div style={S.bottomDock}>
        <div style={S.dockInner}>
          {[
            { id: "energy", label: "Energy", svg: <svg width="28" height="28" viewBox="0 0 32 32" fill="none"><path d="M8 6h16v4H8z" fill="#334155" rx="1"/><path d="M10 10v14" stroke="#94a3b8" strokeWidth="2"/><path d="M22 10v14" stroke="#94a3b8" strokeWidth="2"/><path d="M10 16h12" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round"/><path d="M10 20h12" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round"/><circle cx="10" cy="28" r="2" fill="#475569"/><circle cx="22" cy="28" r="2" fill="#475569"/></svg> },
            { id: "housing", label: "Housing", svg: <svg width="28" height="28" viewBox="0 0 32 32" fill="none"><path d="M4 16L16 5l12 11" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M7 14v13h18V14" fill="#1e3a5f" stroke="#60a5fa" strokeWidth="2"/><rect x="13" y="20" width="6" height="7" rx="1" fill="#3b82f6"/><rect x="10" y="16" width="4" height="4" rx="0.5" fill="#93c5fd" opacity="0.6"/><rect x="18" y="16" width="4" height="4" rx="0.5" fill="#93c5fd" opacity="0.6"/></svg> },
            { id: "utilities", label: "Utilities", svg: <svg width="28" height="28" viewBox="0 0 32 32" fill="none"><path d="M16 4C16 4 8 14 8 20a8 8 0 0 0 16 0C24 14 16 4 16 4z" fill="#0e7490" stroke="#22d3ee" strokeWidth="2"/><path d="M13 20c0 1.7 1.3 3 3 3s3-1.3 3-3" stroke="#a5f3fc" strokeWidth="1.5" strokeLinecap="round"/></svg> },
            { id: "education", label: "Education", svg: <svg width="28" height="28" viewBox="0 0 32 32" fill="none"><rect x="6" y="12" width="20" height="14" rx="2" fill="#3b1f7a" stroke="#c084fc" strokeWidth="2"/><path d="M4 12l12-6 12 6" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><rect x="14" y="18" width="4" height="8" rx="1" fill="#8b5cf6"/><rect x="9" y="15" width="3" height="3" rx="0.5" fill="#a78bfa" opacity="0.5"/><rect x="20" y="15" width="3" height="3" rx="0.5" fill="#a78bfa" opacity="0.5"/><rect x="14" y="4" width="4" height="4" rx="1" fill="#c084fc"/></svg> },
            { id: "maintenance", label: "Maintenance", svg: <svg width="28" height="28" viewBox="0 0 32 32" fill="none"><path d="M18.4 5.6a6 6 0 0 0-8.2 8.2L5 19l3 3 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5L19 16.2a6 6 0 0 0 8.2-8.2l-3.6 3.6-2.8-0.7-0.7-2.8z" fill="#44403c" stroke="#fb923c" strokeWidth="2" strokeLinejoin="round"/></svg> },
          ].map(cat => {
            const active = bottomCategory === cat.id;
            return (
              <button key={cat.id} onClick={() => { setBottomCategory(active ? null : cat.id); setSelectedGenerator(null); setPipeMode(null); setPipeDragStart(null); setSelectedHousing(null); }} style={{
                ...S.dockBtn,
                background: active ? "#1a2a4a" : "transparent",
                borderColor: active ? "#f59e0b" : "transparent",
                transform: active ? "translateY(-4px)" : "translateY(0)",
              }}>
                <div style={{ ...S.dockIcon, background: active ? "#f59e0b18" : "#ffffff08", borderColor: active ? "#f59e0b44" : "#ffffff10" }}>
                  {cat.svg}
                </div>
                <span style={{ ...S.dockLabel, color: active ? "#f59e0b" : "#64748b" }}>{cat.label}</span>
              </button>
            );
          })}
        </div>
        {/* Expanded panel (empty for now) */}
        {bottomCategory && (
          <div style={S.dockPanel}>
            <div style={S.dockPanelHeader}>
              <span style={S.dockPanelTitle}>
                {bottomCategory === "energy" && "⚡ Energy Generators"}
                {bottomCategory === "housing" && "🏠 Housing & Residential"}
                {bottomCategory === "utilities" && "💧 Utilities & Water"}
                {bottomCategory === "education" && "🏫 Education & Research"}
                {bottomCategory === "maintenance" && "🔧 Maintenance & Services"}
              </span>
              {bottomCategory === "energy" && <span style={{ fontSize: "10px", color: "#facc15", fontWeight: 700 }}>{energyCount} built · {powerCap} MW</span>}
              <button style={S.dockPanelClose} onClick={() => { setBottomCategory(null); setSelectedGenerator(null); }}>×</button>
            </div>
            <div style={S.dockPanelBody}>
              {bottomCategory === "energy" ? (
                <div style={{ width: "100%" }}>
                  <div style={{ display: "flex", gap: "6px", overflowX: "auto", padding: "4px 0" }}>
                    {Object.values(GENERATORS).map(gen => {
                      const sel = selectedGenerator === gen.id;
                      const unlocked = isGenUnlocked(gen.id);
                      const canAfford = coins >= gen.cost;
                      const usable = unlocked && canAfford;
                      return (
                        <button key={gen.id} onClick={() => unlocked ? setSelectedGenerator(sel ? null : gen.id) : setShowTechTree(true)} style={{
                          display: "flex", flexDirection: "column", alignItems: "center", gap: "3px",
                          padding: "8px 10px", borderRadius: "10px", minWidth: "100px", flexShrink: 0,
                          border: sel ? "2px solid #facc15" : unlocked ? "2px solid #1a2a4a" : "2px solid #ef444444",
                          background: sel ? "#facc1515" : !unlocked ? "#1a0a0a" : "#080f1e",
                          cursor: "pointer", opacity: unlocked ? 1 : 0.6, transition: "all 0.15s", position: "relative",
                        }}>
                          {!unlocked && <div style={{ position: "absolute", top: "4px", right: "4px", fontSize: "10px" }}>🔒</div>}
                          <div style={{ width: "36px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center", filter: unlocked ? "none" : "grayscale(0.8)" }}>{gen.svg}</div>
                          <span style={{ fontSize: "9px", fontWeight: 700, color: sel ? "#facc15" : unlocked ? "#e2e8f0" : "#666", textAlign: "center", lineHeight: 1.2 }}>{gen.name}</span>
                          <span style={{ fontSize: "9px", color: "#22d3ee", fontFamily: "monospace", fontWeight: 700 }}>{gen.power} MW</span>
                          <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                            <span style={{ fontSize: "8px", color: usable ? "#fbbf24" : !unlocked ? "#ef4444" : "#ef4444", fontFamily: "monospace" }}>§{gen.cost >= 1000000 ? (gen.cost / 1000000).toFixed(1) + "M" : (gen.cost / 1000) + "K"}</span>
                            <span style={{ fontSize: "8px", color: "#94a3b8" }}>{gen.radiusM}m</span>
                          </div>
                          {gen.co2 === 0 ? <span style={{ fontSize: "7px", color: "#4ade80" }}>🌿 Clean</span> : <span style={{ fontSize: "7px", color: "#f87171" }}>CO₂:{gen.co2}</span>}
                          {!unlocked && <span style={{ fontSize: "7px", color: "#ef4444", marginTop: "1px" }}>🔬 Research needed</span>}
                        </button>
                      );
                    })}
                  </div>
                  <button onClick={() => setShowTechTree(true)} style={{ marginTop: "8px", width: "100%", padding: "6px", borderRadius: "6px", border: "1px solid #c084fc40", background: "#c084fc15", color: "#c084fc", fontSize: "11px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>🔬 Open Tech Tree ({unlockedTechs.size}/{Object.keys(TECH_TREE).length} researched)</button>
                </div>
              ) : bottomCategory === "utilities" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%" }}>
                  <div style={{ fontSize: "10px", color: "#94a3b8", marginBottom: "4px" }}>Click a pipe type, then click a 🚰 water source on the map, then click the destination. You'll need to calculate the flow rate!</div>
                  {Object.entries(PIPE_SPECS).map(([id, spec]) => {
                    const sel = pipeMode === id;
                    return (
                      <button key={id} onClick={() => { setPipeMode(sel ? null : id); setPipeDragStart(null); setPipeDragEnd(null); setSelectedGenerator(null); }} style={{
                        display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", borderRadius: "10px", width: "100%",
                        border: sel ? `2px solid ${spec.color}` : "2px solid #1a2a4a",
                        background: sel ? `${spec.color}15` : "#080f1e",
                        cursor: "pointer", textAlign: "left", transition: "all 0.15s",
                      }}>
                        <span style={{ fontSize: "24px" }}>{spec.icon}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: "12px", fontWeight: 700, color: sel ? spec.color : "#e2e8f0" }}>{spec.label}</div>
                          <div style={{ fontSize: "9px", color: "#94a3b8", marginTop: "2px" }}>
                            r = {spec.radiusCm} cm · §{spec.costPerM}/m · T = {spec.timeSeconds}s
                          </div>
                        </div>
                        {sel && <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: spec.color, display: "flex", alignItems: "center", justifyContent: "center", color: "#000", fontWeight: 800, fontSize: "10px" }}>✓</div>}
                      </button>
                    );
                  })}
                  {placedPipes.length > 0 && <div style={{ borderTop: "1px solid #1a2a4a", paddingTop: "6px", marginTop: "4px" }}>
                    <div style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: "4px" }}>Placed pipes ({placedPipes.length})</div>
                    {placedPipes.map((p, i) => <div key={i} style={{ fontSize: "9px", color: "#94a3b8", padding: "2px 0" }}>
                      {PIPE_SPECS[p.type]?.icon} ({p.x1},{p.y1})→({p.x2},{p.y2}) · {Math.round(p.lengthM)}m · Q={p.flowRate.toFixed(4)} m³/s
                    </div>)}
                  </div>}
                  <div style={{ background: "#1a2a4a40", borderRadius: "6px", padding: "6px 8px", marginTop: "4px" }}>
                    <div style={{ fontSize: "8px", fontWeight: 700, color: "#64748b", marginBottom: "2px" }}>FORMULAS</div>
                    <div style={{ fontSize: "9px", color: "#c084fc", fontFamily: "monospace", lineHeight: 1.6 }}>
                      h = √((x₂−x₁)² + (y₂−y₁)²) × {METERS_PER_CELL}<br/>
                      V = π × r² × h<br/>
                      Q = V ÷ T
                    </div>
                  </div>
                </div>
              ) : bottomCategory === "housing" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%" }}>
                  <div style={{ fontSize: "10px", color: "#94a3b8", marginBottom: "4px" }}>Housing is <strong style={{ color: "#4ade80" }}>free to build</strong> but costs energy per turn. Must be placed within an energy generator's radius.</div>
                  {Object.values(HOUSING_TYPES).map(h => {
                    const sel = selectedHousing === h.id;
                    const canPower = energyBalance >= h.energyCost;
                    return (
                      <button key={h.id} onClick={() => { setSelectedHousing(sel ? null : h.id); setPipeMode(null); setSelectedGenerator(null); }} style={{
                        display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", borderRadius: "10px", width: "100%",
                        border: sel ? "2px solid #60a5fa" : "2px solid #1a2a4a",
                        background: sel ? "#60a5fa15" : "#080f1e",
                        cursor: "pointer", textAlign: "left", transition: "all 0.15s",
                        opacity: canPower ? 1 : 0.5,
                      }}>
                        <div style={{ width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center" }}>{h.svg}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: "12px", fontWeight: 700, color: sel ? "#60a5fa" : "#e2e8f0" }}>{h.name}</div>
                          <div style={{ fontSize: "9px", color: "#94a3b8", marginTop: "2px" }}>{h.desc}</div>
                          <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
                            <span style={{ fontSize: "9px", color: "#4ade80", fontWeight: 700 }}>FREE</span>
                            <span style={{ fontSize: "9px", color: "#facc15", fontFamily: "monospace" }}>⚡ {h.energyCost} kW/turn</span>
                            <span style={{ fontSize: "9px", color: "#60a5fa", fontFamily: "monospace" }}>👥 +{h.population}</span>
                          </div>
                        </div>
                        {sel && <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: "#60a5fa", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: "10px" }}>✓</div>}
                      </button>
                    );
                  })}
                  <div style={{ background: "#1a2a4a40", borderRadius: "6px", padding: "8px", marginTop: "4px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", marginBottom: "4px" }}>
                      <span style={{ color: "#64748b", fontWeight: 700 }}>Energy budget</span>
                      <span style={{ color: energyBalance > 0 ? "#4ade80" : "#ef4444", fontWeight: 700, fontFamily: "monospace" }}>{energyBalance} kW available</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9px" }}>
                      <span style={{ color: "#64748b" }}>Production: {powerCap} kW</span>
                      <span style={{ color: "#64748b" }}>Consumption: {energyConsumption} kW</span>
                    </div>
                  </div>
                  <div style={{ background: "#1a2a4a40", borderRadius: "6px", padding: "8px", marginTop: "6px" }}>
                    <div style={{ fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: "4px" }}>Demographics</div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", fontFamily: "monospace" }}>
                      <span style={{ color: "#60a5fa" }}>👤 {demographics.adults}</span>
                      <span style={{ color: "#4ade80" }}>👶 {demographics.children}</span>
                      <span style={{ color: "#fb923c" }}>👴 {demographics.elderly}</span>
                      <span style={{ color: "#e2e8f0", fontWeight: 700 }}>= {totalPop}</span>
                    </div>
                    <div style={{ marginTop: "4px", fontSize: "8px", color: "#94a3b8" }}>
                      🏠 Houses: ratio 5:4:1 · 🏢 Condos: ratio 8:1:1
                    </div>
                  </div>
                  <div style={{ fontSize: "9px", color: "#c084fc", fontStyle: "italic", marginTop: "6px" }}>💡 Use the distance formula to check if a location is within a generator's radius before placing housing.</div>
                </div>
              ) : (
                <span style={S.dockPanelEmpty}>Coming soon — buildings will appear here</span>
              )}
            </div>
            {bottomCategory === "energy" && selectedGenerator && (
              <div style={{ padding: "8px 16px 12px", borderTop: "1px solid #1a2a4a", fontSize: "11px", color: "#94a3b8", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>Click on the map to place <strong style={{ color: "#facc15" }}>{GENERATORS[selectedGenerator]?.name}</strong> · Radius: <strong style={{ color: "#22d3ee" }}>{GENERATORS[selectedGenerator]?.radiusM}m</strong></span>
                <span style={{ fontSize: "10px", color: "#64748b" }}>{GENERATORS[selectedGenerator]?.reliability}</span>
              </div>
            )}
            {bottomCategory === "utilities" && pipeMode && (
              <div style={{ padding: "8px 16px 12px", borderTop: "1px solid #1a2a4a", fontSize: "11px", color: "#94a3b8", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>{pipeDragStart ? <span>Start: <strong style={{ color: "#22d3ee" }}>({pipeDragStart.x}, {pipeDragStart.y})</strong> — click destination</span> : <span>Click a <strong style={{ color: "#22d3ee" }}>🚰 water source</strong> to begin</span>}</span>
                <span style={{ fontSize: "10px", color: "#64748b" }}>r = {PIPE_SPECS[pipeMode].radiusCm}cm · §{PIPE_SPECS[pipeMode].costPerM}/m</span>
              </div>
            )}
            {bottomCategory === "housing" && selectedHousing && (
              <div style={{ padding: "8px 16px 12px", borderTop: "1px solid #1a2a4a", fontSize: "11px", color: "#94a3b8", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>Place <strong style={{ color: "#60a5fa" }}>{HOUSING_TYPES[selectedHousing]?.name}</strong> within a ⚡ generator radius</span>
                <span style={{ fontSize: "10px", color: energyBalance >= HOUSING_TYPES[selectedHousing]?.energyCost ? "#4ade80" : "#ef4444" }}>{energyBalance} kW available</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Status bar */}
      <div style={S.statusBar}>
        <span style={S.bottomLabel}>{selectedHousing ? `🏠 Placing ${HOUSING_TYPES[selectedHousing]?.name} (⚡${HOUSING_TYPES[selectedHousing]?.energyCost} kW) — must be within generator radius` : pipeMode ? `🔧 ${PIPE_SPECS[pipeMode].label} mode${pipeDragStart ? ` — from (${pipeDragStart.x},${pipeDragStart.y})` : " — click water source"}` : tool === "build" && selectedBuilding ? `Place: ${BUILDINGS[selectedBuilding].name} (🪙${BUILDINGS[selectedBuilding].cost})` : tool === "zone" && selectedZone ? `Paint: ${selectedZone} zone` : tool === "road" ? "Click to place road" : tool === "demolish" ? "Click to demolish" : "Select tool from left panel"}</span>
        <span style={S.coordDisplay}>{hoverCell ? `(${hoverCell.x}, ${hoverCell.y}) · ${hoverCell.x * METERS_PER_CELL}m, ${hoverCell.y * METERS_PER_CELL}m` : ""}</span>
        <span style={S.zoomDisplay}>{METERS_PER_CELL}m/cell · Zoom: {(camera.zoom * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}

const S = {
  app: { width: "100%", height: "100vh", display: "flex", flexDirection: "column", fontFamily: "'Segoe UI', -apple-system, sans-serif", overflow: "hidden", color: "#e2e8f0" },
  topHud: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 16px", background: "#0a0f1aee", borderBottom: "1px solid #1a2a4a", zIndex: 20, flexWrap: "wrap", gap: "8px" },
  hudLeft: { display: "flex", alignItems: "center", gap: "12px" },
  cityLabel: { fontSize: "15px", fontWeight: 800, color: "#fff" },
  climateLabel: { fontSize: "10px", color: "#64748b", fontWeight: 600 },
  hudStats: { display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" },
  resourceBox: { display: "flex", alignItems: "center", gap: "6px", padding: "4px 10px", borderRadius: "8px", background: "#ffffff08", border: "1px solid #ffffff10" },
  resourceIcon: { display: "flex", alignItems: "center", justifyContent: "center", width: "24px", height: "24px", borderRadius: "6px", background: "#ffffff0a", flexShrink: 0 },
  resourceInfo: { display: "flex", flexDirection: "column", gap: "0px", minWidth: 0 },
  resourceLabel: { fontSize: "8px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px", lineHeight: 1 },
  resourceVal: { fontSize: "13px", fontWeight: 800, fontFamily: "monospace", lineHeight: 1.2 },
  satisfactionBar: { width: "48px", height: "4px", background: "#1a2a40", borderRadius: "2px", overflow: "hidden" },
  satisfactionFill: { height: "100%", borderRadius: "2px", transition: "width 0.5s, background 0.5s" },
  hudStat: { display: "flex", alignItems: "center", gap: "4px", fontSize: "12px" },
  hudStatVal: { fontWeight: 700, fontFamily: "monospace", fontSize: "13px", color: "#e2e8f0" },
  hudRight: { display: "flex", alignItems: "center", gap: "8px" },
  speedControls: { display: "flex", gap: "2px" },
  speedBtn: { padding: "2px 8px", borderRadius: "4px", border: "1px solid #2a3a5e", cursor: "pointer", fontSize: "8px", fontFamily: "inherit" },
  mainArea: { display: "flex", flex: 1, overflow: "hidden" },
  toolbar: { width: "56px", background: "#0a0f1aee", borderRight: "1px solid #1a2a4a", display: "flex", flexDirection: "column", padding: "6px 4px", gap: "2px", zIndex: 10 },
  toolBtn: { display: "flex", flexDirection: "column", alignItems: "center", gap: "1px", padding: "6px 4px", borderRadius: "6px", border: "2px solid", cursor: "pointer", background: "none", transition: "all 0.15s" },
  toolLabel: { fontSize: "7px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.3px" },
  viewport: { flex: 1, overflow: "hidden", position: "relative", cursor: "grab" },
  rightPanel: { width: "200px", background: "#0a0f1aee", borderLeft: "1px solid #1a2a4a", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0", zIndex: 10 },
  subPanel: { padding: "10px", borderBottom: "1px solid #1a2a4a" },
  subTitle: { fontSize: "12px", fontWeight: 800, color: "#f59e0b", marginBottom: "8px" },
  sectionLabel: { fontSize: "9px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "1px", margin: "6px 0 4px", padding: "0 2px" },
  buildGrid: { display: "flex", flexDirection: "column", gap: "3px" },
  buildItem: { display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", borderRadius: "6px", border: "1px solid", cursor: "pointer", background: "none", textAlign: "left", transition: "all 0.15s" },
  buildName: { fontSize: "11px", fontWeight: 600, color: "#e2e8f0", flex: 1 },
  buildCost: { fontSize: "9px", color: "#fbbf24", fontWeight: 700, fontFamily: "monospace" },
  zoneBtn: { display: "flex", alignItems: "center", gap: "8px", padding: "8px 10px", borderRadius: "6px", border: "2px solid", cursor: "pointer", background: "none", width: "100%", marginBottom: "4px", transition: "all 0.15s" },
  zoneName: { fontSize: "12px", fontWeight: 600, color: "#e2e8f0" },
  zoneHint: { fontSize: "9px", color: "#64748b", marginTop: "6px" },
  roadInfo: { display: "flex", flexDirection: "column", gap: "6px" },
  roadCost: { fontSize: "13px", fontWeight: 700, color: "#fbbf24" },
  roadHint: { fontSize: "10px", color: "#94a3b8", lineHeight: 1.4 },
  infoGrid: { display: "flex", flexDirection: "column", gap: "4px" },
  infoRow: { display: "flex", justifyContent: "space-between", fontSize: "11px" },
  infoLabel: { color: "#64748b", fontWeight: 600 },
  infoVal: { color: "#e2e8f0", fontWeight: 700, fontFamily: "monospace" },
  minimapWrap: { padding: "10px", borderTop: "1px solid #1a2a4a", marginTop: "auto" },
  minimapTitle: { fontSize: "9px", fontWeight: 700, color: "#64748b", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "1px" },
  minimap: { border: "1px solid #2a3a5e", borderRadius: "4px", overflow: "hidden", lineHeight: 0 },
  notifArea: { position: "fixed", bottom: "40px", left: "72px", zIndex: 30, display: "flex", flexDirection: "column", gap: "4px" },
  notif: { padding: "6px 14px", borderRadius: "6px", background: "#0a0f1aee", border: "1px solid #2a3a5e", color: "#fbbf24", fontSize: "11px", fontWeight: 600, animation: "fadeIn 0.2s" },
  bottomDock: { background: "#0a0f1aee", borderTop: "1px solid #1a2a4a", zIndex: 20, position: "relative" },
  dockInner: { display: "flex", justifyContent: "center", gap: "4px", padding: "6px 16px" },
  dockBtn: { display: "flex", flexDirection: "column", alignItems: "center", gap: "3px", padding: "6px 14px", borderRadius: "10px", border: "2px solid", cursor: "pointer", background: "none", transition: "all 0.2s", minWidth: "64px" },
  dockIcon: { width: "44px", height: "44px", borderRadius: "10px", border: "1px solid", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" },
  dockLabel: { fontSize: "9px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px", transition: "color 0.2s" },
  dockPanel: { position: "absolute", bottom: "100%", left: "50%", transform: "translateX(-50%)", width: "400px", maxWidth: "90vw", background: "#0d1520", border: "1px solid #1a2a4a", borderRadius: "12px 12px 0 0", boxShadow: "0 -8px 32px rgba(0,0,0,0.4)", overflow: "hidden" },
  dockPanelHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 16px", borderBottom: "1px solid #1a2a4a" },
  dockPanelTitle: { fontSize: "13px", fontWeight: 800, color: "#f59e0b" },
  dockPanelClose: { background: "none", border: "none", color: "#64748b", fontSize: "18px", cursor: "pointer", padding: "0 4px" },
  dockPanelBody: { padding: "20px 16px", minHeight: "80px", display: "flex", alignItems: "center", justifyContent: "center" },
  dockPanelEmpty: { fontSize: "12px", color: "#475569", fontStyle: "italic" },
  statusBar: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "3px 16px", background: "#080c16", borderTop: "1px solid #0f1a2a", zIndex: 20 },
  popupOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" },
  popup: { background: "#0d1520", border: "1px solid #1a2a4a", borderRadius: "20px", padding: "32px 40px", maxWidth: "420px", width: "90%", textAlign: "center", position: "relative", overflow: "hidden" },
  popupGlow: { position: "absolute", top: "-50%", left: "-50%", width: "200%", height: "200%", background: "radial-gradient(circle at center, #f59e0b10 0%, transparent 60%)", pointerEvents: "none" },
  popupIcon: { fontSize: "56px", marginBottom: "8px", position: "relative" },
  popupBadge: { display: "inline-block", padding: "3px 14px", borderRadius: "6px", background: "#f59e0b20", border: "1px solid #f59e0b40", color: "#f59e0b", fontSize: "10px", fontWeight: 800, letterSpacing: "2px", marginBottom: "12px", position: "relative" },
  popupTitle: { fontSize: "24px", fontWeight: 900, color: "#fff", margin: "0 0 8px", position: "relative" },
  popupDesc: { fontSize: "13px", color: "#94a3b8", lineHeight: 1.6, margin: "0 0 20px", position: "relative" },
  popupProgress: { display: "flex", alignItems: "center", gap: "10px", justifyContent: "center", marginBottom: "20px", position: "relative" },
  popupProgressBar: { width: "160px", height: "8px", background: "#1a2a4a", borderRadius: "4px", overflow: "hidden" },
  popupProgressFill: { height: "100%", background: "linear-gradient(90deg, #f59e0b, #facc15)", borderRadius: "4px", transition: "width 0.5s" },
  popupProgressText: { fontSize: "13px", fontWeight: 800, color: "#facc15", fontFamily: "monospace" },
  popupReward: { fontSize: "18px", fontWeight: 800, color: "#4ade80", marginBottom: "16px", position: "relative" },
  popupBtn: { padding: "14px 40px", borderRadius: "12px", background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#000", border: "none", cursor: "pointer", fontWeight: 800, fontSize: "15px", fontFamily: "inherit", position: "relative", boxShadow: "0 4px 20px rgba(245,158,11,0.3)", transition: "transform 0.15s" },
  taskTracker: { position: "fixed", top: "56px", right: "216px", zIndex: 25, display: "flex", alignItems: "center", gap: "8px", padding: "8px 14px", borderRadius: "10px", background: "#0d1520ee", border: "1px solid #f59e0b40", cursor: "pointer", transition: "transform 0.15s" },
  taskTrackerIcon: { fontSize: "18px" },
  taskTrackerTitle: { fontSize: "11px", fontWeight: 700, color: "#f59e0b" },
  taskTrackerProgress: { fontSize: "10px", color: "#94a3b8", fontFamily: "monospace" },
  bottomLabel: { fontSize: "10px", color: "#94a3b8", fontWeight: 600 },
  coordDisplay: { fontSize: "11px", color: "#f59e0b", fontFamily: "monospace", fontWeight: 700 },
  zoomDisplay: { fontSize: "10px", color: "#64748b" },
};
