import React, { useState, useEffect, useRef } from 'react';
import { Dumbbell, Flame, Target, TrendingUp, Calendar, Clock, Award, ChevronRight, ChevronLeft, Play, Info, X, CheckCircle2, BarChart3, Zap, Heart, Brain, BookOpen, User, ArrowLeft, Camera, AlertCircle, Video, RotateCcw, Pause, SkipForward, Plus, Minus, Save, Trash2, History, Send, MessageSquare, Sparkles, Key, ExternalLink, Loader } from 'lucide-react';

export default function FitScience() {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [completedWorkouts, setCompletedWorkouts] = useState({});
  const [currentDay, setCurrentDay] = useState(0);
  const [levelFilter, setLevelFilter] = useState('all');
  const [whyExplanation, setWhyExplanation] = useState(null);
  
  // 🆕 Workout Mode states
  const [activeWorkout, setActiveWorkout] = useState(null); // { programId, dayIdx, exerciseIdx, setIdx, startTime }
  const [workoutLog, setWorkoutLog] = useState({}); // { exerciseId: [{ weight, reps, completed }] }
  const [restTimer, setRestTimer] = useState({ active: false, remaining: 0, total: 0 });
  const [workoutHistory, setWorkoutHistory] = useState([]); // shranjeni treningi
  
  // 🤖 AI Chat state
  const [apiKey, setApiKey] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);
  
  // Naloži API key iz localStorage
  useEffect(() => {
    try {
      const savedKey = localStorage.getItem('fitscience_api_key');
      if (savedKey) setApiKey(savedKey);
      
      const savedChat = localStorage.getItem('fitscience_chat');
      if (savedChat) setChatMessages(JSON.parse(savedChat));
    } catch (e) {
      console.error('AI Chat load error:', e);
    }
  }, []);
  
  // Shrani chat zgodovino
  useEffect(() => {
    try {
      // Shranimo samo zadnjih 50 sporočil, da localStorage ne preseže limit
      const toSave = chatMessages.slice(-50);
      localStorage.setItem('fitscience_chat', JSON.stringify(toSave));
    } catch (e) {
      console.error('Chat save error:', e);
    }
  }, [chatMessages]);
  
  // 💾 localStorage - naloži ob zagonu
  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem('fitscience_history');
      if (savedHistory) setWorkoutHistory(JSON.parse(savedHistory));
      
      const savedCompleted = localStorage.getItem('fitscience_completed');
      if (savedCompleted) setCompletedWorkouts(JSON.parse(savedCompleted));
    } catch (e) {
      console.error('localStorage load error:', e);
    }
  }, []);
  
  // 💾 localStorage - shrani ob spremembi history
  useEffect(() => {
    try {
      localStorage.setItem('fitscience_history', JSON.stringify(workoutHistory));
    } catch (e) {
      console.error('localStorage save error:', e);
    }
  }, [workoutHistory]);
  
  useEffect(() => {
    try {
      localStorage.setItem('fitscience_completed', JSON.stringify(completedWorkouts));
    } catch (e) {
      console.error('localStorage save error:', e);
    }
  }, [completedWorkouts]);
  
  // ⏱️ Rest Timer logika
  useEffect(() => {
    if (!restTimer.active || restTimer.remaining <= 0) return;
    const interval = setInterval(() => {
      setRestTimer(prev => {
        if (prev.remaining <= 1) {
          // Timer končan - zvočno opozorilo
          try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            oscillator.frequency.value = 800;
            gainNode.gain.value = 0.3;
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.3);
            // Vibration
            if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          } catch (e) {}
          return { active: false, remaining: 0, total: 0 };
        }
        return { ...prev, remaining: prev.remaining - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [restTimer.active, restTimer.remaining]);
  
  // Pretvori "90 sek" / "2 min" / "3-4 min" v sekunde
  const parseRestTime = (restStr) => {
    if (!restStr) return 90;
    const str = String(restStr).toLowerCase();
    if (str.includes('brez')) return 0;
    if (str.includes('min')) {
      const match = str.match(/(\d+)/);
      return match ? parseInt(match[1]) * 60 : 120;
    }
    if (str.includes('sek')) {
      const match = str.match(/(\d+)/);
      return match ? parseInt(match[1]) : 90;
    }
    return 90;
  };
  
  const startRestTimer = (restStr) => {
    const seconds = parseRestTime(restStr);
    if (seconds > 0) {
      setRestTimer({ active: true, remaining: seconds, total: seconds });
    }
  };
  
  const skipRestTimer = () => {
    setRestTimer({ active: false, remaining: 0, total: 0 });
  };
  
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Why Mode - znanstvene razlage za parametre treninga
  const getWhyExplanation = (type, value, exercise) => {
    const explanations = {
      sets: {
        title: '🎯 Zakaj točno toliko serij?',
        author: 'Dr. Mike Israetel, Renaissance Periodization',
        content: getSetsExplanation(value),
        research: 'Schoenfeld et al. (2017) - "Dose-response relationship between weekly resistance training volume and increases in muscle mass"'
      },
      reps: {
        title: '🔢 Zakaj točno toliko ponovitev?',
        author: 'Dr. Brad Schoenfeld, CUNY',
        content: getRepsExplanation(value),
        research: 'Schoenfeld et al. (2017) - "Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training"'
      },
      rest: {
        title: '⏱️ Zakaj točno tak počitek?',
        author: 'Dr. Brad Schoenfeld',
        content: getRestExplanation(value),
        research: 'Schoenfeld et al. (2016) - "Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy"'
      },
      rpe: {
        title: '💪 Kaj je RPE in zakaj je pomemben?',
        author: 'Mike Tuchscherer, Reactive Training',
        content: getRPEExplanation(value),
        research: 'Helms et al. (2018) - "RPE-Based Training Recommendations"'
      }
    };
    return explanations[type];
  };

  const getSetsExplanation = (sets) => {
    const num = parseInt(sets);
    if (num <= 2) return 'Z 1-2 serijama trenirаš po načelu "minimalno učinkovitega odmerka" (MED). Idealno za začetnike ali pri visokem stresu, ker ohranja moč brez utrujanja.';
    if (num === 3) return '3 serije so "zlati standard" v fitnesu. Več kot 50 let raziskav (Berger 1962, Schoenfeld 2017) kaže, da je 3 serije optimalno razmerje med učinkom in utrujenostjo.';
    if (num === 4) return '4 serije so v naprednem območju (MAV - Maximum Adaptive Volume). Po Israetelu prinese 15-20% več hipertrofije kot 3 serije, vendar zahteva več regeneracije.';
    if (num >= 5) return `${num} serij je v zgornjem območju (MRV - Maximum Recoverable Volume). Po Schoenfeldu (2017) volumen preko 10 serij/teden na mišico povzroča dodatno rast, vendar samo, če lahko regeneriraš.`;
    return 'Optimalno število serij za hipertrofijo.';
  };

  const getRepsExplanation = (reps) => {
    const repStr = String(reps);
    if (repStr.includes('3') || repStr.includes('5')) return '3-5 ponovitev je v območju MAKSIMALNE MOČI. Trenira živčni sistem (CŽS) za rekrutiranje motoričnih enot. Idealno za powerlifting, manj za hipertrofijo. Helms et al. (2018) priporoča 3-6 ponovitev za moč.';
    if (repStr.includes('6') || repStr.includes('8')) return '6-8 ponovitev je v "Strength-Hypertrophy" območju. Najboljši kompromis med močjo in maso. Po Schoenfeldu (2014) ta razpon prinese tako mišično rast kot tudi prirast moči.';
    if (repStr.includes('10') || repStr.includes('12')) return '8-12 ponovitev je KLASIČNO HIPERTROFIČNO območje. Aktivira tip II vlakna in maksimira mišično rast. Po meta-analizi Schoenfelda (2017) je to optimalna cona za rast mišic.';
    if (repStr.includes('15') || repStr.includes('20')) return '12-20+ ponovitev je v območju MIŠIČNE VZDRŽLJIVOSTI. Aktivira tip I vlakna in povzroča metabolični stres. Idealno za zaključek treninga ("burnout" serije).';
    if (repStr.includes('sek')) return 'Izometrične vaje (čas pod napetostjo) trenirajo stabilizacijo. Po McGill-u (2017) je 8-10 sekundni hold optimalen za core endurance brez kompresije hrbtenice.';
    return 'Optimalno število ponovitev za ta cilj treninga.';
  };

  const getRestExplanation = (rest) => {
    const restStr = String(rest);
    if (restStr.includes('60 sek') || restStr.includes('1 min')) return '60-90 sekund počitka je idealno za HIPERTROFIJO. Ohranja metabolični stres in pump. Po Schoenfeldu (2016) krajši počitki = boljše za rast mišic.';
    if (restStr.includes('90 sek')) return '90 sekund je "sweet spot" za hipertrofijo. Dovolj časa za delno regeneracijo, hkrati ohranja metabolični stres. Najpogosteje uporabljen čas v znanstvenih študijah.';
    if (restStr.includes('2 min')) return '2 minuti počitka omogočajo skoraj polno regeneracijo CŽS. Idealno za sestavljene vaje s srednjo intenziteto. Razmerje moč : hipertrofija.';
    if (restStr.includes('3') && restStr.includes('min')) return '3 minute so MINIMUM za maksimalno moč. Po Schoenfeldu (2016) krajši počitki pri težkih dvigov vodijo v 7% manjši prirast moči. CŽS rabi 3+ minute.';
    if (restStr.includes('4') || restStr.includes('5 min')) return '4-5 minut počitka je za POWERLIFTING serije (1-3 ponovitev pri >85% 1RM). Omogoča popolno regeneracijo fosfokreatinskih zalog (Sahlin 1979).';
    if (restStr.includes('Brez')) return 'Brez počitka ali "rest-pause" tehnike intenzivirajo metabolični stres. Uporabljajo se za "burnout" serije ali HIIT.';
    return 'Počitek je prilagojen tipu vaje in ciljem treninga.';
  };

  const getRPEExplanation = (rpe) => {
    const rpeStr = String(rpe);
    if (rpeStr.includes('5') || rpeStr.includes('6')) return 'RPE 5-6 = aktivno regeneracijska intenziteta. Imaš še 4-5 ponovitev v rezervi. Idealno za ogrevanje, mobility ali deload tedne.';
    if (rpeStr.includes('7')) return 'RPE 7 = lahko bi naredil še 3 ponovitve. Idealno za začetnike in tehnično učenje. Ohranja kvaliteto izvedbe.';
    if (rpeStr.includes('8')) return 'RPE 8 = lahko bi naredil še 2 ponovitvi. ZLATI STANDARD za hipertrofijo. Po Helms et al. (2018) prinese 90% učinka z manj poškodbami in utrujenosti od RPE 9-10.';
    if (rpeStr.includes('9')) return 'RPE 9 = lahko bi naredil še 1 ponovitev. Visoka intenziteta za napredne. Aktivira maksimalne motorične enote, vendar zahteva več regeneracije.';
    if (rpeStr.includes('10')) return 'RPE 10 = MAKSIMUM, ne moreš več. Uporabi REDKO (zadnja serija, max test). Pretirano povzroča prekomerno utrujenost in stagnacijo (Pareja-Blanco 2017).';
    if (rpeStr.includes('Mobility') || rpeStr.includes('Razteg')) return 'Mobility/raztegovanje ni ocenjeno z RPE. Cilj je gibljivost, ne mišična utrujenost. Drži pozicijo do meje raztega, ne do bolečine.';
    return 'RPE (Rate of Perceived Exertion) je subjektivna lestvica napora od 1-10. Razvil jo je Mike Tuchscherer leta 2008 za prilagajanje teže glede na dnevno formo.';
  };

  // Znanstveno utemeljeni programi
  const programs = {
    ppl: {
      id: 'ppl',
      name: 'Push / Pull / Legs',
      author: 'Po načelih Jeff Nipparda & Mike Israetela',
      level: 'Srednje napredno',
      duration: '6 dni / teden',
      goal: 'Hipertrofija mišic',
      science: 'Program temelji na raziskavah o optimalnem volumnu treninga (10-20 serij na mišično skupino tedensko) in pogostosti treninga 2x tedensko, kar dokazano maksimira rast mišic (Schoenfeld et al., 2016).',
      color: 'from-orange-500 to-red-600',
      icon: '💪',
      days: [
        {
          name: 'Push #1 (Prsi fokus)',
          exercises: [
            { id: 'bench', name: 'Klop s palico', sets: 4, reps: '6-8', rest: '3-4 min', rpe: 'RPE 8' },
            { id: 'incline-db', name: 'Vlek z ročkami na klopi pod kotom', sets: 3, reps: '8-10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk s palico', sets: 3, reps: '6-8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'lateral', name: 'Stranski dvigi z ročkami', sets: 4, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'tricep-push', name: 'Triceps potisk na škripcu', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'overhead-tri', name: 'Triceps razteg nad glavo', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Pull #1 (Hrbet širina)',
          exercises: [
            { id: 'pullup', name: 'Zgibi (širok prijem)', sets: 4, reps: '6-10', rest: '3 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico v predklonu', sets: 4, reps: '6-8', rest: '3 min', rpe: 'RPE 8' },
            { id: 'lat-pull', name: 'Vlek na škripcu (širok)', sets: 3, reps: '10-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'face-pull', name: 'Face Pull', sets: 4, reps: '15-20', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'curl', name: 'Biceps z ročkami', sets: 3, reps: '8-10', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'hammer', name: 'Hammer curl', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Legs #1 (Kvadriceps fokus)',
          exercises: [
            { id: 'squat', name: 'Počep s palico (zadaj)', sets: 4, reps: '5-7', rest: '4 min', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 3, reps: '8-10', rest: '3 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 3, reps: '8-10', rest: '3 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 3, reps: '10-12', rest: '2 min', rpe: 'RPE 9' },
            { id: 'leg-ext', name: 'Iztegovanje nog sede', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste', sets: 4, reps: '10-15', rest: '90 sek', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    upperLower: {
      id: 'upperLower',
      name: 'Upper / Lower Split',
      author: 'Po načelih Brad Schoenfelda',
      level: 'Začetnik / Srednje',
      duration: '4 dni / teden',
      goal: 'Moč in mišična masa',
      science: 'Frekvenca 2x tedensko na mišično skupino je optimalna za začetnike in srednje napredne (Schoenfeld, Ogborn & Krieger, 2016). Idealno razmerje med volumnom in regeneracijo.',
      color: 'from-blue-500 to-cyan-600',
      icon: '🏋️',
      days: [
        {
          name: 'Upper #1',
          exercises: [
            { id: 'bench', name: 'Klop s palico', sets: 4, reps: '6-8', rest: '3 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico', sets: 4, reps: '6-8', rest: '3 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk', sets: 3, reps: '8-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi', sets: 3, reps: '6-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps z ročkami', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'tricep-push', name: 'Triceps potisk', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Lower #1',
          exercises: [
            { id: 'squat', name: 'Počep s palico', sets: 4, reps: '6-8', rest: '4 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 3, reps: '8-10', rest: '3 min', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 3, reps: '10-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 3, reps: '10-12', rest: '2 min', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste', sets: 4, reps: '10-15', rest: '90 sek', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    fullBody: {
      id: 'fullBody',
      name: 'Full Body Strength',
      author: 'Po načelih Andy Galpina',
      level: 'Začetnik',
      duration: '3 dni / teden',
      goal: 'Splošna moč in fitnes',
      science: 'Za začetnike je full-body trening 3x tedensko optimalen, ker zagotavlja visoko frekvenco vadbe in učenje gibalnih vzorcev (Galpin et al., 2021).',
      color: 'from-emerald-500 to-teal-600',
      icon: '🔥',
      days: [
        {
          name: 'Day A',
          exercises: [
            { id: 'squat', name: 'Počep s palico', sets: 3, reps: '5', rest: '3 min', rpe: 'RPE 7' },
            { id: 'bench', name: 'Klop s palico', sets: 3, reps: '5', rest: '3 min', rpe: 'RPE 7' },
            { id: 'row', name: 'Vlek s palico', sets: 3, reps: '8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'plank', name: 'Plank', sets: 3, reps: '30-60 sek', rest: '90 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Day B',
          exercises: [
            { id: 'deadlift', name: 'Mrtvi dvig', sets: 3, reps: '5', rest: '3 min', rpe: 'RPE 7' },
            { id: 'ohp', name: 'Ramenski potisk', sets: 3, reps: '5', rest: '3 min', rpe: 'RPE 7' },
            { id: 'pullup', name: 'Zgibi (ali asistirani)', sets: 3, reps: '5-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'plank', name: 'Plank', sets: 3, reps: '30-60 sek', rest: '90 sek', rpe: 'RPE 8' }
          ]
        }
      ]
    },
    arnoldSplit: {
      id: 'arnoldSplit',
      name: 'Arnold Split',
      author: 'Po programu Arnolda Schwarzeneggerja',
      level: 'Srednje napredno',
      duration: '6 dni / teden',
      goal: 'Maksimalna hipertrofija',
      science: 'Klasični split, ki ga je Arnold uporabljal za pripravo na Mr. Olympia. Visoka frekvenca (2x/teden) z velikim volumnom omogoča izjemno mišično rast. Schoenfeld (2019) potrjuje superiornost frekvence 2x/teden nad 1x/teden.',
      color: 'from-amber-500 to-yellow-600',
      icon: '🏆',
      days: [
        {
          name: 'Pon: Prsi & Hrbet',
          exercises: [
            { id: 'bench', name: 'Klop s palico', sets: 5, reps: '6-10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi (širok prijem)', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'lat-pull', name: 'Vlek na škripcu', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Tor: Ramena & Roke',
          exercises: [
            { id: 'ohp', name: 'Ramenski potisk s palico', sets: 5, reps: '6-10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'lateral', name: 'Stranski dvigi z ročkami', sets: 5, reps: '10-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'curl', name: 'Biceps z ročkami', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'hammer', name: 'Hammer curl', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'tricep-push', name: 'Triceps potisk na škripcu', sets: 4, reps: '10-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'overhead-tri', name: 'Triceps razteg nad glavo', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sre: Noge',
          exercises: [
            { id: 'squat', name: 'Počep s palico', sets: 5, reps: '6-10', rest: '3 min', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 4, reps: '10-15', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 4, reps: '8-12', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'leg-ext', name: 'Iztegovanje nog sede', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste', sets: 5, reps: '12-20', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Čet: Prsi & Hrbet',
          exercises: [
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom (težko)', sets: 5, reps: '6-8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'bench', name: 'Klop s palico', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico (težko)', sets: 5, reps: '6-8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'face-pull', name: 'Face Pull', sets: 4, reps: '15-20', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Pet: Ramena & Roke',
          exercises: [
            { id: 'lateral', name: 'Stranski dvigi (težko)', sets: 5, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'ohp', name: 'Ramenski potisk', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'face-pull', name: 'Face Pull', sets: 4, reps: '15-20', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'hammer', name: 'Hammer curl', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps z ročkami', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'overhead-tri', name: 'Triceps razteg nad glavo', sets: 4, reps: '10-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Triceps potisk', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sob: Noge',
          exercises: [
            { id: 'rdl', name: 'Rumunski mrtvi dvig (težko)', sets: 5, reps: '6-8', rest: '3 min', rpe: 'RPE 8' },
            { id: 'squat', name: 'Počep s palico', sets: 4, reps: '8-12', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 4, reps: '10-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 3, reps: '12-15', rest: '2 min', rpe: 'RPE 8' },
            { id: 'leg-ext', name: 'Iztegovanje nog', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste', sets: 5, reps: '15-20', rest: '90 sek', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    broSplit: {
      id: 'broSplit',
      name: 'Bro Split (5-dnevni)',
      author: 'Klasični Bodybuilding split',
      level: 'Srednje napredno',
      duration: '5 dni / teden',
      goal: 'Hipertrofija - ena mišica/dan',
      science: 'Klasični split z eno mišično skupino na dan. Idealen za napredne, ki potrebujejo daljšo regeneracijo med treningi. Visok volumen na trening (15-25 serij) pripelje do globoke hipertrofične stimulacije (Brigatto et al., 2018).',
      color: 'from-rose-500 to-pink-600',
      icon: '💯',
      days: [
        {
          name: 'Pon: Prsi',
          exercises: [
            { id: 'bench', name: 'Klop s palico', sets: 5, reps: '6-10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'bench', name: 'Klop z ročkami (ravno)', sets: 4, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'incline-db', name: 'Pec deck (stroj)', sets: 4, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'tricep-push', name: 'Cable crossover', sets: 3, reps: '15-20', rest: '60 sek', rpe: 'RPE 10' }
          ]
        },
        {
          name: 'Tor: Hrbet',
          exercises: [
            { id: 'pullup', name: 'Zgibi (širok prijem)', sets: 4, reps: '6-10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico', sets: 5, reps: '6-10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'lat-pull', name: 'Vlek na škripcu', sets: 4, reps: '10-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'row', name: 'T-bar row', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'face-pull', name: 'Face Pull', sets: 4, reps: '15-20', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'lat-pull', name: 'Cable pullover', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sre: Ramena',
          exercises: [
            { id: 'ohp', name: 'Ramenski potisk s palico', sets: 5, reps: '6-10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk z ročkami', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'lateral', name: 'Stranski dvigi z ročkami', sets: 5, reps: '10-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'face-pull', name: 'Face Pull (zadnja rama)', sets: 4, reps: '15-20', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'lateral', name: 'Stranski dvigi na škripcu', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 10' }
          ]
        },
        {
          name: 'Čet: Roke',
          exercises: [
            { id: 'curl', name: 'Biceps s palico', sets: 4, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Close-grip bench press', sets: 4, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps z ročkami', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'overhead-tri', name: 'Triceps razteg nad glavo', sets: 4, reps: '10-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'hammer', name: 'Hammer curl', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'tricep-push', name: 'Triceps potisk na škripcu', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 10' },
            { id: 'curl', name: 'Cable curl', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 10' }
          ]
        },
        {
          name: 'Pet: Noge',
          exercises: [
            { id: 'squat', name: 'Počep s palico', sets: 5, reps: '6-10', rest: '3 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 4, reps: '8-12', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 4, reps: '10-15', rest: '2 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 4, reps: '10-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'leg-ext', name: 'Iztegovanje nog sede', sets: 4, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste stoje', sets: 5, reps: '12-20', rest: '90 sek', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    phul: {
      id: 'phul',
      name: 'PHUL (Power Hypertrophy U/L)',
      author: 'Brandon Campbell',
      level: 'Napredno',
      duration: '4 dni / teden',
      goal: 'Moč + hipertrofija',
      science: 'PHUL kombinira težke power dni (3-6 ponovitev za moč) z volumnim hipertrofičnim dnevom (8-15 ponovitev). Po raziskavah Schoenfelda (2017) ta dvojni pristop maksimira tako moč kot hipertrofijo - bolje kot katerikoli od pristopov posebej.',
      color: 'from-violet-500 to-purple-700',
      icon: '⚡',
      days: [
        {
          name: 'Pon: Upper Power',
          exercises: [
            { id: 'bench', name: 'Klop s palico', sets: 4, reps: '3-5', rest: '3-4 min', rpe: 'RPE 8' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 4, reps: '6-10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico', sets: 4, reps: '3-5', rest: '3-4 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi', sets: 3, reps: '6-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk', sets: 3, reps: '5-8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps s palico', sets: 3, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Close grip bench', sets: 3, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Tor: Lower Power',
          exercises: [
            { id: 'squat', name: 'Počep s palico', sets: 4, reps: '3-5', rest: '4 min', rpe: 'RPE 8' },
            { id: 'deadlift', name: 'Mrtvi dvig', sets: 4, reps: '3-5', rest: '4 min', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Čet: Upper Hypertrophy',
          exercises: [
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'bench', name: 'Klop z ročkami (ravno)', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'row', name: 'Seated cable row', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'lat-pull', name: 'Vlek na škripcu', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'lateral', name: 'Stranski dvigi', sets: 4, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'curl', name: 'Biceps z ročkami', sets: 4, reps: '10-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'overhead-tri', name: 'Triceps razteg nad glavo', sets: 4, reps: '10-15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Pet: Lower Hypertrophy',
          exercises: [
            { id: 'squat', name: 'Front Squat', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 9' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 4, reps: '8-12', rest: '2 min', rpe: 'RPE 9' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 4, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'leg-ext', name: 'Iztegovanje nog', sets: 4, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 4, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste', sets: 5, reps: '15-20', rest: '60 sek', rpe: 'RPE 10' }
          ]
        }
      ]
    },
    phat: {
      id: 'phat',
      name: 'PHAT (Power Hypertrophy)',
      author: 'Dr. Layne Norton, PhD',
      level: 'Napredno',
      duration: '5 dni / teden',
      goal: 'Moč + maksimalna masa',
      science: 'PHAT je razvil dr. Layne Norton (PhD v prehrambeni znanosti, IPF prvak). Združuje 2 power dneva (težke serije 3-5 ponovitev za nevralne adaptacije) z 3 hipertrofičnimi dnevi (8-12 ponovitev). Podprt z raziskavami o periodizaciji (Norton & Wilson, 2011).',
      color: 'from-cyan-500 to-blue-700',
      icon: '🧬',
      days: [
        {
          name: 'Pon: Upper Power',
          exercises: [
            { id: 'row', name: 'Vlek s palico', sets: 3, reps: '3-5', rest: '3-4 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi', sets: 2, reps: '6-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'bench', name: 'Klop s palico', sets: 3, reps: '3-5', rest: '3-4 min', rpe: 'RPE 8' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 2, reps: '6-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk', sets: 3, reps: '5-8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps s palico', sets: 3, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Close grip bench', sets: 3, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Tor: Lower Power',
          exercises: [
            { id: 'squat', name: 'Počep s palico', sets: 4, reps: '3-5', rest: '4 min', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 2, reps: '6-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 2, reps: '6-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 3, reps: '5-8', rest: '3 min', rpe: 'RPE 8' },
            { id: 'calf', name: 'Dvigi na prste stoje', sets: 3, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'calf', name: 'Dvigi na prste sede', sets: 2, reps: '6-10', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Čet: Back & Shoulders Hypertrophy',
          exercises: [
            { id: 'row', name: 'Vlek s palico (60% power)', sets: 6, reps: '3', rest: '90 sek', rpe: 'RPE 7' },
            { id: 'lat-pull', name: 'Vlek na škripcu', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'row', name: 'Seated cable row', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'face-pull', name: 'Face Pull', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'ohp', name: 'Ramenski potisk z ročkami', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'lateral', name: 'Stranski dvigi', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Pet: Legs Hypertrophy',
          exercises: [
            { id: 'squat', name: 'Počep (60% power)', sets: 6, reps: '3', rest: '90 sek', rpe: 'RPE 7' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'leg-ext', name: 'Iztegovanje nog', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste', sets: 5, reps: '12-20', rest: '60 sek', rpe: 'RPE 10' }
          ]
        },
        {
          name: 'Sob: Chest & Arms Hypertrophy',
          exercises: [
            { id: 'bench', name: 'Klop s palico (60% power)', sets: 6, reps: '3', rest: '90 sek', rpe: 'RPE 7' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'bench', name: 'Pec deck', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'curl', name: 'Biceps s palico', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'hammer', name: 'Hammer curl', sets: 3, reps: '10-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'overhead-tri', name: 'Triceps razteg nad glavo', sets: 3, reps: '8-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'tricep-push', name: 'Triceps potisk', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 10' }
          ]
        }
      ]
    },
    wendler531: {
      id: 'wendler531',
      name: '5/3/1 Wendler',
      author: 'Jim Wendler (powerlifting legenda)',
      level: 'Napredno',
      duration: '4 dni / teden',
      goal: 'Maksimalna moč',
      science: 'Klasični strength program s 4-tedensko periodizacijo. Bazira na Training Max (90% pravega 1RM) - počasen ampak vzdržen napredek. Po Wendlerju je bolje "začeti light in končati strong" kot obratno. Dokazana učinkovitost za dolgoročno rast moči.',
      color: 'from-slate-600 to-zinc-800',
      icon: '🏋️',
      days: [
        {
          name: 'Pon: Bench Press Day',
          exercises: [
            { id: 'bench', name: 'Klop - Week 1: 65/75/85% × 5/5/5+', sets: 3, reps: '5/5/5+', rest: '3-5 min', rpe: 'RPE 9 zadnja' },
            { id: 'bench', name: 'Klop - Boring But Big', sets: 5, reps: '10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico (asistenca)', sets: 5, reps: '10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Triceps potisk na škripcu', sets: 5, reps: '10-15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sre: Squat Day',
          exercises: [
            { id: 'squat', name: 'Počep - Week 1: 65/75/85% × 5/5/5+', sets: 3, reps: '5/5/5+', rest: '3-5 min', rpe: 'RPE 9 zadnja' },
            { id: 'squat', name: 'Počep - Boring But Big', sets: 5, reps: '10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 5, reps: '10-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'plank', name: 'Plank ali ab wheel', sets: 3, reps: '60 sek', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Pet: OHP Day',
          exercises: [
            { id: 'ohp', name: 'Ramenski potisk - Week 1: 65/75/85%', sets: 3, reps: '5/5/5+', rest: '3-5 min', rpe: 'RPE 9 zadnja' },
            { id: 'ohp', name: 'OHP - Boring But Big', sets: 5, reps: '10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi', sets: 5, reps: '10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'lateral', name: 'Stranski dvigi', sets: 5, reps: '15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sob: Deadlift Day',
          exercises: [
            { id: 'deadlift', name: 'Mrtvi dvig - Week 1: 65/75/85%', sets: 3, reps: '5/5/5+', rest: '3-5 min', rpe: 'RPE 9 zadnja' },
            { id: 'deadlift', name: 'Mrtvi dvig - Boring But Big', sets: 5, reps: '10', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi (asistenca)', sets: 5, reps: '10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps s palico', sets: 5, reps: '10', rest: '90 sek', rpe: 'RPE 8' }
          ]
        }
      ]
    },
    galpin35: {
      id: 'galpin35',
      name: 'Galpin 3×5 Protokol',
      author: 'Dr. Andy Galpin (PhD Kinesiology)',
      level: 'Srednje napredno',
      duration: '3-5 dni / teden',
      goal: 'Maksimalna moč in eksplozivnost',
      science: 'Galpinov znameniti "3-by-5" protokol: 3-5 vaj, 3-5 ponovitev, 3-5 serij, 3-5 min počitka. Aktivira hitra mišična vlakna (Type II) za moč in eksplozivnost. Sile pri ≥70% 1RM aktivira CŽS in maksimalno motorično enoto. Galpin: "Volumen poganja hipertrofijo, intenzivnost poganja moč."',
      color: 'from-stone-600 to-neutral-800',
      icon: '🧠',
      days: [
        {
          name: 'Pon: Lower Body Strength',
          exercises: [
            { id: 'squat', name: 'Počep s palico (≥80% 1RM)', sets: 5, reps: '3-5', rest: '3-5 min', rpe: 'RPE 8' },
            { id: 'deadlift', name: 'Mrtvi dvig (≥80% 1RM)', sets: 4, reps: '3-5', rest: '3-5 min', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica za noge (težko)', sets: 4, reps: '5', rest: '3 min', rpe: 'RPE 8' },
            { id: 'calf', name: 'Dvigi na prste (eksplozivno)', sets: 4, reps: '5', rest: '2 min', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Sre: Upper Body Push Strength',
          exercises: [
            { id: 'bench', name: 'Klop s palico (≥80% 1RM)', sets: 5, reps: '3-5', rest: '3-5 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk (težko)', sets: 4, reps: '3-5', rest: '3-5 min', rpe: 'RPE 8' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 3, reps: '5', rest: '3 min', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Close-grip bench press', sets: 3, reps: '5', rest: '2-3 min', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Pet: Upper Body Pull Strength',
          exercises: [
            { id: 'deadlift', name: 'Mrtvi dvig (alternativa)', sets: 4, reps: '3', rest: '4 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Težki zgibi (z dodano težo)', sets: 5, reps: '3-5', rest: '3-5 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico (težko)', sets: 4, reps: '5', rest: '3 min', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps s palico (težko)', sets: 3, reps: '5', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'face-pull', name: 'Face Pull', sets: 3, reps: '8-10', rest: '90 sek', rpe: 'RPE 8' }
          ]
        }
      ]
    },
    galpinHybrid: {
      id: 'galpinHybrid',
      name: 'Galpin Hybrid Athlete',
      author: 'Dr. Andy Galpin - Hibridni atletski model',
      level: 'Napredno',
      duration: '5-6 dni / teden',
      goal: 'Moč + hipertrofija + vzdržljivost',
      science: 'Galpinov pristop za "hibridnega atleta" loči adaptacije: 2-3x moč, 1-2x Zone 2 vzdržljivost, 1x VO2 max. Galpin: "Adaptacije ne zasledujemo hkrati - vsaka potrebuje svoj dražljaj." Po raziskavah lahko hkrati gradiš moč IN vzdržljivost, če sta ločena (Coffey & Hawley, 2017). Cilj: 10-25 serij/mišico/teden + 150 min Zone 2 + VO2 max delo.',
      color: 'from-sky-600 to-indigo-700',
      icon: '⚡',
      days: [
        {
          name: 'Pon: Lower Strength (3×5)',
          exercises: [
            { id: 'squat', name: 'Počep s palico (≥80% 1RM)', sets: 5, reps: '3-5', rest: '3-5 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 4, reps: '5', rest: '3 min', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 3, reps: '5-8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'calf', name: 'Dvigi na prste (težko)', sets: 4, reps: '6-8', rest: '2 min', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Tor: Zone 2 Cardio (60-90 min)',
          exercises: [
            { id: 'plank', name: 'Aktivacija trupa', sets: 3, reps: '45 sek', rest: '60 sek', rpe: 'RPE 7' },
            { id: 'plank', name: 'Zone 2: kolo / tek / hoja', sets: 1, reps: '60-90 min', rest: 'Brez', rpe: 'RPE 5-6' },
            { id: 'plank', name: 'Predih: 60-70% maks. srčnega utripa', sets: 1, reps: 'Cel čas', rest: '-', rpe: '"Moreš se pogovarjati"' }
          ]
        },
        {
          name: 'Sre: Upper Push Strength (3×5)',
          exercises: [
            { id: 'bench', name: 'Klop s palico (≥80% 1RM)', sets: 5, reps: '3-5', rest: '3-5 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk (težko)', sets: 4, reps: '5', rest: '3 min', rpe: 'RPE 8' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 3, reps: '6-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Triceps potisk', sets: 3, reps: '8-10', rest: '90 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Čet: VO2 Max Intervali',
          exercises: [
            { id: 'plank', name: 'Ogrevanje (10 min lahka aktivnost)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 5' },
            { id: 'plank', name: '4×4 protokol: 4 min visok napor', sets: 4, reps: '4 min', rest: '3 min', rpe: 'RPE 9' },
            { id: 'plank', name: 'Aktivni odmor (lahka aktivnost)', sets: 1, reps: '3 min × 4', rest: '-', rpe: 'RPE 5-6' },
            { id: 'plank', name: 'Sprostitev (5 min)', sets: 1, reps: '5 min', rest: '-', rpe: 'RPE 4' }
          ]
        },
        {
          name: 'Pet: Upper Pull Strength (3×5)',
          exercises: [
            { id: 'deadlift', name: 'Mrtvi dvig (≥80% 1RM)', sets: 4, reps: '3-5', rest: '4 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Težki zgibi', sets: 4, reps: '5', rest: '3 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico', sets: 3, reps: '6-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps s palico', sets: 3, reps: '8-10', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'face-pull', name: 'Face Pull (zdravje ramen)', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sob: Zone 2 Cardio (45-60 min)',
          exercises: [
            { id: 'plank', name: 'Zone 2: hoja / kolesarjenje / plavanje', sets: 1, reps: '45-60 min', rest: 'Brez', rpe: 'RPE 5-6' },
            { id: 'lateral', name: 'Stranski dvigi (lažja hipertrofija)', sets: 4, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'leg-curl', name: 'Upogib nog', sets: 3, reps: '10-12', rest: '60 sek', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    hubermanFoundational: {
      id: 'hubermanFoundational',
      name: 'Huberman Foundational Protocol',
      author: 'Dr. Andrew Huberman (Stanford Neuroscience)',
      level: 'Srednje napredno',
      duration: '7 dni / teden',
      goal: 'Moč + hipertrofija + vzdržljivost + dolgoživost',
      science: 'Hubermanov 7-dnevni protokol, ki ga uporablja že 20+ let. Cilja na vse glavne fitnes adaptacije: moč, hipertrofijo, vzdržljivost, VO2 max in fleksibilnost. Mišice so ciljane 2x tedensko (1x direktno, 1x indirektno). Treningi 50-60 min, max 75 min. Huberman: "Foundational fitness te pusti v stanju, kjer lahko hodiš daleč z težo, dvigneš težke stvari, sprintaš in tečeš dolge razdalje."',
      color: 'from-purple-600 to-fuchsia-700',
      icon: '🧠',
      days: [
        {
          name: 'Ned: Long Endurance (Zone 2)',
          exercises: [
            { id: 'plank', name: 'Ogrevanje (5-10 min lahka aktivnost)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 4-5' },
            { id: 'plank', name: 'Zone 2 cardio: tek/kolo/veslanje', sets: 1, reps: '60-75 min', rest: 'Brez', rpe: 'RPE 5-6' },
            { id: 'plank', name: 'Cilj: 60-75% maks. srčnega utripa', sets: 1, reps: 'Cel čas', rest: '-', rpe: '"Lahko se pogovarjaš"' },
            { id: 'plank', name: 'Sprostitev (5 min)', sets: 1, reps: '5 min', rest: '-', rpe: 'RPE 3' }
          ]
        },
        {
          name: 'Pon: Legs (Resistance)',
          exercises: [
            { id: 'plank', name: 'Ogrevanje + mobilnost bokov (10 min)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 4' },
            { id: 'squat', name: 'Počep s palico', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'leg-ext', name: 'Iztegovanje nog (skrajšana pozicija)', sets: 3, reps: '4-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog (skrajšana pozicija)', sets: 3, reps: '4-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'calf', name: 'Dvigi na prste (sede + stoje)', sets: 4, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Tor: Heat & Cold (Recovery)',
          exercises: [
            { id: 'plank', name: 'Sauna: 80-100°C, 15-20 min', sets: 3, reps: '15-20 min', rest: 'Hladen tuš', rpe: 'Pasivno' },
            { id: 'plank', name: 'Ledena kopel: 4-15°C', sets: 3, reps: '2-5 min', rest: 'Hladen tuš', rpe: 'Pasivno' },
            { id: 'plank', name: 'Ali: 11 min hladne izpostavljenosti/teden', sets: 1, reps: '-', rest: '-', rpe: 'Sosledje' },
            { id: 'plank', name: 'Lahka mobilnost / hoja', sets: 1, reps: '20-30 min', rest: '-', rpe: 'RPE 3-4' }
          ]
        },
        {
          name: 'Sre: Torso & Neck',
          exercises: [
            { id: 'plank', name: 'Ogrevanje (10 min)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 4' },
            { id: 'plank', name: 'Plank (front + side)', sets: 4, reps: '45-60 sek', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'plank', name: 'Hanging leg raises', sets: 4, reps: '8-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'plank', name: 'Russian twists / Pallof press', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'plank', name: 'Neck flexion/extension (lahka teža)', sets: 3, reps: '10-15', rest: '60 sek', rpe: 'RPE 7' },
            { id: 'plank', name: 'Trapezius shrugs', sets: 3, reps: '10-12', rest: '60 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Čet: Upper Body Push/Pull',
          exercises: [
            { id: 'plank', name: 'Ogrevanje + mobilnost ramen (10 min)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 4' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom (raztezna)', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi ali Chin-ups', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Seated row (skrajšana pozicija)', sets: 3, reps: '4-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk z ročkami', sets: 3, reps: '4-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'lateral', name: 'Stranski dvigi (skrajšana pozicija)', sets: 3, reps: '4-8', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'face-pull', name: 'Face Pull (zdravje ramen)', sets: 3, reps: '10-12', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Pet: Moderate Cardio (35 min)',
          exercises: [
            { id: 'plank', name: 'Ogrevanje (5 min)', sets: 1, reps: '5 min', rest: '-', rpe: 'RPE 4' },
            { id: 'plank', name: 'Zmerno cardio: tek/kolo/poskoki', sets: 1, reps: '35 min', rest: 'Brez', rpe: 'RPE 7' },
            { id: 'plank', name: 'Cilj: 75-80% maks. srčnega utripa', sets: 1, reps: 'Cel čas', rest: '-', rpe: '"Težje pogovarjanje"' },
            { id: 'plank', name: 'Sprostitev', sets: 1, reps: '5 min', rest: '-', rpe: 'RPE 3' }
          ]
        },
        {
          name: 'Sob: HIIT Intervali',
          exercises: [
            { id: 'plank', name: 'Ogrevanje (10 min)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 5' },
            { id: 'plank', name: 'HIIT: Sprint 30 sek - počitek 90 sek', sets: 8, reps: '30 sek sprint', rest: '90 sek', rpe: 'RPE 9-10' },
            { id: 'plank', name: 'Ali: 20 sek MAX / 10 sek počitek (Tabata)', sets: 8, reps: '20:10', rest: '-', rpe: 'RPE 10' },
            { id: 'plank', name: 'Cilj: >85% maks. srčnega utripa', sets: 1, reps: '-', rest: '-', rpe: 'Maksimum' },
            { id: 'plank', name: 'Sprostitev (5-10 min)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 3' }
          ]
        }
      ]
    },
    hubermanScheduleA: {
      id: 'hubermanScheduleA',
      name: 'Huberman Schedule A (Strength)',
      author: 'Dr. Andrew Huberman - Strength fokus',
      level: 'Napredno',
      duration: '3 dni / teden (resistance)',
      goal: 'Maksimalna moč + hipertrofija',
      science: 'Huberman alternira mesečno med Schedule A (težke teže, 4-8 ponovitev) in Schedule B (zmerne teže, 8-15 ponovitev). To je periodizacija dokazana z raziskavami (Helms et al., 2018). Vsaka mišična skupina trenirana z 2 vajama: ena raztezna pozicija + ena skrajšana pozicija. Cilj: MAX 75 minut na trening.',
      color: 'from-violet-700 to-purple-900',
      icon: '🎯',
      days: [
        {
          name: 'Pon: Legs (Schedule A)',
          exercises: [
            { id: 'plank', name: 'Ogrevanje + mobilnost bokov (10 min)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 4' },
            { id: 'squat', name: 'Počep (raztezna pozicija)', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'leg-ext', name: 'Iztegovanje nog (skrajšana)', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig (raztezna)', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže (skrajšana)', sets: 4, reps: '4-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'calf', name: 'Dvigi na prste stoje (raztezna)', sets: 4, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'calf', name: 'Dvigi na prste sede (skrajšana)', sets: 3, reps: '6-10', rest: '90 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Sre: Torso, Core & Neck',
          exercises: [
            { id: 'plank', name: 'Ogrevanje (10 min)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 4' },
            { id: 'plank', name: 'Hanging leg raises', sets: 4, reps: '4-8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'plank', name: 'Cable crunch (skrajšana)', sets: 4, reps: '4-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'plank', name: 'Plank z dodano težo', sets: 3, reps: '30-45 sek', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'plank', name: 'Pallof press', sets: 3, reps: '4-8', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'plank', name: 'Neck harness (4 smeri)', sets: 3, reps: '4-8', rest: '90 sek', rpe: 'RPE 7' },
            { id: 'plank', name: 'Trapezius shrugs (težko)', sets: 4, reps: '4-8', rest: '90 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Čet: Upper Body Push/Pull',
          exercises: [
            { id: 'plank', name: 'Ogrevanje + mobilnost ramen (10 min)', sets: 1, reps: '10 min', rest: '-', rpe: 'RPE 4' },
            { id: 'incline-db', name: 'Incline press (raztezna)', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'bench', name: 'Cable crossover (skrajšana)', sets: 3, reps: '4-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Chin-ups / Pullups (raztezna)', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Seated row (skrajšana)', sets: 3, reps: '4-8', rest: '2 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'OHP / DB shoulder press (raztezna)', sets: 4, reps: '4-8', rest: '2-4 min', rpe: 'RPE 8' },
            { id: 'lateral', name: 'Lateral raises (skrajšana)', sets: 3, reps: '4-8', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'curl', name: 'Biceps curl (raztezna)', sets: 3, reps: '4-8', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Triceps pushdown (skrajšana)', sets: 3, reps: '4-8', rest: '90 sek', rpe: 'RPE 8' }
          ]
        }
      ]
    },
    startingStrength: {
      id: 'startingStrength',
      name: 'Starting Strength (Rippetoe)',
      author: 'Mark Rippetoe (legenda treninga moči)',
      level: 'Začetnik',
      duration: '3 dni / teden',
      goal: 'Maksimalna moč za novince',
      science: 'Najslavnejši začetniški strength program na svetu, ki ga je razvil Mark Rippetoe (knjiga "Starting Strength" izdana 2005, 3. izdaja). Linearno progresivni model: pri vsakem treningu dodaš težo (+2.5kg za bench/OHP, +5kg za počep, +10kg za mrtvi dvig). Izkorišča "Novice Effect" - novinci lahko hitro pridobivajo moč. Izvajajo se A in B treninga izmenoma (pon/sre/pet).',
      color: 'from-zinc-700 to-stone-900',
      icon: '🏗️',
      days: [
        {
          name: 'Workout A',
          exercises: [
            { id: 'squat', name: 'Počep s palico', sets: 3, reps: '5', rest: '3-5 min', rpe: 'RPE 7-8' },
            { id: 'bench', name: 'Klop s palico', sets: 3, reps: '5', rest: '3-5 min', rpe: 'RPE 7-8' },
            { id: 'deadlift', name: 'Mrtvi dvig', sets: 1, reps: '5', rest: '5 min', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Workout B',
          exercises: [
            { id: 'squat', name: 'Počep s palico', sets: 3, reps: '5', rest: '3-5 min', rpe: 'RPE 7-8' },
            { id: 'ohp', name: 'Ramenski potisk (Press)', sets: 3, reps: '5', rest: '3-5 min', rpe: 'RPE 7-8' },
            { id: 'power-clean', name: 'Power Clean', sets: 5, reps: '3', rest: '3-5 min', rpe: 'RPE 7-8' }
          ]
        },
        {
          name: 'Workout A (ponovitev)',
          exercises: [
            { id: 'squat', name: 'Počep - +5kg vs zadnji A', sets: 3, reps: '5', rest: '3-5 min', rpe: 'RPE 7-8' },
            { id: 'bench', name: 'Klop - +2.5kg vs zadnji A', sets: 3, reps: '5', rest: '3-5 min', rpe: 'RPE 7-8' },
            { id: 'deadlift', name: 'Mrtvi dvig - +5-10kg', sets: 1, reps: '5', rest: '5 min', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Zgibi (asistenca, opcijsko)', sets: 3, reps: 'Max', rest: '2 min', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    contrerasGlute: {
      id: 'contrerasGlute',
      name: 'Glute Lab (Bret Contreras)',
      author: 'Dr. Bret Contreras, PhD ("Glute Guy")',
      level: 'Srednje napredno',
      duration: '4 dni / teden',
      goal: 'Razvoj zadnjice & spodnjega telesa',
      science: 'Dr. Bret Contreras (PhD Sport Science, Auckland University) je svetovna avtoriteta za zadnjico. Izumil je hip thrust 2006. Po njegovih EMG študijah (Contreras et al., 2015) hip thrust aktivira gluteus maximus 1.5-3x bolj kot počep. Program kombinira 3 vrste vaj: vertikalne pull (počep), hip hinge (RDL) in hip extension (hip thrust) za maksimalni razvoj zadnjice. Idealen za moške IN ženske.',
      color: 'from-pink-500 to-rose-700',
      icon: '🍑',
      days: [
        {
          name: 'Pon: Glute Day (Heavy)',
          exercises: [
            { id: 'hip-thrust', name: 'Barbell Hip Thrust (težko)', sets: 4, reps: '8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Rumunski mrtvi dvig', sets: 4, reps: '8-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'squat', name: 'Bolgarski split počep', sets: 3, reps: '8-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'hip-thrust', name: 'Banded glute bridge (burnout)', sets: 3, reps: '20-25', rest: '60 sek', rpe: 'RPE 10' }
          ]
        },
        {
          name: 'Tor: Upper Body',
          exercises: [
            { id: 'bench', name: 'Klop s palico', sets: 4, reps: '6-8', rest: '2-3 min', rpe: 'RPE 8' },
            { id: 'row', name: 'Vlek s palico', sets: 4, reps: '8-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'ohp', name: 'Ramenski potisk z ročkami', sets: 3, reps: '8-10', rest: '2 min', rpe: 'RPE 8' },
            { id: 'lat-pull', name: 'Vlek na škripcu', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'curl', name: 'Biceps z ročkami', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'tricep-push', name: 'Triceps potisk', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Čet: Glute Day (Moderate)',
          exercises: [
            { id: 'hip-thrust', name: 'Hip Thrust (zmerno + pause 3sek)', sets: 4, reps: '10-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'squat', name: 'Goblet počep', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'rdl', name: 'Single-leg RDL', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica z visoko nogo', sets: 3, reps: '12-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'hip-thrust', name: 'Single-leg hip thrust', sets: 3, reps: '12-15/nogo', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Pet: Full Body + Pump',
          exercises: [
            { id: 'hip-thrust', name: 'Banded hip thrust (lahko)', sets: 4, reps: '15-20', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'leg-ext', name: 'Iztegovanje nog', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'lateral', name: 'Stranski dvigi', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'face-pull', name: 'Face Pull', sets: 3, reps: '15-20', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste', sets: 4, reps: '15-20', rest: '60 sek', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    mcgillBig3: {
      id: 'mcgillBig3',
      name: 'McGill Big 3 (Core stabilnost)',
      author: 'Dr. Stuart McGill, PhD (Univ. Waterloo)',
      level: 'Začetnik',
      duration: '3-7 dni / teden (10 min)',
      goal: 'Zdravje hrbtenice & core stabilnost',
      science: 'Dr. Stuart McGill je 30+ let raziskoval biomehaniko hrbtenice na Univerzi Waterloo. Njegov "Big 3" protokol je SVETOVNI standard za prevencijo in rehabilitacijo bolečin v križu. Tradicionalni sit-ups povzročajo do 3,300N kompresijske sile (NIOSH meja!), Big 3 doseže boljšo aktivacijo z 50% manjšo obremenitvijo. Uporablja "5-3-1 piramido" za endurance treniranje (McGill, "Back Mechanic" 2015).',
      color: 'from-amber-700 to-stone-800',
      icon: '🦴',
      days: [
        {
          name: 'Vsak dan: McGill Big 3 (10 min)',
          exercises: [
            { id: 'curl-up', name: 'Cat-Camel ogrevanje (5-8x)', sets: 1, reps: '5-8', rest: 'Brez', rpe: 'RPE 4' },
            { id: 'curl-up', name: 'McGill Curl-Up (piramida 5-3-1)', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 7' },
            { id: 'side-plank', name: 'Side Plank LEVO (5-3-1)', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 7' },
            { id: 'side-plank', name: 'Side Plank DESNO (5-3-1)', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 7' },
            { id: 'bird-dog', name: 'Bird Dog izmenično (5-3-1)', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 7' }
          ]
        },
        {
          name: 'Napredna verzija (po 4-6 tednih)',
          exercises: [
            { id: 'curl-up', name: 'Curl-Up s podaljšanim hold-om', sets: 3, reps: '5/3/1 × 15sek', rest: '15 sek', rpe: 'RPE 7' },
            { id: 'side-plank', name: 'Full Side Plank (rolling)', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 8' },
            { id: 'bird-dog', name: 'Bird Dog "kvadrat" z roko/nogo', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 8' },
            { id: 'dead-bug', name: 'Dead Bug (dodatek)', sets: 3, reps: '8-10/stran', rest: '30 sek', rpe: 'RPE 7' }
          ]
        }
      ]
    },
    athleteCore: {
      id: 'athleteCore',
      name: 'Athlete Core (napredni)',
      author: 'McGill + Galpin pristop',
      level: 'Srednje napredno',
      duration: '3 dni / teden',
      goal: 'Atletski core za eksplozivnost & moč',
      science: 'Kombinacija znanstvenega McGill pristopa za stabilnost s funkcionalnimi gibi po Galpinu. Trening 3 vektorjev: anti-fleksija (curl-up, dead bug), anti-rotacija (Pallof, side plank) in anti-extension (bird dog). Po Galpinu (2023): "Atletski core ne pomeni "six-pack". Pomeni stabilnost trupa pri prenosu sile med spodnjim in zgornjim telesom."',
      color: 'from-orange-700 to-red-800',
      icon: '🎯',
      days: [
        {
          name: 'Pon: Anti-Extension Focus',
          exercises: [
            { id: 'plank', name: 'Plank z dodano težo', sets: 4, reps: '30-45 sek', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'dead-bug', name: 'Dead Bug (počasen)', sets: 4, reps: '8-10/stran', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'curl-up', name: 'McGill Curl-Up', sets: 3, reps: '8-10 × 10sek', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'plank', name: 'Hollow body hold', sets: 3, reps: '30-45 sek', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sre: Anti-Rotation Focus',
          exercises: [
            { id: 'pallof-press', name: 'Pallof Press', sets: 4, reps: '10-12/stran', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'pallof-press', name: 'Pallof Press z rotacijo', sets: 3, reps: '8-10/stran', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'bird-dog', name: 'Bird Dog (statičen 10 sek)', sets: 3, reps: '6-8/stran', rest: '45 sek', rpe: 'RPE 8' },
            { id: 'plank', name: 'Plank z dvigom roke (alternating)', sets: 3, reps: '8/stran', rest: '60 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Pet: Anti-Lateral Flexion + Power',
          exercises: [
            { id: 'side-plank', name: 'Side Plank z rotacijo (full)', sets: 3, reps: '8-10/stran', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'side-plank', name: 'Side Plank z dvigom noge', sets: 3, reps: '8-10/stran', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'pallof-press', name: 'Suitcase carry (1-roka)', sets: 3, reps: '30 m/stran', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'curl-up', name: 'Hanging knee raises', sets: 3, reps: '10-15', rest: '90 sek', rpe: 'RPE 9' },
            { id: 'plank', name: 'Cable wood chops', sets: 3, reps: '10-12/stran', rest: '60 sek', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    shoulderSafe: {
      id: 'shoulderSafe',
      name: '🆘 Shoulder-Safe (poškodba ramena)',
      author: 'Začasni program ob okrevanju',
      level: 'Začetnik',
      duration: '3-4 dni / teden',
      goal: 'Vzdrževanje moči BREZ obremenitve ramen',
      science: 'POMEMBNO: Ta program je SAMO ZAČASNA rešitev, dokler ne dobiš profesionalnega rehab plana od fizioterapevta. Vse vaje so izbrane tako, da popolnoma izključijo obremenitev ramenskega obroča. Brez nošenja palice na hrbtu/sprednjem delu, brez prijema z bolečim ramenom. Cilj: ohraniti moč nog, trupa in srca-žil ter ostati aktiven brez poslabšanja poškodbe. Posvetuj se z zdravnikom/fizioterapevtom!',
      color: 'from-amber-500 to-orange-600',
      icon: '🦵',
      days: [
        {
          name: 'Pon: Spodnji del - Moč',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling - SAMO noge (5 min)', sets: 1, reps: '30 sek/skupina', rest: 'Brez', rpe: 'Mobility' },
            { id: 'ankle-mobility', name: 'Ankle Mobility (warm-up)', sets: 2, reps: '10/stran', rest: '30 sek', rpe: 'RPE 4' },
            { id: 'hip-flexor', name: 'Hip Flexor Stretch', sets: 2, reps: '45 sek/stran', rest: '30 sek', rpe: 'Razteg' },
            { id: 'goblet-squat', name: 'Goblet Squat (uteti pred prsmi)', sets: 4, reps: '8-10', rest: '90 sek', rpe: 'RPE 7-8' },
            { id: 'sl-rdl', name: 'Single-Leg RDL (lažje uteži)', sets: 3, reps: '8-10/nogo', rest: '90 sek', rpe: 'RPE 7' },
            { id: 'leg-press', name: 'Stiskalnica za noge', sets: 4, reps: '10-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'calf', name: 'Dvigi na prste (sede ali stoje)', sets: 4, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sre: Trup & Stabilnost',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling - noge (5 min)', sets: 1, reps: '-', rest: 'Brez', rpe: 'Mobility' },
            { id: 'curl-up', name: 'McGill Curl-Up', sets: 3, reps: '5/3/1 × 10 sek', rest: '20 sek', rpe: 'RPE 7' },
            { id: 'side-plank', name: 'Side Plank (PAZI na bolečo ramo!)', sets: 3, reps: '20-30 sek/zdrava stran', rest: '30 sek', rpe: 'RPE 7' },
            { id: 'bird-dog', name: 'Bird Dog (počasi)', sets: 3, reps: '6-8/stran', rest: '30 sek', rpe: 'RPE 7' },
            { id: 'dead-bug', name: 'Dead Bug', sets: 3, reps: '8-10/stran', rest: '30 sek', rpe: 'RPE 7' },
            { id: 'plank', name: 'Plank (samo če gre brez bolečine)', sets: 3, reps: '20-45 sek', rest: '45 sek', rpe: 'RPE 7' }
          ]
        },
        {
          name: 'Pet: Spodnji del - Hipertrofija',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling + ankle mobility', sets: 1, reps: '-', rest: 'Brez', rpe: 'Mobility' },
            { id: 'split-squat', name: 'Bolgarski Split Squat (brez uteži ali male v rokah ob telesu)', sets: 4, reps: '10-12/nogo', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'leg-press', name: 'Stiskalnica - visoka noga (zadnjica fokus)', sets: 4, reps: '12-15', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Upogib nog leže', sets: 4, reps: '10-12', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'leg-ext', name: 'Iztegovanje nog sede', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'calf', name: 'Dvigi na prste (visok volumen)', sets: 4, reps: '15-20', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Sob: Cardio & Mobility (lahko)',
          exercises: [
            { id: 'plank', name: 'Stacionarno kolo / soba kolo', sets: 1, reps: '30-45 min', rest: 'Brez', rpe: 'RPE 6 (Zone 2)' },
            { id: 'plank', name: 'ALI: hoja po klancu / treadmill', sets: 1, reps: '30-45 min', rest: 'Brez', rpe: 'RPE 6' },
            { id: 'plank', name: 'OPOMBA: NE teči (vibracija slaba za ramo)', sets: 1, reps: '-', rest: '-', rpe: '⚠️' },
            { id: 'hip-flexor', name: 'Couch Stretch (po cardio)', sets: 2, reps: '60 sek/stran', rest: '30 sek', rpe: 'Razteg' },
            { id: 'world-greatest', name: 'Worlds Greatest (BREZ rotacije, samo lunge)', sets: 2, reps: '5/stran', rest: '30 sek', rpe: 'Razteg' }
          ]
        },
        {
          name: '⚠️ POMEMBNI NASVETI',
          exercises: [
            { id: 'plank', name: '✋ Pred VSAKO vajo: TEST bolečine', sets: 1, reps: 'Če boli, NE delaj', rest: '-', rpe: '0/10 bolečina' },
            { id: 'plank', name: '🧊 Po treningu: led 15 min na ramo (po potrebi)', sets: 1, reps: '15 min', rest: '-', rpe: 'Recovery' },
            { id: 'plank', name: '😴 Spi na zdravi strani ali na hrbtu', sets: 1, reps: 'Vsako noč', rest: '-', rpe: '7-9h' },
            { id: 'plank', name: '🍎 Beljakovine: 1.6-2.2g/kg za regeneracijo', sets: 1, reps: 'Dnevno', rest: '-', rpe: 'Prehrana' },
            { id: 'plank', name: '👨‍⚕️ Obvezno fizioterapevt + zdravnik', sets: 1, reps: 'ASAP', rest: '-', rpe: 'Prioriteta!' },
            { id: 'plank', name: '🚫 NE: bench, OHP, pullup, row, dip, lat raise', sets: 1, reps: '-', rest: '-', rpe: 'STOP' }
          ]
        }
      ]
    },
    boyleFunctional: {
      id: 'boyleFunctional',
      name: 'Boyle Functional Training',
      author: 'Dr. Mike Boyle (Boston Bruins, NHL/NFL)',
      level: 'Srednje napredno',
      duration: '4 dni / teden',
      goal: 'Atletska zmogljivost & prevencija poškodb',
      science: 'Mike Boyle je 30+ let trener v profi športu (Boston Bruins NHL, NFL, Boston Red Sox, US Olympic Hockey). Njegov sistem temelji na 2 ključnih konceptih: 1) Joint-by-Joint pristop (Boyle & Cook 2007) - sklepi izmenjujejo vlogo stabilnosti in mobilnosti, 2) Unilateralni trening - ena noga je BOLJŠA od dveh za atlete (manj poškodb, boljša simetrija, večja transferna moč v šport).',
      color: 'from-blue-600 to-indigo-800',
      icon: '🏒',
      days: [
        {
          name: 'Pon: Lower Body Power',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling (5 min)', sets: 1, reps: '10x/skupina', rest: 'Brez', rpe: 'Mobility' },
            { id: 'world-greatest', name: 'Worlds Greatest Stretch (warm-up)', sets: 2, reps: '5/stran', rest: '30 sek', rpe: 'RPE 5' },
            { id: 'split-squat', name: 'Bolgarski Split Squat', sets: 4, reps: '6-8/nogo', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'sl-rdl', name: 'Single-Leg RDL', sets: 4, reps: '6-8/nogo', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'goblet-squat', name: 'Goblet Squat', sets: 3, reps: '8-12', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'plank', name: 'Plank z dvigom roke', sets: 3, reps: '8/stran', rest: '45 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Tor: Upper Body Power',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling (5 min)', sets: 1, reps: '10x/skupina', rest: 'Brez', rpe: 'Mobility' },
            { id: 'thoracic-rotation', name: 'T-Spine Rotation (warm-up)', sets: 2, reps: '8/stran', rest: '30 sek', rpe: 'RPE 5' },
            { id: 'bench', name: 'Klop z ročkami (DB Bench)', sets: 4, reps: '6-8', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'pullup', name: 'Chin-ups (z dodano težo)', sets: 4, reps: '6-8', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'ohp', name: 'DB Shoulder Press (1-roka)', sets: 3, reps: '8/stran', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'row', name: 'DB Row (1-roka)', sets: 3, reps: '8/stran', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'face-pull', name: 'Face Pull', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Čet: Lower Body Strength',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling + mobility (10 min)', sets: 1, reps: '-', rest: 'Brez', rpe: 'Mobility' },
            { id: 'world-greatest', name: 'Worlds Greatest + leg swings', sets: 2, reps: '5/stran', rest: '30 sek', rpe: 'RPE 5' },
            { id: 'sl-rdl', name: 'Single-Leg RDL (težko)', sets: 5, reps: '5/nogo', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'split-squat', name: 'Reverse Lunge', sets: 4, reps: '8/nogo', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'leg-curl', name: 'Slider hamstring curl', sets: 3, reps: '10-12', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'pallof-press', name: 'Pallof Press', sets: 3, reps: '10/stran', rest: '60 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Pet: Upper Body Hypertrophy',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling (5 min)', sets: 1, reps: '-', rest: 'Brez', rpe: 'Mobility' },
            { id: 'thoracic-rotation', name: 'T-Spine + ramenska mobility', sets: 2, reps: '8/stran', rest: '30 sek', rpe: 'RPE 5' },
            { id: 'incline-db', name: 'Incline DB Press', sets: 4, reps: '10-12', rest: '90 sek', rpe: 'RPE 8' },
            { id: 'lat-pull', name: 'Half-kneeling Lat Pulldown', sets: 4, reps: '10-12', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'lateral', name: 'DB Lateral Raise', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'curl', name: 'DB Biceps Curl', sets: 3, reps: '10-12', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'tricep-push', name: 'Triceps Pushdown', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 9' }
          ]
        }
      ]
    },
    mobilityRecovery: {
      id: 'mobilityRecovery',
      name: 'Mobility & Recovery',
      author: 'Po načelih Boyle, Cook & Starrett',
      level: 'Začetnik',
      duration: 'Vsak dan (15-30 min)',
      goal: 'Gibljivost, regeneracija, prevencija bolečin',
      science: 'Program temelji na **Joint-by-Joint** principu (Boyle & Cook 2007): gleženj-mobilen, koleno-stabilno, hip-mobilen, ledveni del-stabilen, T-spine-mobilen, ramenski obroč-stabilen. Uporablja Kelly Starrettov pristop ("Becoming a Supple Leopard") za sproščanje fascij in McGill-ov varni pristop za hrbtenico. Idealen za vsakodnevno uporabo, predvsem za pisarniške delavce.',
      color: 'from-teal-500 to-cyan-700',
      icon: '🧘',
      days: [
        {
          name: 'Jutranja rutina (10 min)',
          exercises: [
            { id: 'thoracic-rotation', name: 'Cat-Camel + T-spine (1 min)', sets: 1, reps: '8-10', rest: 'Brez', rpe: 'RPE 4' },
            { id: 'world-greatest', name: 'Worlds Greatest Stretch', sets: 2, reps: '5/stran', rest: 'Brez', rpe: 'RPE 5' },
            { id: 'hip-flexor', name: 'Hip Flexor Stretch (po sedenju)', sets: 1, reps: '60 sek/stran', rest: 'Brez', rpe: 'Razteg' },
            { id: 'ankle-mobility', name: 'Ankle Mobility (knee-to-wall)', sets: 2, reps: '10/stran', rest: 'Brez', rpe: 'RPE 5' },
            { id: 'bird-dog', name: 'Bird Dog (aktivacija core)', sets: 2, reps: '6/stran', rest: '15 sek', rpe: 'RPE 6' }
          ]
        },
        {
          name: 'Pred-trening (5-10 min)',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling (kvadriceps, ITB, lat)', sets: 1, reps: '30 sek/skupina', rest: 'Brez', rpe: 'Mobility' },
            { id: 'world-greatest', name: 'Worlds Greatest Stretch', sets: 2, reps: '5/stran', rest: 'Brez', rpe: 'RPE 5' },
            { id: 'thoracic-rotation', name: 'T-Spine Rotation', sets: 2, reps: '8/stran', rest: 'Brez', rpe: 'RPE 5' },
            { id: 'ankle-mobility', name: 'Ankle Mobility', sets: 2, reps: '10/stran', rest: 'Brez', rpe: 'RPE 5' },
            { id: 'plank', name: 'Glute bridge (aktivacija)', sets: 2, reps: '15', rest: '30 sek', rpe: 'RPE 6' }
          ]
        },
        {
          name: 'Po-trening (10-15 min)',
          exercises: [
            { id: 'foam-roll', name: 'Foam Rolling (intenzivno, 1-2 min/skupina)', sets: 1, reps: 'Vse mišice', rest: 'Brez', rpe: 'Recovery' },
            { id: 'hip-flexor', name: 'Hip Flexor Stretch', sets: 2, reps: '60 sek/stran', rest: '30 sek', rpe: 'Razteg' },
            { id: 'world-greatest', name: 'Worlds Greatest', sets: 2, reps: '5/stran', rest: '30 sek', rpe: 'Razteg' },
            { id: 'thoracic-rotation', name: 'T-Spine + ramenska mobility', sets: 2, reps: '8/stran', rest: '30 sek', rpe: 'Razteg' },
            { id: 'plank', name: 'Globoko diafragmatično dihanje', sets: 1, reps: '5 min', rest: 'Brez', rpe: 'Sprostitev' }
          ]
        },
        {
          name: 'Večerna rutina (5-10 min)',
          exercises: [
            { id: 'foam-roll', name: 'Lahko foam rolling (vrat, lat)', sets: 1, reps: '30 sek/skupina', rest: 'Brez', rpe: 'Sprostitev' },
            { id: 'hip-flexor', name: 'Couch stretch', sets: 1, reps: '90 sek/stran', rest: 'Brez', rpe: 'Razteg' },
            { id: 'thoracic-rotation', name: 'T-spine ekstenzija (nad rolerom)', sets: 1, reps: '60 sek', rest: 'Brez', rpe: 'Razteg' },
            { id: 'plank', name: 'Box breathing (4-4-4-4)', sets: 1, reps: '5 min', rest: 'Brez', rpe: 'Aktivacija parasimpatika' }
          ]
        },
        {
          name: '🆘 Boli križ? (McGill Big 3)',
          exercises: [
            { id: 'thoracic-rotation', name: 'Cat-Camel (zelo nežno)', sets: 1, reps: '5-8', rest: 'Brez', rpe: 'RPE 3' },
            { id: 'curl-up', name: 'McGill Curl-Up', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 6' },
            { id: 'side-plank', name: 'Side Plank (modificiran)', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 6' },
            { id: 'bird-dog', name: 'Bird Dog (počasen)', sets: 3, reps: '5/3/1 × 10sek', rest: '15 sek', rpe: 'RPE 6' },
            { id: 'hip-flexor', name: 'Couch Stretch', sets: 1, reps: '60 sek/stran', rest: 'Brez', rpe: 'Razteg' }
          ]
        }
      ]
    },
    postWorkoutStretch: {
      id: 'postWorkoutStretch',
      name: 'Razteg po treningu (FRC)',
      author: 'Dr. Andreo Spina, DC, FCCSS - FRC',
      level: 'Začetnik',
      duration: 'Po vsakem treningu (10-15 min)',
      goal: 'Regeneracija, gibljivost, zdravje sklepov',
      science: 'Po dr. Andreo Spina (Functional Range Conditioning - FRC): pasivni razteg je NAJBOLJ učinkovit PO treningu, ko so mišice tople in pripravljene za podaljšanje. Spina je svetovni musculoskeletalni strokovnjak, svetovalec več profesionalnih športnih ekip in Nase. FRC kombinira pasivno fleksibilnost s PAILs/RAILs izometričnimi kontrakcijami za "uporabno gibljivost" - ne samo razteg, ampak nadzor v končnih gibljivih razponih.',
      color: 'from-cyan-500 to-blue-700',
      icon: '🧘',
      days: [
        {
          name: '🦵 Po treningu nog',
          exercises: [
            { id: 'pigeon-stretch', name: 'Pigeon Stretch (boki)', sets: 1, reps: '90 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'figure-4', name: 'Figure-4 (gluteus)', sets: 1, reps: '60 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'hip-flexor', name: 'Couch Stretch (hip flexor)', sets: 1, reps: '60 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'cars-hip', name: 'Hip CARs (FRC)', sets: 2, reps: '3 krogi/stran', rest: '15 sek', rpe: 'Aktivno' },
            { id: 'world-greatest', name: 'Worlds Greatest Stretch', sets: 1, reps: '5/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'ankle-mobility', name: 'Ankle Mobility', sets: 2, reps: '10/stran', rest: '10 sek', rpe: 'Mobility' }
          ]
        },
        {
          name: '💪 Po treningu zgornjega dela',
          exercises: [
            { id: 'pec-doorway', name: 'Razteg prsi (Doorway) - 3 višine', sets: 1, reps: '30 sek × 3', rest: '10 sek', rpe: 'Razteg' },
            { id: 'lat-stretch', name: 'Lat Stretch', sets: 1, reps: '60 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'cars-shoulder', name: 'Shoulder CARs (FRC)', sets: 2, reps: '3 krogi/stran', rest: '15 sek', rpe: 'Aktivno' },
            { id: 'thoracic-rotation', name: 'T-Spine Rotation', sets: 2, reps: '8/stran', rest: '15 sek', rpe: 'Mobility' },
            { id: 'face-pull', name: 'Banded Face Pull (zdravje ramen)', sets: 2, reps: '15-20', rest: '20 sek', rpe: 'RPE 6' },
            { id: 'childs-pose', name: 'Childs Pose (ohlajanje)', sets: 1, reps: '60-90 sek', rest: '-', rpe: 'Sprostitev' }
          ]
        },
        {
          name: '🏋️ Po Full-Body / Push-Pull',
          exercises: [
            { id: 'pigeon-stretch', name: 'Pigeon Stretch', sets: 1, reps: '60 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'pec-doorway', name: 'Razteg prsi', sets: 1, reps: '45 sek/višina', rest: '10 sek', rpe: 'Razteg' },
            { id: 'lat-stretch', name: 'Lat Stretch', sets: 1, reps: '45 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'spinal-twist', name: 'Spinal Twist', sets: 1, reps: '60 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'figure-4', name: 'Figure-4', sets: 1, reps: '45 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'childs-pose', name: 'Childs Pose', sets: 1, reps: '90 sek', rest: '-', rpe: 'Sprostitev' }
          ]
        },
        {
          name: '🦴 Po treningu hrbta',
          exercises: [
            { id: 'cobra-stretch', name: 'Cobra Stretch', sets: 3, reps: '30 sek', rest: '15 sek', rpe: 'Razteg' },
            { id: 'spinal-twist', name: 'Spinal Twist', sets: 1, reps: '90 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'childs-pose', name: 'Childs Pose', sets: 2, reps: '60 sek', rest: '15 sek', rpe: 'Sprostitev' },
            { id: 'lat-stretch', name: 'Lat Stretch', sets: 1, reps: '60 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'cars-hip', name: 'Hip CARs (sprostitev hrbta)', sets: 2, reps: '3 krogi/stran', rest: '15 sek', rpe: 'Aktivno' }
          ]
        },
        {
          name: '🌅 Jutranji kompletni razteg (15 min)',
          exercises: [
            { id: 'cars-shoulder', name: 'Shoulder CARs', sets: 2, reps: '3 krogi/stran', rest: '15 sek', rpe: 'Aktivno' },
            { id: 'cars-hip', name: 'Hip CARs', sets: 2, reps: '3 krogi/stran', rest: '15 sek', rpe: 'Aktivno' },
            { id: 'thoracic-rotation', name: 'T-Spine Rotation', sets: 2, reps: '8/stran', rest: '15 sek', rpe: 'Mobility' },
            { id: 'world-greatest', name: 'Worlds Greatest Stretch', sets: 2, reps: '5/stran', rest: '15 sek', rpe: 'Mobility' },
            { id: 'cobra-stretch', name: 'Cobra (sprostitev hrbta)', sets: 2, reps: '30 sek', rest: '10 sek', rpe: 'Razteg' },
            { id: 'pigeon-stretch', name: 'Pigeon Stretch', sets: 1, reps: '60 sek/stran', rest: '10 sek', rpe: 'Razteg' }
          ]
        },
        {
          name: '😴 Pred spanjem (sprostitev)',
          exercises: [
            { id: 'childs-pose', name: 'Childs Pose (z globokim dihanjem)', sets: 1, reps: '2-3 min', rest: '-', rpe: 'Sprostitev' },
            { id: 'figure-4', name: 'Figure-4 (z dihanjem)', sets: 1, reps: '90 sek/stran', rest: '15 sek', rpe: 'Sprostitev' },
            { id: 'spinal-twist', name: 'Spinal Twist', sets: 1, reps: '90 sek/stran', rest: '15 sek', rpe: 'Sprostitev' },
            { id: 'plank', name: 'Box breathing (4-4-4-4)', sets: 1, reps: '5 min', rest: '-', rpe: 'Parasimpatik' }
          ]
        },
        {
          name: '🩺 FRC Pravila (Spina)',
          exercises: [
            { id: 'plank', name: '✅ Pasivni razteg samo PO treningu', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '⚠️ NIKOLI pasivnega raztega PRED treningom', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '🎯 Pred treningom: dynamic warm-up + CARs', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '⏱️ Razteg drži 60-90 sek (ne <30)', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '💨 Globoko dihanje povečuje razteg', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '🚫 NIKOLI razteg do bolečine - samo do meje', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '🔄 Vsakodnevno = najboljša gibljivost', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' }
          ]
        }
      ]
    },
    antiStress: {
      id: 'antiStress',
      name: 'Anti-Stress (pisarna)',
      author: 'Po dr. Andrew Hubermanu (Stanford)',
      level: 'Začetnik',
      duration: 'Ves dan (5-10 min na blok)',
      goal: 'Stres, napetost, fokus med službo',
      science: 'Program kombinira Hubermanove dihalne protokole z raztegi za pisarniške delavce. Po randomizirani študiji Stanford (Cell Reports Medicine, 2023) z 114 udeleženci: 5 min Cyclic Sighing dnevno zniža stres bolj kot meditacija. Box Breathing uporabljajo Navy SEALs za fokus. Sedeč delovni stil je glavni vzrok za bolečine v hrbtu, vratu, ramah - microbreaks vsako uro to preprečujejo (Page 2014).',
      color: 'from-sky-500 to-blue-700',
      icon: '🌬️',
      days: [
        {
          name: '🚨 NUJNO: Stresna situacija (1-3 min)',
          exercises: [
            { id: 'physio-sigh', name: 'Physiological Sigh × 3-5', sets: 3, reps: '5 sek cikel', rest: '2 sek', rpe: 'Takoj' },
            { id: 'physio-sigh', name: 'Najhitrejši način pomiritve', sets: 1, reps: 'Po Hubermanu', rest: '-', rpe: 'Akutno' },
            { id: 'plank', name: 'Lahko delaš sredi sestanka, neopazno', sets: 1, reps: '-', rest: '-', rpe: '✓' }
          ]
        },
        {
          name: '🌅 Jutro: Energija + fokus (5 min)',
          exercises: [
            { id: 'wim-hof', name: 'Wim Hof Method (4 krogi)', sets: 4, reps: '30 dihov + zadrži', rest: '15 sek', rpe: 'Energija' },
            { id: 'cars-shoulder', name: 'Shoulder CARs (warm-up)', sets: 2, reps: '3 krogi/stran', rest: '15 sek', rpe: 'Mobility' },
            { id: 'cars-hip', name: 'Hip CARs', sets: 2, reps: '3 krogi/stran', rest: '15 sek', rpe: 'Mobility' },
            { id: 'plank', name: '⚠️ Wim Hof SAMO sede/leže', sets: 1, reps: '-', rest: '-', rpe: 'OPOZORILO' }
          ]
        },
        {
          name: '☕ Pred sestankom: Fokus (3 min)',
          exercises: [
            { id: 'box-breathing', name: 'Box Breathing 4-4-4-4', sets: 1, reps: '8 ciklov (3 min)', rest: '-', rpe: 'Fokus' },
            { id: 'box-breathing', name: 'Vizualiziraj kvadrat', sets: 1, reps: '-', rest: '-', rpe: 'Navy SEAL' },
            { id: 'plank', name: 'Idealno za "alert calm"', sets: 1, reps: '-', rest: '-', rpe: '🎯' }
          ]
        },
        {
          name: '🪑 Microbreak (vsako uro, 2 min)',
          exercises: [
            { id: 'desk-stretch', name: 'Razteg za pisarno', sets: 1, reps: '60-90 sek', rest: 'Brez', rpe: 'Razbremenitev' },
            { id: 'neck-roll', name: 'Razteg vratu', sets: 1, reps: '30 sek/stran', rest: '5 sek', rpe: 'Razteg' },
            { id: 'thoracic-rotation', name: 'T-Spine rotacija (sede)', sets: 1, reps: '8/stran', rest: 'Brez', rpe: 'Mobility' },
            { id: 'physio-sigh', name: 'Physiological Sigh × 2', sets: 2, reps: '5 sek', rest: '2 sek', rpe: 'Reset' }
          ]
        },
        {
          name: '💼 Sredina dneva: Reset (5 min)',
          exercises: [
            { id: 'physio-sigh', name: 'Physiological Sigh (5 min)', sets: 1, reps: 'Cell Reports 2023', rest: '-', rpe: 'Stres dol' },
            { id: 'desk-stretch', name: 'Razteg za pisarno (kompletno)', sets: 1, reps: '2 min', rest: '-', rpe: 'Razteg' },
            { id: 'neck-roll', name: 'Vrat: vse smeri', sets: 1, reps: '30 sek × 5 smeri', rest: '5 sek', rpe: 'Razteg' },
            { id: 'pec-doorway', name: 'Razteg prsi (preprečuje "tech neck")', sets: 1, reps: '45 sek', rest: '15 sek', rpe: 'Razteg' }
          ]
        },
        {
          name: '🏠 Po službi: Razbremenitev (10 min)',
          exercises: [
            { id: 'physio-sigh', name: 'Cyclic Sighing (5 min)', sets: 1, reps: 'Reset živčnega sistema', rest: '-', rpe: 'Sprostitev' },
            { id: 'pec-doorway', name: 'Razteg prsi (3 višine)', sets: 1, reps: '30 sek × 3', rest: '10 sek', rpe: 'Razteg' },
            { id: 'lat-stretch', name: 'Lat Stretch', sets: 1, reps: '60 sek/stran', rest: '10 sek', rpe: 'Razteg' },
            { id: 'hip-flexor', name: 'Hip Flexor (po sedenju)', sets: 1, reps: '90 sek/stran', rest: '15 sek', rpe: 'Razteg' },
            { id: 'cobra-stretch', name: 'Cobra (ekstenzija hrbta)', sets: 3, reps: '30 sek', rest: '15 sek', rpe: 'Razteg' }
          ]
        },
        {
          name: '😴 Pred spanjem: Sprostitev (10 min)',
          exercises: [
            { id: '478-breathing', name: '4-7-8 Dihanje (4 cikli)', sets: 4, reps: '19 sek cikel', rest: '5 sek', rpe: 'Sprostitev' },
            { id: 'childs-pose', name: 'Childs Pose (z dihanjem)', sets: 1, reps: '2 min', rest: '-', rpe: 'Sprostitev' },
            { id: 'figure-4', name: 'Figure-4 v postelji', sets: 1, reps: '90 sek/stran', rest: '15 sek', rpe: 'Sprostitev' },
            { id: 'spinal-twist', name: 'Spinal Twist', sets: 1, reps: '90 sek/stran', rest: '15 sek', rpe: 'Sprostitev' }
          ]
        },
        {
          name: '📋 Hubermanovi protokoli',
          exercises: [
            { id: 'plank', name: '🔥 Akutni stres → Physiological Sigh × 1-3', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '🎯 Fokus → Box Breathing 4-4-4-4', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '⚡ Energija → Wim Hof Method', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '😴 Spanje → 4-7-8 Dihanje', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '🪑 Vsako uro: 2 min microbreak', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '👃 Diši skozi NOS ves dan (default)', sets: 1, reps: '-', rest: '-', rpe: 'Pravilo' },
            { id: 'plank', name: '⚠️ Wim Hof samo varno (ne med vožnjo!)', sets: 1, reps: '-', rest: '-', rpe: 'Varnost' }
          ]
        }
      ]
    },
    germanVolume: {
      id: 'germanVolume',
      name: 'GVT - 10×10 (German Volume)',
      author: 'Charles Poliquin (legendarni trener)',
      level: 'Napredno',
      duration: '5 dni / teden',
      goal: 'Šokirana hipertrofija',
      science: 'German Volume Training - 10 serij × 10 ponovitev z 60% 1RM. Po raziskavah Amirthalingama (2017) GVT povzroča izjemno mišično hipertrofijo skozi metabolični stres in volumen. SAMO za 4-6 tednov - ni za dolgoročno uporabo!',
      color: 'from-red-600 to-orange-700',
      icon: '🔥',
      days: [
        {
          name: 'Pon: Prsi & Hrbet',
          exercises: [
            { id: 'bench', name: 'Klop s palico (60% 1RM)', sets: 10, reps: '10', rest: '90 sek', rpe: 'RPE 9 do konca' },
            { id: 'row', name: 'Vlek s palico (60% 1RM)', sets: 10, reps: '10', rest: '90 sek', rpe: 'RPE 9 do konca' },
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 3, reps: '10-12', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'lat-pull', name: 'Vlek na škripcu', sets: 3, reps: '10-12', rest: '60 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Tor: Noge & Trup',
          exercises: [
            { id: 'squat', name: 'Počep (60% 1RM)', sets: 10, reps: '10', rest: '90 sek', rpe: 'RPE 9 do konca' },
            { id: 'leg-curl', name: 'Upogib nog leže (60% 1RM)', sets: 10, reps: '10', rest: '90 sek', rpe: 'RPE 9 do konca' },
            { id: 'calf', name: 'Dvigi na prste', sets: 3, reps: '15-20', rest: '60 sek', rpe: 'RPE 9' },
            { id: 'plank', name: 'Plank', sets: 3, reps: '60 sek', rest: '60 sek', rpe: 'RPE 9' }
          ]
        },
        {
          name: 'Čet: Roke & Ramena',
          exercises: [
            { id: 'tricep-push', name: 'Triceps potisk (60% 1RM)', sets: 10, reps: '10', rest: '90 sek', rpe: 'RPE 9 do konca' },
            { id: 'curl', name: 'Biceps s palico (60% 1RM)', sets: 10, reps: '10', rest: '90 sek', rpe: 'RPE 9 do konca' },
            { id: 'lateral', name: 'Stranski dvigi', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 8' },
            { id: 'face-pull', name: 'Face Pull', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 8' }
          ]
        },
        {
          name: 'Pet: Lažji dan (Recovery)',
          exercises: [
            { id: 'incline-db', name: 'Vlek z ročkami pod kotom', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 7' },
            { id: 'pullup', name: 'Zgibi', sets: 3, reps: '8-10', rest: '90 sek', rpe: 'RPE 7' },
            { id: 'ohp', name: 'Ramenski potisk z ročkami', sets: 3, reps: '10-12', rest: '90 sek', rpe: 'RPE 7' },
            { id: 'lateral', name: 'Stranski dvigi', sets: 3, reps: '12-15', rest: '60 sek', rpe: 'RPE 8' }
          ]
        }
      ]
    }
  };

  // Vaje s slikovnimi demonstracijami (SVG ilustracije)
  const exerciseDatabase = {
    'bench': {
      name: 'Klop s palico (Bench Press)',
      muscleGroups: ['Prsi', 'Triceps', 'Sprednja rama'],
      difficulty: 'Srednje',
      equipment: 'Palica + klop',
      tips: [
        'Lopatice stisni skupaj in jih potegni navzdol',
        'Stopala trdno na tleh, lahek lok v ledvenem delu',
        'Palica naj se dotakne prsi v višini bradavic',
        'Komolci pod kotom 45-75° glede na trup',
        'Izdihni med potiskom navzgor'
      ],
      science: 'Raziskave (Saeterbakken et al., 2017) kažejo, da je bench press eden najučinkovitejših načinov za razvoj prsnih mišic. Optimalna izvedba s polno amplitudo gibanja maksimira hipertrofijo.',
      common_mistakes: [
        'Odbijanje palice od prsi',
        'Razširjeni komolci (poškodba ramen)',
        'Dvigovanje zadnjice s klopi'
      ],
      imageName: 'Barbell_Bench_Press_-_Medium_Grip',
      svg: 'bench'
    },
    'squat': {
      name: 'Počep s palico (Back Squat)',
      muscleGroups: ['Kvadriceps', 'Zadnjica', 'Hrbet'],
      difficulty: 'Težko',
      equipment: 'Palica + stojalo',
      tips: [
        'Palica leži na zgornjem trapezu (high bar) ali zadnji rami (low bar)',
        'Stopala v širini ramen, prsti rahlo navzven',
        'Spuščaj se kot bi sedel na stol zadaj',
        'Kolena sledijo smeri prstov',
        'Spusti se vsaj do paralele (stegna pod kotom 90°)',
        'Ohrani nevtralno hrbtenico'
      ],
      science: 'Po Schoenfeldovih raziskavah (2010) globok počep aktivira več mišičnih vlaken in povzroča večjo hipertrofijo kot polovični počep. Galpin priporoča počep kot temelj vsakega programa.',
      common_mistakes: [
        'Kolena padejo navznoter',
        'Predklon (butt wink)',
        'Premajhna globina'
      ],
      imageName: 'Barbell_Full_Squat',
      svg: 'squat'
    },
    'deadlift': {
      name: 'Mrtvi dvig (Deadlift)',
      muscleGroups: ['Zadnjica', 'Hrbet', 'Zadnja stegna'],
      difficulty: 'Težko',
      equipment: 'Palica',
      tips: [
        'Palica nad sredino stopala',
        'Stopala v širini bokov',
        'Roke nekoliko širše od nog',
        'Hrbet RAVEN - nikoli ukrivljen',
        'Začni s potiskom skozi tla',
        'Palica drsi po nogah navzgor',
        'Na vrhu stisni zadnjico, ne pretirano se naslanjaj nazaj'
      ],
      science: 'Mrtvi dvig je po Galpinovih besedah "kralj vaj" za razvoj zadnje verige. Aktivira največ mišičnih skupin hkrati in je najbolj funkcionalna vaja za vsakdanje življenje.',
      common_mistakes: [
        'Ukrivljen hrbet (NEVARNO!)',
        'Palica predaleč od telesa',
        'Hyperextension na vrhu'
      ],
      imageName: 'Barbell_Deadlift',
      svg: 'deadlift'
    },
    'ohp': {
      name: 'Ramenski potisk (Overhead Press)',
      muscleGroups: ['Ramena', 'Triceps', 'Trup'],
      difficulty: 'Srednje',
      equipment: 'Palica',
      tips: [
        'Palica leži na sprednjem delu ramen',
        'Stopala v širini bokov',
        'Komolci tik pod palico',
        'Stisni zadnjico in trup - ne ukrivljaj hrbta',
        'Potisni glavo skozi roke na vrhu',
        'Palica gre v ravni liniji navzgor'
      ],
      science: 'Stoječi ramenski potisk aktivira več stabilizatorjev kot sedeč (Saeterbakken & Fimland, 2013). Idealen za razvoj funkcionalne moči ramenskega obroča.',
      common_mistakes: [
        'Pretirano izlokavanje ledvenega dela',
        'Palica predaleč spredaj',
        'Prešibek trup'
      ],
      imageName: 'Standing_Military_Press',
      svg: 'ohp'
    },
    'pullup': {
      name: 'Zgibi (Pull-ups)',
      muscleGroups: ['Hrbet (latissimus)', 'Biceps', 'Zadnja rama'],
      difficulty: 'Težko',
      equipment: 'Drog za zgibe',
      tips: [
        'Vis z iztegnjenima rokama',
        'Lopatice stisni navzdol PRED dvigom',
        'Vlek z lopatic, ne samo z rokami',
        'Brada gre nad drog',
        'Kontroliran spust (2-3 sekunde)',
        'Polna amplituda gibanja'
      ],
      science: 'Zgibi so po raziskavah najboljša vaja za razvoj širine hrbta. Aktivirajo latissimus dorsi do 117% MVC (Lehman et al., 2004) - več kot katerakoli druga vaja.',
      common_mistakes: [
        'Nepopolna amplituda',
        'Zaganjanje s telesom (kipping)',
        'Prevelik prijem'
      ],
      imageName: 'Pullups',
      svg: 'pullup'
    },
    'row': {
      name: 'Vlek s palico (Barbell Row)',
      muscleGroups: ['Hrbet', 'Biceps', 'Zadnja rama'],
      difficulty: 'Srednje',
      equipment: 'Palica',
      tips: [
        'Predklon ~45°',
        'Hrbet raven, prsi navzven',
        'Vlek palico proti spodnjemu delu prsi',
        'Komolci ob telesu',
        'Stisni lopatice na vrhu',
        'Kontroliran spust'
      ],
      science: 'Horizontalni vlek je esencialen za uravnotežen razvoj hrbta. Pomaga preprečiti zaobljeno držo (Schoenfeld, 2011).',
      common_mistakes: [
        'Preveč pokončen položaj',
        'Uporaba zagonskega gibanja',
        'Vlek z rokami namesto z lopaticami'
      ],
      imageName: 'Bent_Over_Barbell_Row',
      svg: 'row'
    },
    'incline-db': {
      name: 'Vlek z ročkami na klopi pod kotom',
      muscleGroups: ['Zgornje prsi', 'Triceps', 'Sprednja rama'],
      difficulty: 'Srednje',
      equipment: 'Ročke + klop pod kotom',
      tips: [
        'Klop pod kotom 30-45°',
        'Ročke nad ramenskimi sklepi',
        'Komolci pod kotom 45-60°',
        'Polna amplituda gibanja',
        'Stisni prsi na vrhu'
      ],
      science: 'Inkline press z ročkami aktivira zgornji del prsi 30% bolj kot ravni bench press (Trebs et al., 2010).',
      common_mistakes: [
        'Prestrm naklon (>45°) - rama prevzame delo',
        'Predaleč navzdol - poškodba ramen'
      ],
      imageName: 'Incline_Dumbbell_Press',
      svg: 'incline-db'
    },
    'lateral': {
      name: 'Stranski dvigi (Lateral Raises)',
      muscleGroups: ['Stranska rama'],
      difficulty: 'Lahko',
      equipment: 'Ročke',
      tips: [
        'Rahlo upognjene komolce',
        'Dvigaj z lopatic, ne z vratu',
        'Ročke do višine ramen',
        'Mali prsti rahlo nagnjeni navzgor',
        'Kontroliran spust 2-3 sek'
      ],
      science: 'Izolacijska vaja za stransko ramo - ključno za "okroglo" ramo. Optimalno z lažjimi utežmi in več ponovitvami (12-20).',
      common_mistakes: [
        'Pretežke uteži',
        'Dvig do vrha (trapezius prevzame delo)',
        'Zaganjanje'
      ],
      imageName: 'Side_Lateral_Raise',
      svg: 'lateral'
    },
    'tricep-push': {
      name: 'Triceps potisk na škripcu',
      muscleGroups: ['Triceps'],
      difficulty: 'Lahko',
      equipment: 'Škripec + vrv ali palica',
      tips: [
        'Komolci ob telesu, fiksirani',
        'Samo podlaket se giblje',
        'Polna ekstenzija na dnu',
        'Kontroliran povratek',
        'Rahlo predkloni se za boljši razteg'
      ],
      science: 'Pri vrv prijemu lahko bolj aktivno aktiviraš dolgo glavo tricepsa s razprtjem na dnu.',
      common_mistakes: [
        'Komolci se odmaknejo od telesa',
        'Uporaba telesa za pomoč'
      ],
      imageName: 'Triceps_Pushdown',
      svg: 'tricep-push'
    },
    'curl': {
      name: 'Biceps z ročkami (Dumbbell Curl)',
      muscleGroups: ['Biceps', 'Brachialis'],
      difficulty: 'Lahko',
      equipment: 'Ročke',
      tips: [
        'Komolci ob telesu',
        'Supinacija (zasuk dlani navzgor) med dvigovanjem',
        'Stisni biceps na vrhu',
        'Kontroliran spust 2-3 sek',
        'Polna amplituda'
      ],
      science: 'Supinacija med curl-om dodatno aktivira biceps brachii (Oliveira et al., 2009).',
      common_mistakes: [
        'Zaganjanje s trupom',
        'Komolci gredo naprej',
        'Nepopolna amplituda'
      ],
      imageName: 'Dumbbell_Bicep_Curl',
      svg: 'curl'
    },
    'rdl': {
      name: 'Rumunski mrtvi dvig (RDL)',
      muscleGroups: ['Zadnja stegna', 'Zadnjica', 'Spodnji hrbet'],
      difficulty: 'Srednje',
      equipment: 'Palica ali ročke',
      tips: [
        'Rahlo upognjena kolena',
        'Potisk bokov nazaj (hip hinge)',
        'Hrbet raven',
        'Palica drsi po stegnih',
        'Spusti se dokler čutiš razteg v zadnjih stegnih',
        'Stisni zadnjico za vstajanje'
      ],
      science: 'RDL je primarna vaja za hipertrofijo zadnjih stegen in zadnjice. Bolj učinkovit od konvencionalnega mrtvega dviga za te mišične skupine.',
      common_mistakes: [
        'Počep namesto hip hinge',
        'Ukrivljen hrbet',
        'Prevelika globina (preden se zadnja stegna napnejo)'
      ],
      imageName: 'Romanian_Deadlift',
      svg: 'rdl'
    },
    'leg-press': {
      name: 'Stiskalnica za noge (Leg Press)',
      muscleGroups: ['Kvadriceps', 'Zadnjica', 'Zadnja stegna'],
      difficulty: 'Lahko',
      equipment: 'Stiskalnica za noge',
      tips: [
        'Stopala v širini ramen na sredini ploščadi',
        'Spusti utež dokler so kolena pod kotom 90°',
        'Kolena sledijo smeri prstov',
        'NIKOLI ne zakleni kolen na vrhu',
        'Zadnjica trdno na sedežu'
      ],
      science: 'Odlična vaja za hipertrofijo nog z manjšim stresom na hrbtenici kot počep.',
      common_mistakes: [
        'Premajhna globina',
        'Dvigovanje zadnjice s sedeža',
        'Zaklepanje kolen'
      ],
      imageName: 'Leg_Press',
      svg: 'leg-press'
    },
    'leg-curl': {
      name: 'Upogib nog leže (Leg Curl)',
      muscleGroups: ['Zadnja stegna'],
      difficulty: 'Lahko',
      equipment: 'Stroj za leg curl',
      tips: [
        'Boki trdno na blazini',
        'Iztegnjene noge na začetku',
        'Upogni do popolnega kontrakta',
        'Kontroliran spust 2-3 sek',
        'Stopala fleksirana ali nevtralna'
      ],
      science: 'Izolacijska vaja za zadnja stegna, dopolnjuje sestavljene vaje (RDL, deadlift).',
      common_mistakes: [
        'Dvig bokov med vajo',
        'Nepopolna amplituda',
        'Prehitra izvedba'
      ],
      imageName: 'Lying_Leg_Curls',
      svg: 'leg-curl'
    },
    'leg-ext': {
      name: 'Iztegovanje nog sede (Leg Extension)',
      muscleGroups: ['Kvadriceps'],
      difficulty: 'Lahko',
      equipment: 'Stroj za leg extension',
      tips: [
        'Hrbet na blazini',
        'Boki fiksirani',
        'Polna ekstenzija na vrhu',
        'Stisni kvadriceps 1 sek',
        'Kontroliran spust'
      ],
      science: 'Optimalna izolacijska vaja za rectus femoris in vse glave kvadricepsa.',
      common_mistakes: [
        'Predaleč nazaj na vrhu',
        'Prehitra izvedba',
        'Pretežke uteži'
      ],
      imageName: 'Leg_Extensions',
      svg: 'leg-ext'
    },
    'calf': {
      name: 'Dvigi na prste (Calf Raises)',
      muscleGroups: ['Meča (gastrocnemius, soleus)'],
      difficulty: 'Lahko',
      equipment: 'Smith machine ali stiskalnica',
      tips: [
        'Polna amplituda - razteg na dnu, kontrakt na vrhu',
        'Drži pozicijo 1 sek na vrhu',
        'Kontroliran spust 2-3 sek',
        'Visoke ponovitve (10-20)'
      ],
      science: 'Meča potrebujejo VELIK volumen in razteg za rast (Schoenfeld, 2020). Velik delež počasnih vlaken.',
      common_mistakes: [
        'Premajhna amplituda',
        'Prehitri "bouncing" gibi',
        'Premajhen volumen'
      ],
      imageName: 'Standing_Calf_Raises',
      svg: 'calf'
    },
    'lat-pull': {
      name: 'Vlek na škripcu (Lat Pulldown)',
      muscleGroups: ['Latissimus', 'Biceps'],
      difficulty: 'Lahko',
      equipment: 'Škripec',
      tips: [
        'Širok prijem',
        'Rahlo se nagni nazaj',
        'Vlek do zgornjega dela prsi',
        'Lopatice stisni dol in skupaj',
        'Komolci gredo k telesu'
      ],
      science: 'Odlična alternativa zgibom za začetnike. Aktivira lat enako kot pullup z manjšo težo (Andersen et al., 2014).',
      common_mistakes: [
        'Vlek za vrat (poškodba ramen)',
        'Pretiran nagib nazaj',
        'Vlek z rokami namesto z lopaticami'
      ],
      imageName: 'Wide-Grip_Lat_Pulldown',
      svg: 'lat-pull'
    },
    'face-pull': {
      name: 'Face Pull',
      muscleGroups: ['Zadnja rama', 'Trapez', 'Rotatorji'],
      difficulty: 'Lahko',
      equipment: 'Škripec + vrv',
      tips: [
        'Škripec v višini obraza',
        'Vlek vrvi proti obrazu',
        'Komolci v višini ramen',
        'Zunanja rotacija ramen na koncu',
        'Stisni lopatice'
      ],
      science: 'Esencialna vaja za zdravje ramen in protiutež bench pressu. Krepi zadnjo ramo in stabilizatorje (Reinold et al., 2009).',
      common_mistakes: [
        'Komolci padejo nizko',
        'Premajhna teža za pravilno tehniko',
        'Brez zunanje rotacije'
      ],
      imageName: 'Face_Pull',
      svg: 'face-pull'
    },
    'hammer': {
      name: 'Hammer Curl',
      muscleGroups: ['Brachialis', 'Brachioradialis', 'Biceps'],
      difficulty: 'Lahko',
      equipment: 'Ročke',
      tips: [
        'Nevtralni prijem (palca navzgor)',
        'Komolci ob telesu',
        'Brez rotacije',
        'Polna amplituda',
        'Kontroliran spust'
      ],
      science: 'Hammer curl bolj aktivira brachialis kot standardni curl, kar dodaja debelino roki (Marcolin et al., 2018).',
      common_mistakes: [
        'Zaganjanje',
        'Rotacija dlani'
      ],
      imageName: 'Hammer_Curls',
      svg: 'hammer'
    },
    'overhead-tri': {
      name: 'Triceps razteg nad glavo',
      muscleGroups: ['Triceps (dolga glava)'],
      difficulty: 'Lahko',
      equipment: 'Ročka ali škripec',
      tips: [
        'Roke iztegnjene nad glavo',
        'Komolci blizu glave',
        'Spusti utež za glavo',
        'Polna ekstenzija na vrhu',
        'Kontroliran povratek'
      ],
      science: 'Najboljša vaja za dolgo glavo tricepsa, ki je v drugih vajah pogosto premalo aktivirana (Maeo et al., 2022).',
      common_mistakes: [
        'Komolci se razprejo',
        'Pretežke uteži',
        'Nepopolna amplituda'
      ],
      imageName: 'Seated_Triceps_Press',
      svg: 'overhead-tri'
    },
    'plank': {
      name: 'Plank',
      muscleGroups: ['Trup', 'Trebušne mišice', 'Hrbet'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Komolci pod ramenami',
        'Telo v ravni liniji od glave do pet',
        'Stisni zadnjico in trebuh',
        'Diši normalno',
        'Brada rahlo navzdol'
      ],
      science: 'Izometrične vaje trupa so ključne za stabilnost hrbtenice in prevencijo poškodb (McGill, 2017).',
      common_mistakes: [
        'Spuščanje bokov',
        'Dvigovanje zadnjice',
        'Zadrževanje diha'
      ],
      imageName: 'Plank',
      svg: 'plank'
    },
    'hip-thrust': {
      name: 'Hip Thrust (s palico)',
      muscleGroups: ['Zadnjica (gluteus maximus)', 'Zadnja stegna'],
      difficulty: 'Srednje',
      equipment: 'Palica + klop',
      tips: [
        'Zgornji hrbet in lopatice na klopi',
        'Stopala v širini ramen, kolena pod kotom 90° na vrhu',
        'Palica preko bokov (uporabi blazino!)',
        'Potisk skozi pete - dvig bokov do popolne ekstenzije',
        'Stisni zadnjico 1-2 sek na vrhu',
        'Brada rahlo navzdol, NE iztegovati vratu nazaj',
        'Nevtralna ali rahla zadnja nagnjenost medenice'
      ],
      science: 'Hip thrust je vajo izumil dr. Bret Contreras leta 2006. EMG študije (Contreras et al., 2015) kažejo, da hip thrust aktivira zadnjico 1.5-3x bolj kot tradicionalni počep. Najučinkovitejša vaja za hipertrofijo gluteus maximus.',
      common_mistakes: [
        'Pretirano izlokavanje hrbta na vrhu',
        'Stopala preblizu/predaleč',
        'Dvigovanje vratu navzgor',
        'Brez popolne ekstenzije bokov'
      ],
      imageName: 'Barbell_Glute_Bridge',
      svg: 'hip-thrust'
    },
    'power-clean': {
      name: 'Power Clean',
      muscleGroups: ['Trapezius', 'Hrbet', 'Noge', 'Trup', 'Ramena'],
      difficulty: 'Težko',
      equipment: 'Olimpijska palica',
      tips: [
        'Začetni položaj kot pri mrtvem dvigu',
        'Hrbet raven, prsa navzven',
        'Eksplozivni potisk skozi tla',
        'Palica drsi po stegnih',
        'Hitri "tripple extension" (kolena, boki, gležnji)',
        'Globok počep pod palico, sprejem na ramenih',
        'Komolci hitro naprej, palica leži na sprednjih ramenih'
      ],
      science: 'Olimpijski dvig, ključen v Rippetoejevem programu Starting Strength. Razvija eksplozivnost, moč in koordinacijo. Aktivira več mišic hkrati kot katera koli druga vaja - "kralj atletskih dvigov" (Rippetoe, Starting Strength 3rd ed.).',
      common_mistakes: [
        'Ukrivljen hrbet (NEVARNO!)',
        'Premajhna eksplozija',
        'Curl s komolci namesto pull-a',
        'Palica predaleč od telesa'
      ],
      imageName: 'Clean_from_Blocks',
      svg: 'power-clean'
    },
    'curl-up': {
      name: 'McGill Curl-Up',
      muscleGroups: ['Rectus abdominis', 'Globoki stabilizatorji'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Lezi na hrbet, ena noga upognjena, druga iztegnjena',
        'Roke pod ledveni del hrbta (ohranja nevtralni lok)',
        'Brada rahlo navzdol proti vratu',
        'Dvigni samo glavo in zgornji del lopatic 1-2 cm',
        'NIKAKRŠNEGA gibanja v ledvenem delu',
        'Aktivni stisk trebušnih mišic',
        'Hold 8-10 sekund, ne počepi gor in dol'
      ],
      science: 'Po dr. Stuart McGill (Univ. Waterloo, 30+ let raziskav hrbtenice): tradicionalni "sit-ups" povzročajo do 3,300N kompresijske sile na ledveno hrbtenico - blizu meje za poškodbo (NIOSH). McGill Curl-Up doseže enako mišično aktivacijo z 50% manjšo obremenitvijo hrbtenice (McGill, Ultimate Back Fitness, 2017).',
      common_mistakes: [
        'Pretirano dvigovanje glave (vrat se napne)',
        'Ravna spodnja hrbtenica (mora ohraniti naravni lok)',
        'Drawing-in (vleči trebušnih navznoter) - napaka!',
        'Predolgi hold-i (>10 sek)'
      ],
      imageName: 'Crunches',
      svg: 'curl-up'
    },
    'side-plank': {
      name: 'Side Plank (McGill)',
      muscleGroups: ['Obliques', 'Quadratus lumborum', 'Gluteus medius'],
      difficulty: 'Srednje',
      equipment: 'Brez',
      tips: [
        'Komolec direktno pod ramo',
        'Stopala v "stagger" položaju (drug pred drugim, NE drug na drugem)',
        'Dvigni boke - od glave do gležnjev RAVNA črta',
        'Prosta roka na nasprotni rami ali na bokih',
        'Aktivni stisk trupa in zadnjice',
        'Vrat dolgi, brez stiskanja k rami',
        'Hold 8-10 sekund, dihaj normalno'
      ],
      science: 'Po McGill študijah: side plank aktivira quadratus lumborum (QL) in obliques z minimalno kompresijsko silo na hrbtenico. QL endurance je odličen napovednik tveganja za bolečine v križu (McGill et al., Spine, 1999).',
      common_mistakes: [
        'Spuščanje bokov',
        'Stopala drug na drugem (nestabilnost)',
        'Rame premaknjena k ušesu',
        'Zadrževanje diha'
      ],
      imageName: 'Side_Bridge',
      svg: 'side-plank'
    },
    'bird-dog': {
      name: 'Bird Dog (McGill)',
      muscleGroups: ['Erector spinae', 'Multifidus', 'Gluteus', 'Trup'],
      difficulty: 'Srednje',
      equipment: 'Brez',
      tips: [
        'Pozicija "all-fours": roke pod rameni, kolena pod boki',
        'Nevtralna hrbtenica (rahlo lok, ne ravno)',
        'Aktivno potisni tla stran z rokama (T-spine aktivacija)',
        'Iztegni nasprotno roko in nogo POČASI',
        'Boki ostanejo VODORAVNI (ne zasukaj)',
        'Roka in noga v isti liniji s telesom',
        'Hold 8-10 sek, "zameti" pod telo med ponovitvami',
        'Napredna verzija: "kvadrat" z roko/nogo'
      ],
      science: 'Bird dog aktivira spinalne ekstenzorje (multifidus, longissimus) in stabilizatorje brez kompresije hrbtenice. Edina vaja, ki istočasno trenira anti-rotacijo, anti-fleksijo in stabilnost (McGill, "Back Mechanic" 2015). Po McGill: "Najboljša vaja za zdravje ledvene hrbtenice."',
      common_mistakes: [
        'Sukanje bokov',
        'Pretirano dvigovanje noge (nad raven trupa)',
        'Zaobljen ali preveč iztegnjen hrbet',
        'Hitra izvedba'
      ],
      imageName: 'Kneeling_Hip_Flexor',
      svg: 'bird-dog'
    },
    'dead-bug': {
      name: 'Dead Bug',
      muscleGroups: ['Trup', 'Stabilizatorji ledvene hrbtenice'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Lezi na hrbet, roke iztegnjene proti stropu',
        'Kolena upognjena pod kotom 90° ("table-top")',
        'Spodnji del hrbta pritisnjen v tla',
        'Počasi spusti nasprotno roko in nogo',
        'Brez gibanja v ledvenem delu - to je KLJUČ',
        'Aktivni izdih ob spuščanju',
        'Vrni se v začetni položaj nadzorovano'
      ],
      science: 'Dead bug je odličen "anti-extension" core trening. Aktivira globoki transversus abdominis brez stresa na ledveno hrbtenico. Idealna alternativa sit-ups (Vera-Garcia et al., 2007 - EMG study).',
      common_mistakes: [
        'Lok v spodnjem hrbtu (mora biti pritisnjen v tla)',
        'Prehitra izvedba',
        'Roka/noga prenizko (preveliki hrbtni stres)',
        'Zadrževanje diha'
      ],
      imageName: 'Crunch_-_Hands_Overhead',
      svg: 'dead-bug'
    },
    'pallof-press': {
      name: 'Pallof Press',
      muscleGroups: ['Obliques', 'Stabilizatorji trupa'],
      difficulty: 'Lahko',
      equipment: 'Škripec ali elastika',
      tips: [
        'Stoji bočno na škripec/elastiko',
        'Stopala v širini ramen',
        'Drži ročko na sredini prsi',
        'Iztegni roke naprej (proti notranjosti)',
        'NE dovoli, da te zasuče proti škripcu',
        'Aktivni stisk trupa proti rotaciji',
        'Hold 1-2 sek na koncu, vrni nadzorovano'
      ],
      science: 'Anti-rotacijska vaja - trenira sposobnost trupa, da preprečuje rotacijo. Po McGill in Andersson (2001) je anti-rotacijska moč ključna za prevencijo poškodb hrbtenice in atletsko zmogljivost.',
      common_mistakes: [
        'Premajhna razdalja od škripca (premalo upora)',
        'Premočan upor (telo se zasuka)',
        'Brez stiska zadnjice'
      ],
      imageName: 'Standing_Cable_Wood_Chop',
      svg: 'pallof-press'
    },
    'split-squat': {
      name: 'Bolgarski Split Squat',
      muscleGroups: ['Kvadriceps', 'Zadnjica', 'Gluteus medius'],
      difficulty: 'Srednje',
      equipment: 'Klop + ročke (opcijsko)',
      tips: [
        'Zadnja noga na klopi (pod kotom 30-45°)',
        'Sprednja noga ~60-90 cm pred klopjo',
        'Trup pokončen, rahlo nagnjen naprej',
        'Spusti se naravnost navzdol (NE naprej)',
        'Sprednje koleno gre nad gleženj, ne čez prste',
        'Zadnja koleno proti tlom (skoraj se dotakne)',
        'Dvigni se preko sprednje pete'
      ],
      science: 'Po dr. Mike Boyle: "Single-leg trening je BOLJŠI od bilateralnega za atlete." Aktivira gluteus medius in stabilizatorje boka, ki so pri bilateralih vajah zanemarjeni. Uravnoteži tudi mišice med levo in desno stranjo (Boyle, "New Functional Training for Sports", 2016).',
      common_mistakes: [
        'Sprednja noga preblizu klopi (koleno čez prste)',
        'Trup nagnjen preveč naprej',
        'Zadnja noga prevzema preveč teže',
        'Premajhna globina'
      ],
      imageName: 'Bulgarian_Split_Squat',
      svg: 'split-squat'
    },
    'sl-rdl': {
      name: 'Single-Leg RDL',
      muscleGroups: ['Zadnja stegna', 'Zadnjica', 'Gluteus medius', 'Stabilizatorji'],
      difficulty: 'Težko',
      equipment: 'Ročke ali kettlebell',
      tips: [
        'Stoj na eni nogi, druga rahlo nazaj',
        'Hold ročke pred telesom',
        'Hip hinge - boki nazaj, telo naprej',
        'Zadnja noga gre v ravni liniji s telesom',
        'Hrbet RAVEN, ramena potegni nazaj',
        'Zniži dokler je telo paralelno s tlemi',
        'Stisni zadnjico za vstajanje',
        'Drži ravnotežje s pomočjo gluteus medius'
      ],
      science: 'Boylova najljubša vaja za prevencijo poškodb zadnjih stegen. Trenira hip hinge vzorec brez preobremenitve hrbtenice. Po Boyle (2018): "Če obvladaš SL RDL, bodo tvoja zadnja stegna uporabna v vsakem športu."',
      common_mistakes: [
        'Ukrivljen hrbet',
        'Sukanje bokov (boki morajo biti vodoravni)',
        'Ne dovolj globoko',
        'Stojna noga preveč iztegnjena (mora biti rahlo upognjena)'
      ],
      imageName: 'Single-Leg_Stiff-Legged_Deadlift',
      svg: 'sl-rdl'
    },
    'goblet-squat': {
      name: 'Goblet Squat',
      muscleGroups: ['Kvadriceps', 'Zadnjica', 'Trup'],
      difficulty: 'Lahko',
      equipment: 'Ročka ali kettlebell',
      tips: [
        'Drži ročko/KB pred prsmi z obema rokama',
        'Komolci pod ročko, blizu telesa',
        'Stopala v širini ramen, prsti rahlo navzven',
        'Spuščaj se kontrolirano',
        'Globina: stegna pod paralelo (komolci v notranjosti kolen)',
        'Pokončen trup',
        'Dvigni se skozi pete'
      ],
      science: 'Goblet squat je perfekten za učenje pravilnega počepa. Po Dan John (in citira Boyle): "Najboljša pripravljalna vaja za sestavljeni počep. Ročka spredaj sili trup pokončno - ne moreš počepiti narobe."',
      common_mistakes: [
        'Pete se dvigujejo s tal',
        'Kolena padajo navznoter',
        'Prevelik nagib trupa naprej'
      ],
      imageName: 'Goblet_Squat',
      svg: 'goblet-squat'
    },
    'foam-roll': {
      name: 'Foam Rolling (Self-Myofascial)',
      muscleGroups: ['Vse glavne mišične skupine'],
      difficulty: 'Lahko',
      equipment: 'Foam roller',
      tips: [
        '10 počasnih rolanj na vsako mišično skupino',
        'Uporabi za: meča, kvadriceps, ITB, glute, lat',
        'NE rolaj spodnjega hrbta (ledveni del)',
        'NE rolaj sklepov, samo mišice',
        'Pri bolečih točkah ostani 20-30 sek',
        'Diši globoko, sprosti mišico',
        'Pred treningom: 30 sek/skupina; po treningu: 1-2 min'
      ],
      science: 'Po dr. Mike Boyle: "Foam roller razvozla mišične vozle, kot bi razvozlal vrv. To omogoča pravilno raztezanje in zmanjša tveganje poškodb." Raziskave (Beardsley & Škarabot, 2015) potrjujejo izboljšanje gibljivosti za 10-15% takoj po rolanju.',
      common_mistakes: [
        'Rolanje ledvenega dela hrbta (NEVARNO!)',
        'Prehitri gibi',
        'Premočan pritisk pri bolečini'
      ],
      imageName: 'Foam_Roll',
      svg: 'foam-roll'
    },
    'world-greatest': {
      name: 'Worlds Greatest Stretch',
      muscleGroups: ['Boki', 'Kvadriceps', 'Trup', 'T-spine'],
      difficulty: 'Srednje',
      equipment: 'Brez',
      tips: [
        'Začni v plank poziciji',
        'Stopalo levo NAPREJ ob roki (lunge pozicija)',
        'Spusti komolec proti tlu',
        'Razteg 2-3 sek',
        'Dvigni isto roko proti stropu (T-spine rotacija)',
        'Pogled sledi roki',
        'Vrni roko, ponovi z drugo nogo',
        '5-8 ponovitev na vsako stran'
      ],
      science: 'Po Boyle: "Najboljša 1 vaja za ogrevanje atletov." Aktivira hip flexor, sprosti zadnja stegna, mobilizira torakalno hrbtenico (T-spine) - vse v eni vaji. Idealno pred vsakim treningom (Boyle, "Functional Training for Sports", 2016).',
      common_mistakes: [
        'Premajhna globina lunga',
        'Komolec ne gre dovolj nizko',
        'Rotacija samo z ramo (mora biti T-spine)'
      ],
      imageName: 'Spider_Crawl',
      svg: 'world-greatest'
    },
    'hip-flexor': {
      name: 'Hip Flexor Stretch (Couch)',
      muscleGroups: ['Hip flexor', 'Kvadriceps'],
      difficulty: 'Lahko',
      equipment: 'Klop ali zid',
      tips: [
        'Pokleni pred klopjo, zadnja noga gor (stopalo na klopi)',
        'Sprednja noga upognjena pod kotom 90°',
        'Trup pokončen',
        'Stisni ZADNJICO (ključno!)',
        'Dvigni isto roko (kot zadnja noga) gor',
        'Razteg občutiš v sprednjem delu boka',
        'Hold 30-60 sek na vsako stran',
        '2-3 setov dnevno (sedimo preveč!)'
      ],
      science: 'Hip flexor sediti 8h/dan postane krajši, kar povzroča nagnjenost medenice naprej (anterior pelvic tilt). To vodi v bolečine v križu. Couch stretch je po Kelly Starrettu ("Becoming a Supple Leopard") najbolj učinkovita vaja za vrnitev hipa v nevtralni položaj.',
      common_mistakes: [
        'Brez stiska zadnjice (razteg ne deluje)',
        'Prevelik nagib trupa naprej',
        'Premalo časa drža'
      ],
      imageName: 'Kneeling_Hip_Flexor',
      svg: 'hip-flexor'
    },
    'thoracic-rotation': {
      name: 'Thoracic Rotation (T-spine)',
      muscleGroups: ['T-spine', 'Rotatorji'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Pozicija "all-fours"',
        'Položi eno roko za glavo (komolec navzven)',
        'Rotiraj zgornji del telesa - komolec proti stropu',
        'Pogled sledi komolcu',
        'Vrni se in spusti komolec pod sebe (mimo druge roke)',
        '8-10 ponovitev na vsako stran',
        'Globoko dihanje med gibanjem'
      ],
      science: 'Po Boyle Joint-by-Joint pristopu: T-spine MORA biti gibljiv. Če ni, ledveni del kompenzira (kar povzroča bolečine!). T-spine rotacija je esencialna za zdravje hrbtenice in atletsko zmogljivost (Boyle, "Advances in Functional Training").',
      common_mistakes: [
        'Rotacija celotnega telesa namesto samo T-spine',
        'Boki se sukajo (boki morajo biti stabilni)',
        'Premajhna amplituda'
      ],
      imageName: 'Thoracic_Stretch',
      svg: 'thoracic-rotation'
    },
    'ankle-mobility': {
      name: 'Ankle Mobility (Knee-to-Wall)',
      muscleGroups: ['Gleženj', 'Soleus'],
      difficulty: 'Lahko',
      equipment: 'Zid',
      tips: [
        'Stoji obrnjen proti zidu, ena noga spredaj',
        'Sprednja noga 10-15 cm od zidu',
        'Potisni koleno proti zidu',
        'Peta MORA OSTATI na tleh',
        'Občutiš razteg v gležnju',
        '10-15 ponovitev na vsako stran',
        'Postopoma povečuj razdaljo od zidu'
      ],
      science: 'Slaba dorzifleksija gležnja je povezana z bolečinami v kolenih in križu. Po Boyle Joint-by-Joint: gleženj MORA biti gibljiv, sicer koleno ali bok kompenzirata. Test: koleno mora doseči zid, ko je peta 12+ cm stran (Endo et al., 2014).',
      common_mistakes: [
        'Peta se dviga (kompenzacija)',
        'Koleno gre navznoter',
        'Premalo ponovitev'
      ],
      imageName: 'Calf_Stretch_Hands_Against_Wall',
      svg: 'ankle-mobility'
    },
    'pigeon-stretch': {
      name: 'Pigeon Stretch (Boki)',
      muscleGroups: ['Boki', 'Glute medius', 'Piriformis'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Iz pozicije "all-fours" potegni eno koleno naprej',
        'Stopalo druge noge iztegnjeno nazaj',
        'Sprednje stegno pod kotom 45-90° glede na telo',
        'Trup pokončen ALI predklon naprej za globlji razteg',
        'Hold 60-90 sekund na vsako stran',
        'Diši globoko, sprosti boke',
        'PAILs (FRC): aktivno potisni stopalo v tla 10 sek',
        'RAILs: nato povleci medenico naprej za globlji razteg'
      ],
      science: 'Po dr. Andreo Spina (FRC): Pigeon stretch je ena najboljših vaj za boke. Z dodajanjem PAILs/RAILs izometričnih kontrakcij povečaš aktivno gibljivost - "usable mobility". Preprečuje bolečine v hrbtu zaradi tesnih bokov.',
      common_mistakes: [
        'Boki niso vodoravni (nagnjeni v stran)',
        'Razteg do bolečine (samo do meje)',
        'Premajhen čas drža (<30 sek)'
      ],
      imageName: 'Pigeon',
      svg: 'pigeon-stretch'
    },
    'cars-shoulder': {
      name: 'Shoulder CARs (FRC)',
      muscleGroups: ['Ramenski sklep', 'Rotatorska manšeta'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Stoji pokončno, druga roka stabilizira trup',
        'Aktivna roka začne ob telesu',
        'Počasi dvigaj roko naprej, navzgor, navznoter (kot ura)',
        'POMEMBNO: Drugi del telesa OSTAJA mirujoč',
        'Maksimalna aktivna amplituda - ne pasivna!',
        '5-10% napetosti v celotnem telesu',
        '2-3 polni krogi v obe smeri',
        'Vsak krog 30-60 sekund'
      ],
      science: 'CARs (Controlled Articular Rotations) je ključna FRC tehnika dr. Andreo Spine. Vsakodnevno izvajanje "umiva" sklepe s sinovialno tekočino, ohranja zdravje hrustanca in povečuje aktivno gibljivost. Po Spini: "CARs so kot zobotrebci za sklepe."',
      common_mistakes: [
        'Pasivni gibi namesto aktivnih',
        'Drugi deli telesa se gibajo',
        'Prehitra izvedba'
      ],
      imageName: 'Shoulder_CARs',
      svg: 'cars-shoulder'
    },
    'cars-hip': {
      name: 'Hip CARs (FRC)',
      muscleGroups: ['Kolčni sklep', 'Stabilizatorji boka'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Stoj na eni nogi (drži se za zid za ravnotežje)',
        'Drugo koleno dvigni do prsi',
        'Počasi premikaj koleno v stran (abdukcija)',
        'Nadaljuj v krog: koleno nazaj, sprostiš in vrneš naprej',
        'Boki ostanejo VODORAVNI - ne sukaj!',
        'Maksimalna aktivna amplituda',
        '2-3 krogi v vsaki smeri',
        'Brez bolečine, do meje gibljivosti'
      ],
      science: 'Hip CARs po dr. Andreo Spina: vsakodnevna rutina za zdravje kolčnega sklepa. Po Spini lahko ljudje ohranijo "young hips" do visoke starosti, če izvajajo CARs vsak dan. Esencialno za atletsko zmogljivost.',
      common_mistakes: [
        'Sukanje bokov',
        'Premajhna amplituda',
        'Hitri "swing" gibi namesto kontroliranih'
      ],
      imageName: 'Hip_CARs',
      svg: 'cars-hip'
    },
    'lat-stretch': {
      name: 'Lat Stretch (Hrbet)',
      muscleGroups: ['Latissimus dorsi', 'Tricep'],
      difficulty: 'Lahko',
      equipment: 'Drog ali zid',
      tips: [
        'Primi za drog ali zid s eno roko',
        'Boki se odmaknejo v nasprotno smer',
        'Občutiš razteg vzdolž celotne strani telesa',
        'Stopala v širini bokov',
        'Hold 45-60 sekund na vsako stran',
        'Globoko dihanje med raztegom',
        'Za globlji razteg: rahlo zarotiraj prsa stran'
      ],
      science: 'Lat stretch je esencialen po treningu pull (zgibi, vlek). Tesni latissimus moti pravilno držo in povzroča bolečine v rami. Razteg vzdrži 30+ sek za sproščanje fascij (Behm & Chaouachi, 2011).',
      common_mistakes: [
        'Premočan vlek (samo do meje)',
        'Predaleč v stran (poškodba ramena)',
        'Premalo časa drža'
      ],
      imageName: 'Lat_Stretch',
      svg: 'lat-stretch'
    },
    'pec-doorway': {
      name: 'Razteg prsi (Doorway)',
      muscleGroups: ['Pectoralis major/minor', 'Sprednja rama'],
      difficulty: 'Lahko',
      equipment: 'Vrata ali kot',
      tips: [
        'Postavi roki ob okvir vrat (komolca pod kotom 90°)',
        'Komolci v višini ramen (T-pozicija)',
        'Naredi korak naprej z eno nogo',
        'Občutiš razteg v prsih',
        '3 različne višine: nizko (zgornje prsi), sredina (srednje), visoko (spodnje)',
        'Hold 30-45 sek na vsaki višini',
        'Globoko dihanje za boljše sproščanje'
      ],
      science: 'Razteg prsi je nujen po push treningih in za pisarniške delavce. Tesni pectorali povzročajo "rounded shoulders" držo in slabo zdravje ramen. Po Page (2014) razteg pectoralisa minor povezan z zmanjšanjem bolečine v rami.',
      common_mistakes: [
        'Pretiran nagib naprej (preobremenitev rame)',
        'Komolec previsoko (neugodno za rotatorje)',
        'Premajhen čas drža'
      ],
      imageName: 'Pec_Stretch',
      svg: 'pec-doorway'
    },
    'childs-pose': {
      name: 'Childs Pose (Hrbet)',
      muscleGroups: ['Spodnji hrbet', 'Boki', 'Ramena'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Pokleni s koleni narazen, palca skupaj',
        'Sedi na pete',
        'Iztegni roke naprej, čelo proti tlom',
        'Spusti prsa proti tlom',
        'Globoko dihanje 1-2 minuti',
        'Razteg občutiš v hrbtu in bokih',
        'Variacija: roke v stran za stranski razteg'
      ],
      science: 'Klasična joga poza, znanstveno potrjena za sproščanje napetosti v ledvenem delu. Aktivira parasimpatični živčni sistem - idealna za regeneracijo po treningu in pred spanjem (Tyagi & Cohen, 2016).',
      common_mistakes: [
        'Zadnjica se dvigne s pete',
        'Zadrževanje diha',
        'Pretirano stiskanje vratu'
      ],
      imageName: 'Childs_Pose',
      svg: 'childs-pose'
    },
    'figure-4': {
      name: 'Figure-4 Stretch (Glute)',
      muscleGroups: ['Gluteus', 'Piriformis', 'Hip flexor'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Lezi na hrbet, kolena upognjena',
        'Postavi gleženj ene noge na koleno druge',
        'Z rokama primi spodnjo nogo (zadaj kolena)',
        'Potegni proti prsim - občutiš razteg v zadnjici',
        'Hold 60-90 sek na vsako stran',
        'Diši globoko za globlji razteg',
        'Glava in ramena ostanejo na tleh'
      ],
      science: 'Figure-4 stretch je najbolj učinkovit razteg za piriformis in gluteus. Tesni piriformis stiska sciatic živec - pogost vzrok bolečine v zadnjici, ki seva v nogo (Boyajian-O\'Neill et al., 2008).',
      common_mistakes: [
        'Glava se dvigne s tal',
        'Premajhen kot upogiba',
        'Premočno potiskanje (do bolečine)'
      ],
      imageName: 'Figure_4_Stretch',
      svg: 'figure-4'
    },
    'spinal-twist': {
      name: 'Spinal Twist (Hrbtenica)',
      muscleGroups: ['Hrbtenica', 'Obliques', 'Glute'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Lezi na hrbet, roke razširjene v T-pozicijo',
        'Pokrči kolena na 90°',
        'Spusti kolena v eno stran',
        'Glava obrnjena v nasprotno stran',
        'Ramena ostanejo na tleh',
        'Hold 60-90 sek na vsako stran',
        'Diši globoko - vsak izdih malo globlji'
      ],
      science: 'Spinal twist sprošča rotacijsko mobilnost hrbtenice (predvsem T-spine). Po Boyle Joint-by-Joint pristopu: T-spine MORA biti gibljiv, ker drugače kompenzirajo ledveni del ali ramena. Idealno po sedečem dnevu.',
      common_mistakes: [
        'Ramena se dvigujejo s tal',
        'Hitri gibi',
        'Premočno potiskanje kolen na tla'
      ],
      imageName: 'Spinal_Twist',
      svg: 'spinal-twist'
    },
    'cobra-stretch': {
      name: 'Cobra (Hrbtenica ekstenzija)',
      muscleGroups: ['Spodnji hrbet', 'Trebušne mišice', 'Hip flexor'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        'Lezi na trebuh, roke pod ramenami',
        'Komolci tik ob telesu',
        'Počasi se dvigni - roke iztegnjene',
        'Boki OSTAJAJO na tleh',
        'Pogled gor in nazaj',
        'Hold 30-60 sek',
        'Diši globoko, čuti razteg v trebuhu',
        '3-5 ponovitev'
      ],
      science: 'Cobra stretch (Bhujangasana) sprošča fleksorje bokov in trebušne mišice po dolgem sedenju. Po McKenzie metodi (1981) ekstenzija hrbtenice pomaga pri "discogenic" bolečinah v križu - če je bolečina v zadnjici/nogi, ne v križu.',
      common_mistakes: [
        'Boki se dvignejo s tal',
        'Pretiran lok v vratu',
        'Stiskanje dihanja'
      ],
      imageName: 'Cobra_Stretch',
      svg: 'cobra-stretch'
    },
    'physio-sigh': {
      name: 'Fiziološki vzdih (Physiological Sigh)',
      muscleGroups: ['Živčni sistem', 'Diafragma'],
      difficulty: 'Lahko',
      equipment: 'Brez (kjerkoli)',
      tips: [
        '1. Vdih skozi nos (globoko, napolni pljuča)',
        '2. KRATEK drugi vdih skozi nos (dopolnitev pljuč)',
        '3. DOLG izdih skozi usta (sprosti vse)',
        'Ponovi 1-3x za hitro pomiritev',
        'Ali 5 minut za globlji efekt',
        'Lahko delaš odprt oči, sredi sestanka',
        'Brez zvoka, neopazno - idealno v pisarni',
        'Drugi vdih je KLJUČEN - ne pozabi nanj!'
      ],
      science: 'Po dr. Andrew Hubermanu (Stanford) in dr. David Spiegelu - randomizirana študija z 114 udeleženci, objavljena v Cell Reports Medicine (2023): 5 min Physiological Sigh dnevno zniža stres bolj kot meditacija. Drugi kratki vdih napolni pljučne mešičke (alveole), ki so se sesedli, in pomaga izpustiti CO2. Dolgi izdih aktivira parasimpatični živčni sistem - "fastest way to calm down" (Huberman).',
      common_mistakes: [
        'Pozabiš na drugi vdih (manj učinkovito)',
        'Prekratek izdih',
        'Vdih skozi usta (mora biti skozi nos)'
      ],
      imageName: 'Physiological_Sigh',
      svg: 'physio-sigh'
    },
    'box-breathing': {
      name: 'Box Breathing (4-4-4-4)',
      muscleGroups: ['Živčni sistem', 'Fokus'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        '1. Vdih skozi nos (4 sekunde)',
        '2. Zadrži dih (4 sekunde)',
        '3. Izdih skozi usta (4 sekunde)',
        '4. Zadrži pljuča prazna (4 sekunde)',
        'Ponovi 4-8 ciklov (2-5 minut)',
        'Naprednejši: 5-5-5-5 ali 6-6-6-6',
        'Vizualiziraj kvadrat med dihanjem',
        'Idealen za fokus pred sestankom/predstavitvijo'
      ],
      science: 'Box Breathing uporabljajo Navy SEALs za fokus in pomiritev pred misijami. Aktivira parasimpatični sistem in znižuje srčni utrip. Po Hubermanu (2022) idealno za "alert calm" - umirjenost z visoko zbranostjo. Razlika od physiological sigh: za daljši fokus, ne za akutno stresno reakcijo.',
      common_mistakes: [
        'Prehitri ritem (manj učinkovito)',
        'Plitvo dihanje (mora biti diafragmatično)',
        'Stiskanje med zadrževanjem'
      ],
      imageName: 'Box_Breathing',
      svg: 'box-breathing'
    },
    '478-breathing': {
      name: '4-7-8 Dihanje (Pred spanjem)',
      muscleGroups: ['Živčni sistem', 'Sprostitev'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        '1. Vdih skozi nos (4 sekunde)',
        '2. Zadrži dih (7 sekund)',
        '3. Močan izdih skozi usta s "fffff" zvokom (8 sekund)',
        'Ponovi 4 cikle (na začetku)',
        'Z vajo postopoma dvigaj na 8 ciklov',
        'IDEAL: zvečer pred spanjem',
        'Lezi v posteljo in delaj v ležeči poziciji',
        'Konica jezika za zgornjimi sprednjimi zobmi'
      ],
      science: 'Razvil dr. Andrew Weil iz Harvarda na podlagi joga pranayame. Razmerje 4:7:8 silno aktivira parasimpatik (vagus živec) in pomaga pri zaspanju. Dolg izdih (8 sek) zniža srčni utrip na minimum. Po Weilu (2015): "Najboljši naravni anti-anksiolitik."',
      common_mistakes: [
        'Vdih skozi usta',
        'Prehitri izdih (mora biti polnih 8 sekund)',
        'Prepogoste ponovitve (4 cikli na začetku!)'
      ],
      imageName: '478_Breathing',
      svg: '478-breathing'
    },
    'desk-stretch': {
      name: 'Razteg za pisarno',
      muscleGroups: ['Vrat', 'Ramena', 'Hrbet', 'Zapestja'],
      difficulty: 'Lahko',
      equipment: 'Stol (delovno mesto)',
      tips: [
        '🔁 Vrat: počasen krog 5x/smer',
        '🤷 Ramena: dvig + spust 10x',
        '🦅 Lopatice: stisni skupaj 10x (drži 5 sek)',
        '✋ Zapestja: rotacija + razteg 10x/smer',
        '🪑 Trup: rotacija na stolu 10x/stran',
        '🐱 Cat-cow sede: 8-10x',
        '☝️ Razteg vratu vsak na stran (30 sek)',
        'Idealno: 1-2 minuti vsako uro'
      ],
      science: 'Po Kelly Starrett ("Becoming a Supple Leopard") - sedimo več, kot smo evolucijsko prilagojeni. Microbreaks vsako uro preprečujejo "tech neck" sindrom in bolečine v hrbtu. Po Page (2014): pisarniški delavci, ki delajo 8-urne razteg seje, imajo 40% manj bolečin v hrbtu.',
      common_mistakes: [
        'Pozabljaš na microbreaks (vsako uro!)',
        'Hitri "swing" gibi (mora biti počasno)',
        'Razteg samo enkrat dnevno - dovolj za začetek, ne za rezultate'
      ],
      imageName: 'Desk_Stretch',
      svg: 'desk-stretch'
    },
    'wim-hof': {
      name: 'Wim Hof Method (Energy)',
      muscleGroups: ['Živčni sistem', 'Imunski sistem'],
      difficulty: 'Srednje',
      equipment: 'Brez (varno doma)',
      tips: [
        '1. 30-40 globokih vdihov/izdihov skozi nos ali usta',
        '2. Po zadnjem izdihu zadrži dih (kolikor zmoreš)',
        '3. Globok vdih in zadrži 15 sek',
        'Ponovi 3-4 kroge',
        '⚠️ NE delaj med vožnjo, plavanjem, na javnem mestu',
        '⚠️ Vedno sedi ali leži - lahko se vrti glava',
        'Idealno: zjutraj na prazen želodec',
        'NE pred spanjem - ta tehnika ENERGIZIRA'
      ],
      science: 'Wim Hof ("The Iceman") razvil metodo, ki kombinira hiperventilacijo z zadrževanjem diha. Nizozemska študija (Kox et al., 2014) v PNAS: udeleženci, trenirani v Wim Hof Method, so lahko zavestno aktivirali simpatični živčni sistem in zatreli imunski odziv na bakterijski endotoksin - prej veljano za nemogoče.',
      common_mistakes: [
        '⚠️ Delanje med vožnjo (NEVARNO - omedlevica!)',
        'Prehitra hiperventilacija',
        'Pred spanjem (energizira, ne pomirja)',
        'Pretirano število krogov (4 max za začetnike)'
      ],
      imageName: 'Wim_Hof_Breathing',
      svg: 'wim-hof'
    },
    'neck-roll': {
      name: 'Razteg vratu',
      muscleGroups: ['Vrat', 'Trapezius', 'SCM'],
      difficulty: 'Lahko',
      equipment: 'Brez',
      tips: [
        '➡️ Glava v desno: drži levo ramo navzdol, glava desno (30 sek)',
        '⬅️ Glava v levo: enako na drugo stran',
        '⬇️ Brada na prsa: rahlo potegni z roko (30 sek)',
        '↗️ Diagonal: glava desno-naprej (razteg trapeziusa) 30 sek',
        '↖️ Diagonal druga stran',
        'Globoko dihanje med raztegom',
        'NIKAR ne delaj rotacij za nazaj (krči vrat)',
        'Idealno: vsako 30-60 minut sede'
      ],
      science: '"Tech neck" sindrom je epidemija med pisarniškimi delavci. Glava nagnjena 30° naprej dodaja 18 kg pritiska na vratno hrbtenico (Hansraj, 2014, Surgical Technology International). Razteg vratu zmanjša napetost trapeziusa in preprečuje glavobole napetostnega tipa.',
      common_mistakes: [
        'Rotacije nazaj (poškodba vretenc)',
        'Premočno potiskanje glave',
        'Razteg, ko je vrat preveč napet (najprej massage/foam roll)'
      ],
      imageName: 'Neck_Stretch',
      svg: 'neck-roll'
    }
  };

  // SVG ilustracije vaj
  const ExerciseSVG = ({ type }) => {
    // Animirane SVG ilustracije z CSS animacijami - izgledajo kot pravi GIF
    const animations = {
      'bench': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes benchPress {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(35px); }
              }
              .bench-bar { animation: benchPress 2s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
              .bench-arm-l { animation: benchPress 2s ease-in-out infinite; transform-origin: 170px 150px; transform-box: fill-box; }
              .bench-arm-r { animation: benchPress 2s ease-in-out infinite; transform-origin: 230px 150px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="260" x2="350" y2="260" stroke="#6b7280" strokeWidth="2" />
            <rect x="100" y="180" width="200" height="22" fill="#475569" rx="4" />
            <rect x="120" y="200" width="12" height="50" fill="#334155" />
            <rect x="268" y="200" width="12" height="50" fill="#334155" />
            <ellipse cx="200" cy="172" rx="55" ry="20" fill="#fbbf24" />
            <circle cx="150" cy="172" r="14" fill="#fbbf24" />
            <line x1="245" y1="180" x2="280" y2="245" stroke="#f59e0b" strokeWidth="12" strokeLinecap="round" />
            <line x1="260" y1="180" x2="295" y2="245" stroke="#f59e0b" strokeWidth="12" strokeLinecap="round" />
            <g className="bench-bar">
              <line x1="100" y1="100" x2="300" y2="100" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <circle cx="100" cy="100" r="22" fill="#1f2937" />
              <circle cx="300" cy="100" r="22" fill="#1f2937" />
              <circle cx="100" cy="100" r="15" fill="#dc2626" />
              <circle cx="300" cy="100" r="15" fill="#dc2626" />
              <line x1="170" y1="165" x2="170" y2="105" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
              <line x1="230" y1="165" x2="230" y2="105" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'squat': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes squatDown {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(50px); }
              }
              @keyframes squatLegs {
                0%, 100% { d: path('M 175 195 L 175 285'); }
                50% { d: path('M 175 195 L 145 245 L 165 285'); }
              }
              .squat-body { animation: squatDown 2s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="290" x2="350" y2="290" stroke="#6b7280" strokeWidth="2" />
            <g className="squat-body">
              <circle cx="200" cy="80" r="20" fill="#fbbf24" />
              <line x1="120" y1="105" x2="280" y2="105" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <circle cx="120" cy="105" r="24" fill="#1f2937" />
              <circle cx="280" cy="105" r="24" fill="#1f2937" />
              <circle cx="120" cy="105" r="16" fill="#dc2626" />
              <circle cx="280" cy="105" r="16" fill="#dc2626" />
              <path d="M 178 100 Q 173 145, 170 190 L 230 190 Q 227 145, 222 100 Z" fill="#fbbf24" />
              <line x1="178" y1="105" x2="158" y2="105" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
              <line x1="222" y1="105" x2="242" y2="105" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
            </g>
            <path d="M 175 195 Q 150 240, 160 285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" fill="none">
              <animate attributeName="d" values="M 175 195 L 175 285; M 175 195 Q 150 240, 160 285; M 175 195 L 175 285" dur="2s" repeatCount="indefinite" />
            </path>
            <path d="M 225 195 Q 250 240, 240 285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" fill="none">
              <animate attributeName="d" values="M 225 195 L 225 285; M 225 195 Q 250 240, 240 285; M 225 195 L 225 285" dur="2s" repeatCount="indefinite" />
            </path>
            <ellipse cx="160" cy="288" rx="20" ry="6" fill="#1f2937" />
            <ellipse cx="240" cy="288" rx="20" ry="6" fill="#1f2937" />
          </>
        )
      },
      'deadlift': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes deadliftUp {
                0%, 100% { transform: translateY(60px) rotate(-15deg); }
                50% { transform: translateY(0px) rotate(0deg); }
              }
              .deadlift-body { animation: deadliftUp 2.5s ease-in-out infinite; transform-origin: 200px 250px; }
              @keyframes barbellUp {
                0%, 100% { transform: translateY(50px); }
                50% { transform: translateY(0px); }
              }
              .deadlift-bar { animation: barbellUp 2.5s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="290" x2="350" y2="290" stroke="#6b7280" strokeWidth="2" />
            <g className="deadlift-body">
              <circle cx="200" cy="90" r="20" fill="#fbbf24" />
              <path d="M 178 110 Q 175 150, 170 195 L 230 195 Q 225 150, 222 110 Z" fill="#fbbf24" />
              <line x1="178" y1="125" x2="172" y2="220" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
              <line x1="222" y1="125" x2="228" y2="220" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
              <line x1="175" y1="195" x2="170" y2="285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="225" y1="195" x2="230" y2="285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            <g className="deadlift-bar">
              <line x1="100" y1="225" x2="300" y2="225" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <circle cx="100" cy="225" r="28" fill="#1f2937" />
              <circle cx="300" cy="225" r="28" fill="#1f2937" />
              <circle cx="100" cy="225" r="20" fill="#dc2626" />
              <circle cx="300" cy="225" r="20" fill="#dc2626" />
            </g>
          </>
        )
      },
      'ohp': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes ohpUp {
                0%, 100% { transform: translateY(40px); }
                50% { transform: translateY(0px); }
              }
              .ohp-bar { animation: ohpUp 2s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="115" r="22" fill="#fbbf24" />
            <path d="M 178 138 L 173 230 L 227 230 L 222 138 Z" fill="#fbbf24" />
            <line x1="180" y1="148" x2="172" y2="100" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <line x1="220" y1="148" x2="228" y2="100" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <line x1="185" y1="230" x2="180" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="230" x2="220" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <ellipse cx="180" cy="293" rx="18" ry="5" fill="#1f2937" />
            <ellipse cx="220" cy="293" rx="18" ry="5" fill="#1f2937" />
            <g className="ohp-bar">
              <line x1="120" y1="60" x2="280" y2="60" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <circle cx="120" cy="60" r="22" fill="#1f2937" />
              <circle cx="280" cy="60" r="22" fill="#1f2937" />
              <circle cx="120" cy="60" r="15" fill="#dc2626" />
              <circle cx="280" cy="60" r="15" fill="#dc2626" />
            </g>
          </>
        )
      },
      'pullup': {
        viewBox: "0 0 400 360",
        elements: (
          <>
            <style>{`
              @keyframes pullupUp {
                0%, 100% { transform: translateY(50px); }
                50% { transform: translateY(0px); }
              }
              .pullup-body { animation: pullupUp 2s ease-in-out infinite; }
            `}</style>
            <line x1="80" y1="50" x2="320" y2="50" stroke="#6b7280" strokeWidth="10" strokeLinecap="round" />
            <rect x="60" y="20" width="20" height="50" fill="#374151" />
            <rect x="320" y="20" width="20" height="50" fill="#374151" />
            <g className="pullup-body">
              <line x1="160" y1="50" x2="180" y2="130" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="240" y1="50" x2="220" y2="130" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <circle cx="200" cy="115" r="22" fill="#fbbf24" />
              <path d="M 178 135 L 173 220 L 227 220 L 222 135 Z" fill="#fbbf24" />
              <line x1="185" y1="220" x2="180" y2="310" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="215" y1="220" x2="220" y2="310" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'row': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes rowPull {
                0%, 100% { transform: translateY(20px); }
                50% { transform: translateY(-10px); }
              }
              .row-bar { animation: rowPull 2s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="255" x2="350" y2="255" stroke="#6b7280" strokeWidth="2" />
            <circle cx="160" cy="85" r="18" fill="#fbbf24" />
            <ellipse cx="220" cy="115" rx="68" ry="22" fill="#fbbf24" />
            <line x1="270" y1="125" x2="295" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="285" y1="125" x2="310" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <g className="row-bar">
              <line x1="220" y1="115" x2="240" y2="170" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="160" y1="180" x2="320" y2="180" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <circle cx="160" cy="180" r="22" fill="#1f2937" />
              <circle cx="320" cy="180" r="22" fill="#1f2937" />
              <circle cx="160" cy="180" r="15" fill="#dc2626" />
              <circle cx="320" cy="180" r="15" fill="#dc2626" />
            </g>
          </>
        )
      },
      'curl': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes curlUp {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-130deg); }
              }
              .curl-arm-l { animation: curlUp 1.5s ease-in-out infinite; transform-origin: 180px 130px; transform-box: fill-box; }
              .curl-arm-r { animation: curlUp 1.5s ease-in-out infinite 0.75s; transform-origin: 220px 130px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="90" r="22" fill="#fbbf24" />
            <path d="M 178 113 L 173 215 L 227 215 L 222 113 Z" fill="#fbbf24" />
            <g className="curl-arm-l">
              <line x1="180" y1="130" x2="170" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <rect x="155" y="210" width="30" height="22" fill="#dc2626" rx="3" />
            </g>
            <g className="curl-arm-r">
              <line x1="220" y1="130" x2="230" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <rect x="215" y="210" width="30" height="22" fill="#dc2626" rx="3" />
            </g>
            <line x1="185" y1="215" x2="180" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="215" x2="220" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
          </>
        )
      },
      'lateral': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes latRaise {
                0%, 100% { transform: rotate(85deg); }
                50% { transform: rotate(0deg); }
              }
              .lat-arm-l { animation: latRaise 2s ease-in-out infinite; transform-origin: 180px 130px; transform-box: fill-box; }
              .lat-arm-r { animation: latRaise 2s ease-in-out infinite; transform-origin: 220px 130px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="90" r="22" fill="#fbbf24" />
            <path d="M 178 113 L 173 215 L 227 215 L 222 113 Z" fill="#fbbf24" />
            <g className="lat-arm-l">
              <line x1="180" y1="130" x2="100" y2="130" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <rect x="80" y="118" width="28" height="24" fill="#dc2626" rx="3" />
            </g>
            <g className="lat-arm-r">
              <line x1="220" y1="130" x2="300" y2="130" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <rect x="293" y="118" width="28" height="24" fill="#dc2626" rx="3" />
            </g>
            <line x1="185" y1="215" x2="180" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="215" x2="220" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
          </>
        )
      },
      'tricep-push': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes tricepPush {
                0%, 100% { transform: rotate(-50deg); }
                50% { transform: rotate(0deg); }
              }
              .tri-arm { animation: tricepPush 1.5s ease-in-out infinite; transform-origin: 215px 145px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <rect x="320" y="40" width="15" height="255" fill="#374151" />
            <rect x="295" y="55" width="40" height="18" fill="#1f2937" />
            <line x1="320" y1="65" x2="245" y2="180" stroke="#6b7280" strokeWidth="3" />
            <circle cx="180" cy="90" r="22" fill="#fbbf24" />
            <path d="M 158 113 L 153 215 L 207 215 L 202 113 Z" fill="#fbbf24" />
            <g className="tri-arm">
              <line x1="200" y1="130" x2="245" y2="180" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <line x1="165" y1="215" x2="160" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="195" y1="215" x2="200" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
          </>
        )
      },
      'incline-db': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes inclineDb {
                0%, 100% { transform: translateY(50px) translateX(20px); }
                50% { transform: translateY(0px) translateX(0px); }
              }
              .incline-arms { animation: inclineDb 2s ease-in-out infinite; }
            `}</style>
            <path d="M 100 290 L 290 130 L 305 145 L 115 305 Z" fill="#475569" />
            <rect x="115" y="280" width="12" height="30" fill="#334155" />
            <rect x="278" y="115" width="12" height="25" fill="#334155" />
            <circle cx="245" cy="135" r="20" fill="#fbbf24" />
            <ellipse cx="200" cy="180" rx="60" ry="22" fill="#fbbf24" transform="rotate(-30 200 180)" />
            <line x1="155" y1="230" x2="120" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="175" y1="230" x2="140" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <g className="incline-arms">
              <line x1="190" y1="160" x2="155" y2="100" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <line x1="225" y1="170" x2="245" y2="105" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <rect x="135" y="85" width="35" height="18" fill="#dc2626" rx="2" />
              <rect x="240" y="90" width="35" height="18" fill="#dc2626" rx="2" />
            </g>
          </>
        )
      },
      'rdl': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes rdlHinge {
                0%, 100% { transform: rotate(-25deg) translateY(-15px); }
                50% { transform: rotate(0deg) translateY(0px); }
              }
              .rdl-body { animation: rdlHinge 2.5s ease-in-out infinite; transform-origin: 200px 250px; }
              @keyframes rdlBar {
                0%, 100% { transform: translateY(-50px); }
                50% { transform: translateY(0px); }
              }
              .rdl-bar { animation: rdlBar 2.5s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <g className="rdl-body">
              <circle cx="200" cy="90" r="20" fill="#fbbf24" />
              <path d="M 178 110 Q 175 150, 170 195 L 230 195 Q 225 150, 222 110 Z" fill="#fbbf24" />
              <line x1="178" y1="125" x2="172" y2="225" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
              <line x1="222" y1="125" x2="228" y2="225" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
              <line x1="175" y1="195" x2="175" y2="285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="225" y1="195" x2="225" y2="285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            <g className="rdl-bar">
              <line x1="100" y1="240" x2="300" y2="240" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <circle cx="100" cy="240" r="26" fill="#1f2937" />
              <circle cx="300" cy="240" r="26" fill="#1f2937" />
              <circle cx="100" cy="240" r="18" fill="#dc2626" />
              <circle cx="300" cy="240" r="18" fill="#dc2626" />
            </g>
          </>
        )
      },
      'leg-press': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes legPress {
                0%, 100% { transform: translate(-30px, 30px); }
                50% { transform: translate(0px, 0px); }
              }
              .legpress-platform { animation: legPress 2.5s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <path d="M 50 295 L 220 110 L 380 110 L 380 295 Z" fill="#475569" />
            <rect x="80" y="220" width="120" height="50" fill="#334155" rx="4" />
            <circle cx="115" cy="200" r="18" fill="#fbbf24" />
            <ellipse cx="140" cy="240" rx="50" ry="18" fill="#fbbf24" />
            <g className="legpress-platform">
              <rect x="220" y="100" width="160" height="22" fill="#1f2937" />
              <rect x="240" y="60" width="22" height="60" fill="#dc2626" />
              <rect x="270" y="40" width="22" height="80" fill="#dc2626" />
              <rect x="300" y="60" width="22" height="60" fill="#dc2626" />
              <rect x="330" y="40" width="22" height="80" fill="#dc2626" />
              <line x1="180" y1="240" x2="240" y2="180" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="190" y1="240" x2="250" y2="180" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'leg-curl': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes legCurl {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-75deg); }
              }
              .legcurl-leg { animation: legCurl 2s ease-in-out infinite; transform-origin: 280px 145px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="255" x2="350" y2="255" stroke="#6b7280" strokeWidth="2" />
            <rect x="80" y="140" width="240" height="28" fill="#475569" rx="4" />
            <rect x="100" y="168" width="12" height="60" fill="#334155" />
            <rect x="288" y="168" width="12" height="60" fill="#334155" />
            <ellipse cx="200" cy="135" rx="85" ry="18" fill="#fbbf24" />
            <circle cx="125" cy="135" r="14" fill="#fbbf24" />
            <g className="legcurl-leg">
              <line x1="280" y1="135" x2="345" y2="135" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="280" y1="148" x2="345" y2="148" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <rect x="335" y="125" width="22" height="32" fill="#dc2626" rx="3" />
            </g>
          </>
        )
      },
      'leg-ext': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes legExt {
                0%, 100% { transform: rotate(75deg); }
                50% { transform: rotate(0deg); }
              }
              .legext-leg { animation: legExt 2s ease-in-out infinite; transform-origin: 200px 155px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="265" x2="350" y2="265" stroke="#6b7280" strokeWidth="2" />
            <rect x="100" y="155" width="120" height="32" fill="#475569" />
            <rect x="100" y="60" width="22" height="130" fill="#475569" />
            <rect x="115" y="187" width="12" height="60" fill="#334155" />
            <rect x="208" y="187" width="12" height="60" fill="#334155" />
            <circle cx="138" cy="105" r="16" fill="#fbbf24" />
            <ellipse cx="165" cy="145" rx="42" ry="16" fill="#fbbf24" />
            <g className="legext-leg">
              <line x1="200" y1="158" x2="320" y2="158" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="200" y1="172" x2="320" y2="172" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <rect x="312" y="148" width="22" height="35" fill="#dc2626" rx="3" />
            </g>
          </>
        )
      },
      'calf': {
        viewBox: "0 0 400 360",
        elements: (
          <>
            <style>{`
              @keyframes calfRaise {
                0%, 100% { transform: translateY(20px); }
                50% { transform: translateY(0px); }
              }
              .calf-body { animation: calfRaise 1.2s ease-in-out infinite; }
            `}</style>
            <rect x="150" y="305" width="100" height="22" fill="#475569" />
            <line x1="50" y1="305" x2="350" y2="305" stroke="#6b7280" strokeWidth="2" />
            <g className="calf-body">
              <circle cx="200" cy="90" r="22" fill="#fbbf24" />
              <path d="M 178 113 L 173 240 L 227 240 L 222 113 Z" fill="#fbbf24" />
              <line x1="180" y1="130" x2="160" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="220" y1="130" x2="240" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="185" y1="240" x2="185" y2="300" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="215" y1="240" x2="215" y2="300" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <ellipse cx="180" cy="302" rx="15" ry="4" fill="#1f2937" />
              <ellipse cx="220" cy="302" rx="15" ry="4" fill="#1f2937" />
            </g>
          </>
        )
      },
      'lat-pull': {
        viewBox: "0 0 400 360",
        elements: (
          <>
            <style>{`
              @keyframes latPull {
                0%, 100% { transform: translateY(-20px); }
                50% { transform: translateY(20px); }
              }
              .latpull-bar { animation: latPull 2s ease-in-out infinite; }
            `}</style>
            <rect x="50" y="20" width="20" height="320" fill="#475569" />
            <rect x="50" y="20" width="290" height="20" fill="#475569" />
            <circle cx="330" cy="40" r="14" fill="#1f2937" />
            <line x1="330" y1="50" x2="200" y2="140" stroke="#6b7280" strokeWidth="3" />
            <g className="latpull-bar">
              <line x1="120" y1="140" x2="280" y2="140" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <line x1="160" y1="140" x2="180" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="240" y1="140" x2="220" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <circle cx="200" cy="190" r="20" fill="#fbbf24" />
            <path d="M 178 210 L 173 295 L 227 295 L 222 210 Z" fill="#fbbf24" />
            <rect x="160" y="295" width="80" height="28" fill="#475569" />
          </>
        )
      },
      'face-pull': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes facePull {
                0%, 100% { transform: rotate(-30deg); }
                50% { transform: rotate(0deg); }
              }
              .face-arm { animation: facePull 1.8s ease-in-out infinite; transform-origin: 220px 145px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <rect x="320" y="40" width="15" height="255" fill="#374151" />
            <circle cx="328" cy="120" r="12" fill="#1f2937" />
            <line x1="320" y1="120" x2="245" y2="135" stroke="#6b7280" strokeWidth="3" />
            <circle cx="180" cy="115" r="22" fill="#fbbf24" />
            <path d="M 158 138 L 153 230 L 207 230 L 202 138 Z" fill="#fbbf24" />
            <g className="face-arm">
              <line x1="200" y1="138" x2="245" y2="120" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <line x1="165" y1="230" x2="160" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="195" y1="230" x2="200" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
          </>
        )
      },
      'hammer': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes hammerCurl {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-130deg); }
              }
              .hammer-arm-l { animation: hammerCurl 1.5s ease-in-out infinite; transform-origin: 180px 130px; transform-box: fill-box; }
              .hammer-arm-r { animation: hammerCurl 1.5s ease-in-out infinite 0.75s; transform-origin: 220px 130px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="90" r="22" fill="#fbbf24" />
            <path d="M 178 113 L 173 215 L 227 215 L 222 113 Z" fill="#fbbf24" />
            <g className="hammer-arm-l">
              <line x1="180" y1="130" x2="170" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <rect x="158" y="207" width="18" height="34" fill="#dc2626" rx="2" />
            </g>
            <g className="hammer-arm-r">
              <line x1="220" y1="130" x2="230" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <rect x="222" y="207" width="18" height="34" fill="#dc2626" rx="2" />
            </g>
            <line x1="185" y1="215" x2="180" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="215" x2="220" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
          </>
        )
      },
      'overhead-tri': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes overheadTri {
                0%, 100% { transform: rotate(140deg); }
                50% { transform: rotate(0deg); }
              }
              .ohtri-forearm-l { animation: overheadTri 2s ease-in-out infinite; transform-origin: 175px 70px; transform-box: fill-box; }
              .ohtri-forearm-r { animation: overheadTri 2s ease-in-out infinite; transform-origin: 225px 70px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="115" r="22" fill="#fbbf24" />
            <path d="M 178 138 L 173 230 L 227 230 L 222 138 Z" fill="#fbbf24" />
            <line x1="180" y1="148" x2="175" y2="70" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <line x1="220" y1="148" x2="225" y2="70" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <g className="ohtri-forearm-l">
              <line x1="175" y1="70" x2="195" y2="40" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <g className="ohtri-forearm-r">
              <line x1="225" y1="70" x2="205" y2="40" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <rect x="190" y="30" width="20" height="22" fill="#dc2626" rx="3" />
            <line x1="185" y1="230" x2="180" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="230" x2="220" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
          </>
        )
      },
      'plank': {
        viewBox: "0 0 400 220",
        elements: (
          <>
            <style>{`
              @keyframes plankPulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.85; }
              }
              .plank-body { animation: plankPulse 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="195" x2="370" y2="195" stroke="#6b7280" strokeWidth="2" />
            <g className="plank-body">
              <ellipse cx="200" cy="130" rx="130" ry="20" fill="#fbbf24" />
              <circle cx="80" cy="125" r="20" fill="#fbbf24" />
              <line x1="95" y1="142" x2="95" y2="185" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="95" y1="185" x2="135" y2="185" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="320" y1="140" x2="350" y2="185" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="330" y1="140" x2="360" y2="185" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="65" y1="125" x2="345" y2="135" stroke="#10b981" strokeWidth="2" strokeDasharray="6 4" />
            </g>
          </>
        )
      },
      'hip-thrust': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes hipThrust {
                0%, 100% { transform: translateY(40px); }
                50% { transform: translateY(0px); }
              }
              .hipthrust-hips { animation: hipThrust 1.8s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="255" x2="370" y2="255" stroke="#6b7280" strokeWidth="2" />
            {/* Klop */}
            <rect x="50" y="130" width="80" height="22" fill="#475569" rx="3" />
            <rect x="60" y="152" width="10" height="50" fill="#334155" />
            <rect x="110" y="152" width="10" height="50" fill="#334155" />
            {/* Glava na klopi */}
            <circle cx="90" cy="118" r="16" fill="#fbbf24" />
            {/* Zgornji del telesa - statičen na klopi */}
            <ellipse cx="140" cy="135" rx="50" ry="14" fill="#fbbf24" />
            <g className="hipthrust-hips">
              {/* Boki - se gibajo */}
              <ellipse cx="220" cy="140" rx="40" ry="22" fill="#fbbf24" />
              {/* Palica preko bokov */}
              <line x1="140" y1="115" x2="300" y2="115" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <circle cx="140" cy="115" r="22" fill="#1f2937" />
              <circle cx="300" cy="115" r="22" fill="#1f2937" />
              <circle cx="140" cy="115" r="15" fill="#dc2626" />
              <circle cx="300" cy="115" r="15" fill="#dc2626" />
              {/* Blazina pod palico */}
              <rect x="195" y="110" width="50" height="14" fill="#0ea5e9" rx="3" />
              {/* Zgornje stegno */}
              <line x1="240" y1="155" x2="280" y2="200" stroke="#f59e0b" strokeWidth="16" strokeLinecap="round" />
            </g>
            {/* Spodnji del noge - statičen */}
            <line x1="280" y1="200" x2="280" y2="250" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <ellipse cx="290" cy="252" rx="22" ry="6" fill="#1f2937" />
          </>
        )
      },
      'power-clean': {
        viewBox: "0 0 400 360",
        elements: (
          <>
            <style>{`
              @keyframes powerCleanBar {
                0% { transform: translateY(150px); }
                40% { transform: translateY(0px); }
                60% { transform: translateY(0px); }
                100% { transform: translateY(150px); }
              }
              @keyframes powerCleanBody {
                0%, 100% { transform: translateY(40px); }
                40%, 60% { transform: translateY(0px); }
              }
              .pc-bar { animation: powerCleanBar 2s ease-in-out infinite; }
              .pc-body { animation: powerCleanBody 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="335" x2="370" y2="335" stroke="#6b7280" strokeWidth="2" />
            <g className="pc-body">
              <circle cx="200" cy="80" r="20" fill="#fbbf24" />
              <path d="M 178 100 Q 175 145, 170 195 L 230 195 Q 225 145, 222 100 Z" fill="#fbbf24" />
              <line x1="178" y1="115" x2="172" y2="180" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <line x1="222" y1="115" x2="228" y2="180" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <line x1="175" y1="195" x2="170" y2="285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="225" y1="195" x2="230" y2="285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <ellipse cx="170" cy="288" rx="18" ry="5" fill="#1f2937" />
              <ellipse cx="230" cy="288" rx="18" ry="5" fill="#1f2937" />
            </g>
            <g className="pc-bar">
              <line x1="100" y1="160" x2="300" y2="160" stroke="#6b7280" strokeWidth="7" strokeLinecap="round" />
              <circle cx="100" cy="160" r="26" fill="#1f2937" />
              <circle cx="300" cy="160" r="26" fill="#1f2937" />
              <circle cx="100" cy="160" r="18" fill="#dc2626" />
              <circle cx="300" cy="160" r="18" fill="#dc2626" />
            </g>
            <text x="340" y="200" fill="#10b981" fontSize="20" fontWeight="bold">⚡</text>
          </>
        )
      },
      'curl-up': {
        viewBox: "0 0 400 220",
        elements: (
          <>
            <style>{`
              @keyframes curlUpHead {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(-12px); }
              }
              .curl-head { animation: curlUpHead 2s ease-in-out infinite; transform-origin: 110px 110px; }
            `}</style>
            <line x1="30" y1="195" x2="370" y2="195" stroke="#6b7280" strokeWidth="2" />
            {/* Telo leže */}
            <ellipse cx="220" cy="155" rx="100" ry="22" fill="#fbbf24" />
            {/* Glava se rahlo dviga */}
            <g className="curl-head">
              <circle cx="110" cy="125" r="22" fill="#fbbf24" />
            </g>
            {/* Roke pod hrbtom */}
            <line x1="180" y1="155" x2="160" y2="180" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
            {/* Ena noga upognjena */}
            <line x1="295" y1="148" x2="320" y2="120" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="320" y1="120" x2="320" y2="190" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            {/* Druga noga ravna */}
            <line x1="295" y1="160" x2="370" y2="160" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            {/* Indikator nevtralne hrbtenice */}
            <text x="200" y="100" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle">Nevtralna hrbtenica ✓</text>
          </>
        )
      },
      'side-plank': {
        viewBox: "0 0 400 240",
        elements: (
          <>
            <style>{`
              @keyframes sidePlankPulse {
                0%, 100% { opacity: 1; transform: translateY(0); }
                50% { opacity: 0.92; transform: translateY(2px); }
              }
              .sp-body { animation: sidePlankPulse 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="215" x2="370" y2="215" stroke="#6b7280" strokeWidth="2" />
            <g className="sp-body">
              {/* Telo bočno */}
              <ellipse cx="200" cy="135" rx="120" ry="18" fill="#fbbf24" />
              {/* Glava */}
              <circle cx="85" cy="120" r="20" fill="#fbbf24" />
              {/* Spodnja roka - komolec na tleh */}
              <line x1="105" y1="145" x2="105" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="105" y1="200" x2="140" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              {/* Zgornja roka - na boku */}
              <line x1="200" y1="125" x2="200" y2="100" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <line x1="200" y1="100" x2="220" y2="120" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              {/* Noge stagger */}
              <line x1="305" y1="140" x2="345" y2="200" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="312" y1="142" x2="358" y2="208" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              {/* Ravna linija - indikator */}
              <line x1="65" y1="118" x2="345" y2="160" stroke="#10b981" strokeWidth="2" strokeDasharray="6 4" />
            </g>
          </>
        )
      },
      'bird-dog': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes birdDogArm {
                0%, 100% { transform: translateY(0px); opacity: 0.6; }
                50% { transform: translateY(-30px); opacity: 1; }
              }
              @keyframes birdDogLeg {
                0%, 100% { transform: translateY(0px); opacity: 0.6; }
                50% { transform: translateY(-30px); opacity: 1; }
              }
              .bd-arm { animation: birdDogArm 2s ease-in-out infinite; }
              .bd-leg { animation: birdDogLeg 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="255" x2="370" y2="255" stroke="#6b7280" strokeWidth="2" />
            {/* Telo na vseh štirih */}
            <ellipse cx="200" cy="140" rx="80" ry="20" fill="#fbbf24" />
            {/* Glava */}
            <circle cx="110" cy="130" r="18" fill="#fbbf24" />
            {/* Stojna roka */}
            <line x1="135" y1="155" x2="135" y2="240" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            {/* Iztegnjena roka - se dviga */}
            <g className="bd-arm">
              <line x1="125" y1="140" x2="60" y2="120" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            {/* Stojna noga */}
            <line x1="265" y1="160" x2="265" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            {/* Iztegnjena noga - se dviga */}
            <g className="bd-leg">
              <line x1="280" y1="145" x2="350" y2="135" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            {/* Indikator ravne hrbtenice */}
            <line x1="115" y1="125" x2="285" y2="135" stroke="#10b981" strokeWidth="2" strokeDasharray="6 4" />
          </>
        )
      },
      'dead-bug': {
        viewBox: "0 0 400 240",
        elements: (
          <>
            <style>{`
              @keyframes deadBugArmL {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(80deg); }
              }
              @keyframes deadBugLegR {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(70deg); }
              }
              .db-arm-l { animation: deadBugArmL 2s ease-in-out infinite; transform-origin: 175px 130px; transform-box: fill-box; }
              .db-leg-r { animation: deadBugLegR 2s ease-in-out infinite; transform-origin: 240px 145px; transform-box: fill-box; }
            `}</style>
            <line x1="30" y1="215" x2="370" y2="215" stroke="#6b7280" strokeWidth="2" />
            {/* Telo leže */}
            <ellipse cx="200" cy="160" rx="90" ry="20" fill="#fbbf24" />
            {/* Glava */}
            <circle cx="115" cy="145" r="18" fill="#fbbf24" />
            {/* Statična roka gor */}
            <line x1="220" y1="140" x2="220" y2="80" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            {/* Animirana roka - spušča navzdol */}
            <g className="db-arm-l">
              <line x1="175" y1="130" x2="175" y2="65" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            {/* Statična noga - upognjena gor */}
            <line x1="265" y1="160" x2="265" y2="95" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="265" y1="95" x2="295" y2="95" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            {/* Animirana noga - se izteguje */}
            <g className="db-leg-r">
              <line x1="240" y1="160" x2="240" y2="85" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'pallof-press': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes pallofPress {
                0%, 100% { transform: translateX(0px); }
                50% { transform: translateX(40px); }
              }
              .pp-arm { animation: pallofPress 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="255" x2="370" y2="255" stroke="#6b7280" strokeWidth="2" />
            <rect x="50" y="40" width="15" height="220" fill="#374151" />
            <rect x="40" y="100" width="35" height="15" fill="#1f2937" />
            <line x1="60" y1="110" x2="180" y2="140" stroke="#6b7280" strokeWidth="3" />
            <circle cx="220" cy="100" r="22" fill="#fbbf24" />
            <path d="M 198 122 L 193 215 L 247 215 L 242 122 Z" fill="#fbbf24" />
            <g className="pp-arm">
              <line x1="220" y1="140" x2="220" y2="170" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <rect x="208" y="155" width="24" height="22" fill="#dc2626" rx="3" />
            </g>
            <line x1="205" y1="215" x2="200" y2="250" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="235" y1="215" x2="240" y2="250" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <text x="290" y="120" fill="#10b981" fontSize="11" fontWeight="bold">Anti-rotacija</text>
          </>
        )
      },
      'split-squat': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes splitSquat {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(40px); }
              }
              .ss-body { animation: splitSquat 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="295" x2="370" y2="295" stroke="#6b7280" strokeWidth="2" />
            <rect x="280" y="190" width="80" height="22" fill="#475569" rx="3" />
            <rect x="290" y="212" width="10" height="40" fill="#334155" />
            <rect x="345" y="212" width="10" height="40" fill="#334155" />
            <g className="ss-body">
              <circle cx="200" cy="80" r="20" fill="#fbbf24" />
              <path d="M 178 100 Q 175 145, 170 195 L 230 195 Q 225 145, 222 100 Z" fill="#fbbf24" />
              <line x1="178" y1="115" x2="172" y2="180" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <line x1="222" y1="115" x2="228" y2="180" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <line x1="180" y1="195" x2="180" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="220" y1="195" x2="280" y2="195" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            <ellipse cx="180" cy="293" rx="18" ry="5" fill="#1f2937" />
          </>
        )
      },
      'sl-rdl': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes slRdl {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-50deg); }
              }
              .slrdl-body { animation: slRdl 2.5s ease-in-out infinite; transform-origin: 200px 200px; }
            `}</style>
            <line x1="30" y1="295" x2="370" y2="295" stroke="#6b7280" strokeWidth="2" />
            <line x1="200" y1="200" x2="200" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <ellipse cx="200" cy="293" rx="20" ry="6" fill="#1f2937" />
            <g className="slrdl-body">
              <circle cx="200" cy="80" r="20" fill="#fbbf24" />
              <path d="M 178 100 Q 175 145, 170 195 L 230 195 Q 225 145, 222 100 Z" fill="#fbbf24" />
              <line x1="178" y1="115" x2="180" y2="180" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <line x1="222" y1="115" x2="220" y2="180" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <rect x="170" y="170" width="22" height="18" fill="#dc2626" rx="2" />
              <rect x="208" y="170" width="22" height="18" fill="#dc2626" rx="2" />
              <line x1="225" y1="195" x2="290" y2="195" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'goblet-squat': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes gobletSquat {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(45px); }
              }
              .gs-body { animation: gobletSquat 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="295" x2="370" y2="295" stroke="#6b7280" strokeWidth="2" />
            <g className="gs-body">
              <circle cx="200" cy="80" r="20" fill="#fbbf24" />
              <path d="M 178 100 Q 175 145, 170 195 L 230 195 Q 225 145, 222 100 Z" fill="#fbbf24" />
              <line x1="180" y1="115" x2="200" y2="135" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <line x1="220" y1="115" x2="200" y2="135" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
              <ellipse cx="200" cy="135" rx="22" ry="20" fill="#dc2626" />
              <line x1="180" y1="195" x2="170" y2="285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="220" y1="195" x2="230" y2="285" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <ellipse cx="170" cy="288" rx="18" ry="5" fill="#1f2937" />
              <ellipse cx="230" cy="288" rx="18" ry="5" fill="#1f2937" />
            </g>
          </>
        )
      },
      'foam-roll': {
        viewBox: "0 0 400 240",
        elements: (
          <>
            <style>{`
              @keyframes foamRoll {
                0%, 100% { transform: translateX(-25px); }
                50% { transform: translateX(25px); }
              }
              .fr-body { animation: foamRoll 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="215" x2="370" y2="215" stroke="#6b7280" strokeWidth="2" />
            <g className="fr-body">
              <ellipse cx="200" cy="170" rx="120" ry="20" fill="#fbbf24" />
              <circle cx="80" cy="160" r="20" fill="#fbbf24" />
              <line x1="100" y1="180" x2="100" y2="210" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="280" y1="170" x2="350" y2="195" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="290" y1="175" x2="360" y2="200" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            <ellipse cx="200" cy="195" rx="50" ry="14" fill="#1f2937" />
            <ellipse cx="200" cy="193" rx="48" ry="11" fill="#475569" />
          </>
        )
      },
      'world-greatest': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes wgsArm {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-150deg); }
              }
              .wgs-arm { animation: wgsArm 2.5s ease-in-out infinite; transform-origin: 200px 130px; transform-box: fill-box; }
            `}</style>
            <line x1="30" y1="255" x2="370" y2="255" stroke="#6b7280" strokeWidth="2" />
            <circle cx="120" cy="100" r="20" fill="#fbbf24" />
            <ellipse cx="200" cy="130" rx="80" ry="18" fill="#fbbf24" />
            <line x1="160" y1="150" x2="160" y2="240" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="280" y1="135" x2="340" y2="240" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="270" y1="145" x2="320" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="200" y1="125" x2="200" y2="245" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <g className="wgs-arm">
              <line x1="200" y1="130" x2="220" y2="60" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'hip-flexor': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes hipFlexor {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(-8px); }
              }
              .hf-arm { animation: hipFlexor 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="295" x2="370" y2="295" stroke="#6b7280" strokeWidth="2" />
            <rect x="240" y="200" width="100" height="22" fill="#475569" rx="3" />
            <rect x="245" y="222" width="10" height="65" fill="#334155" />
            <rect x="325" y="222" width="10" height="65" fill="#334155" />
            <circle cx="160" cy="100" r="20" fill="#fbbf24" />
            <path d="M 138 122 L 135 200 L 195 200 L 192 122 Z" fill="#fbbf24" />
            <g className="hf-arm">
              <line x1="158" y1="135" x2="140" y2="60" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <line x1="178" y1="135" x2="195" y2="200" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
            <line x1="170" y1="200" x2="170" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="190" y1="200" x2="280" y2="200" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="280" y1="200" x2="320" y2="200" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <text x="200" y="40" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle">Stisni zadnjico ✓</text>
          </>
        )
      },
      'thoracic-rotation': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes tspineRot {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(70deg); }
              }
              .ts-arm { animation: tspineRot 2.5s ease-in-out infinite; transform-origin: 180px 140px; transform-box: fill-box; }
            `}</style>
            <line x1="30" y1="255" x2="370" y2="255" stroke="#6b7280" strokeWidth="2" />
            <ellipse cx="200" cy="140" rx="80" ry="20" fill="#fbbf24" />
            <circle cx="115" cy="135" r="18" fill="#fbbf24" />
            <line x1="135" y1="155" x2="135" y2="240" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <line x1="265" y1="160" x2="265" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="240" y1="160" x2="240" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <g className="ts-arm">
              <line x1="180" y1="140" x2="200" y2="80" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="200" y1="80" x2="160" y2="80" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'ankle-mobility': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes ankleMobil {
                0%, 100% { transform: translateX(0px); }
                50% { transform: translateX(20px); }
              }
              .am-knee { animation: ankleMobil 2s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="295" x2="370" y2="295" stroke="#6b7280" strokeWidth="2" />
            <rect x="320" y="20" width="50" height="280" fill="#a3a3a3" />
            <rect x="320" y="20" width="8" height="280" fill="#525252" />
            <circle cx="180" cy="80" r="20" fill="#fbbf24" />
            <path d="M 158 100 L 155 200 L 215 200 L 212 100 Z" fill="#fbbf24" />
            <line x1="158" y1="115" x2="148" y2="200" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
            <line x1="212" y1="115" x2="222" y2="200" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
            <line x1="170" y1="200" x2="170" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <g className="am-knee">
              <line x1="200" y1="200" x2="265" y2="250" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="265" y1="250" x2="290" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <ellipse cx="290" cy="293" rx="22" ry="5" fill="#1f2937" />
            </g>
            <text x="280" y="240" fill="#10b981" fontSize="11" fontWeight="bold">→ zid</text>
          </>
        )
      },
      'pigeon-stretch': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes pigeonBreathe {
                0%, 100% { transform: scaleY(1); }
                50% { transform: scaleY(0.97); }
              }
              .pg-body { animation: pigeonBreathe 3s ease-in-out infinite; transform-origin: center; }
            `}</style>
            <line x1="30" y1="255" x2="370" y2="255" stroke="#6b7280" strokeWidth="2" />
            <g className="pg-body">
              {/* Glava */}
              <circle cx="100" cy="160" r="20" fill="#fbbf24" />
              {/* Trup nagnjen naprej */}
              <ellipse cx="180" cy="190" rx="80" ry="20" fill="#fbbf24" transform="rotate(-15 180 190)" />
              {/* Roke spredaj na tleh */}
              <line x1="130" y1="180" x2="80" y2="240" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="155" y1="195" x2="105" y2="245" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              {/* Sprednje koleno upognjeno */}
              <line x1="220" y1="200" x2="180" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="180" y1="245" x2="245" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              {/* Zadnja noga iztegnjena */}
              <line x1="240" y1="200" x2="340" y2="240" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'cars-shoulder': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes shoulderRotate {
                0% { transform: rotate(0deg); }
                25% { transform: rotate(180deg); }
                50% { transform: rotate(360deg); }
                75% { transform: rotate(180deg); }
                100% { transform: rotate(0deg); }
              }
              .cars-arm { animation: shoulderRotate 4s linear infinite; transform-origin: 200px 145px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="100" r="22" fill="#fbbf24" />
            <path d="M 178 122 L 173 220 L 227 220 L 222 122 Z" fill="#fbbf24" />
            {/* Statična roka */}
            <line x1="180" y1="135" x2="170" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            {/* Rotirajoča roka */}
            <g className="cars-arm">
              <line x1="220" y1="135" x2="280" y2="100" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <circle cx="280" cy="100" r="8" fill="#dc2626" />
            </g>
            <line x1="185" y1="220" x2="180" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="220" x2="220" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <text x="200" y="50" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle">CARs - kontrolirana rotacija</text>
          </>
        )
      },
      'cars-hip': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes hipRotate {
                0% { transform: rotate(0deg); }
                25% { transform: rotate(60deg); }
                50% { transform: rotate(0deg); }
                75% { transform: rotate(-30deg); }
                100% { transform: rotate(0deg); }
              }
              .cars-leg { animation: hipRotate 4s ease-in-out infinite; transform-origin: 220px 195px; transform-box: fill-box; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="80" r="20" fill="#fbbf24" />
            <path d="M 178 100 Q 175 145, 170 195 L 230 195 Q 225 145, 222 100 Z" fill="#fbbf24" />
            <line x1="178" y1="115" x2="172" y2="195" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
            <line x1="222" y1="115" x2="228" y2="195" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
            {/* Stojna noga */}
            <line x1="175" y1="195" x2="175" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <ellipse cx="175" cy="293" rx="18" ry="5" fill="#1f2937" />
            {/* Rotirajoča noga */}
            <g className="cars-leg">
              <line x1="220" y1="195" x2="220" y2="245" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="220" y1="245" x2="245" y2="270" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            <text x="320" y="180" fill="#10b981" fontSize="11" fontWeight="bold">↻</text>
          </>
        )
      },
      'lat-stretch': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes latBreathe {
                0%, 100% { transform: translateX(0); }
                50% { transform: translateX(-5px); }
              }
              .lat-body { animation: latBreathe 3s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            <rect x="320" y="40" width="15" height="255" fill="#374151" />
            <g className="lat-body">
              <circle cx="220" cy="100" r="20" fill="#fbbf24" />
              {/* Trup nagnjen */}
              <path d="M 198 122 L 183 220 L 237 220 L 242 122 Z" fill="#fbbf24" transform="rotate(15 220 170)" />
              {/* Roka držeč zid */}
              <line x1="240" y1="125" x2="320" y2="80" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              {/* Druga roka prosta */}
              <line x1="200" y1="125" x2="170" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              {/* Noge */}
              <line x1="195" y1="220" x2="180" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="225" y1="220" x2="240" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            {/* Razteg indikator */}
            <path d="M 160 150 L 130 130 L 140 150 L 130 170 Z" fill="#10b981" opacity="0.5" />
          </>
        )
      },
      'pec-doorway': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes pecLean {
                0%, 100% { transform: translateX(0); }
                50% { transform: translateX(8px); }
              }
              .pec-body { animation: pecLean 3s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="295" x2="350" y2="295" stroke="#6b7280" strokeWidth="2" />
            {/* Okvir vrat */}
            <rect x="60" y="20" width="20" height="280" fill="#374151" />
            <rect x="320" y="20" width="20" height="280" fill="#374151" />
            <g className="pec-body">
              <circle cx="200" cy="100" r="22" fill="#fbbf24" />
              <path d="M 178 122 L 173 220 L 227 220 L 222 122 Z" fill="#fbbf24" />
              {/* Roke v T-poziciji ob vratih */}
              <line x1="180" y1="135" x2="80" y2="135" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="220" y1="135" x2="320" y2="135" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              {/* Komolci pokrčeni */}
              <line x1="80" y1="135" x2="80" y2="180" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="320" y1="135" x2="320" y2="180" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              {/* Noge */}
              <line x1="185" y1="220" x2="170" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="215" y1="220" x2="230" y2="290" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
          </>
        )
      },
      'childs-pose': {
        viewBox: "0 0 400 240",
        elements: (
          <>
            <style>{`
              @keyframes childBreathe {
                0%, 100% { transform: scaleY(1); }
                50% { transform: scaleY(0.96); }
              }
              .child-body { animation: childBreathe 3s ease-in-out infinite; transform-origin: center bottom; }
            `}</style>
            <line x1="30" y1="215" x2="370" y2="215" stroke="#6b7280" strokeWidth="2" />
            <g className="child-body">
              {/* Klečeče noge */}
              <ellipse cx="280" cy="200" rx="50" ry="14" fill="#f59e0b" />
              {/* Telo nagnjeno naprej */}
              <ellipse cx="180" cy="180" rx="80" ry="18" fill="#fbbf24" transform="rotate(-10 180 180)" />
              {/* Glava blizu tal */}
              <circle cx="100" cy="180" r="18" fill="#fbbf24" />
              {/* Roke iztegnjene naprej */}
              <line x1="100" y1="180" x2="40" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="100" y1="190" x2="40" y2="210" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <text x="200" y="40" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle">Sprostitev 🧘</text>
          </>
        )
      },
      'figure-4': {
        viewBox: "0 0 400 240",
        elements: (
          <>
            <style>{`
              @keyframes f4Pull {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-6px); }
              }
              .f4-leg { animation: f4Pull 3s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="215" x2="370" y2="215" stroke="#6b7280" strokeWidth="2" />
            {/* Glava */}
            <circle cx="80" cy="160" r="18" fill="#fbbf24" />
            {/* Telo leže */}
            <ellipse cx="180" cy="180" rx="100" ry="18" fill="#fbbf24" />
            <g className="f4-leg">
              {/* Spodnja noga upognjena */}
              <line x1="270" y1="170" x2="240" y2="120" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="240" y1="120" x2="290" y2="100" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              {/* Druga noga - figure 4 */}
              <line x1="280" y1="175" x2="320" y2="120" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="320" y1="120" x2="270" y2="115" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            {/* Roke držijo */}
            <line x1="180" y1="170" x2="240" y2="125" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
          </>
        )
      },
      'spinal-twist': {
        viewBox: "0 0 400 240",
        elements: (
          <>
            <style>{`
              @keyframes twistKnees {
                0%, 100% { transform: translateX(0) translateY(0); }
                50% { transform: translateX(50px) translateY(-15px); }
              }
              .twist-knees { animation: twistKnees 3s ease-in-out infinite; }
            `}</style>
            <line x1="30" y1="215" x2="370" y2="215" stroke="#6b7280" strokeWidth="2" />
            {/* Glava obrnjena drugam */}
            <circle cx="80" cy="155" r="18" fill="#fbbf24" />
            {/* Telo leže */}
            <ellipse cx="180" cy="180" rx="100" ry="18" fill="#fbbf24" />
            {/* Roke v T-poziciji */}
            <line x1="180" y1="170" x2="180" y2="100" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
            <line x1="180" y1="170" x2="180" y2="210" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
            {/* Kolena rotirana */}
            <g className="twist-knees">
              <line x1="280" y1="170" x2="290" y2="120" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
              <line x1="280" y1="180" x2="290" y2="130" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            </g>
            <text x="200" y="40" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle">↻ Rotacija hrbtenice</text>
          </>
        )
      },
      'cobra-stretch': {
        viewBox: "0 0 400 240",
        elements: (
          <>
            <style>{`
              @keyframes cobraRise {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-15deg); }
              }
              .cobra-body { animation: cobraRise 3s ease-in-out infinite; transform-origin: 250px 200px; }
            `}</style>
            <line x1="30" y1="215" x2="370" y2="215" stroke="#6b7280" strokeWidth="2" />
            <g className="cobra-body">
              {/* Spodnji del telesa na tleh */}
              <ellipse cx="280" cy="200" rx="80" ry="14" fill="#fbbf24" />
              {/* Zgornji del dvignjen */}
              <ellipse cx="180" cy="160" rx="60" ry="18" fill="#fbbf24" transform="rotate(-20 180 160)" />
              {/* Glava gor */}
              <circle cx="100" cy="120" r="18" fill="#fbbf24" />
              {/* Roke ob telesu, podpora */}
              <line x1="160" y1="170" x2="160" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="200" y1="180" x2="200" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            <text x="200" y="40" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle">Ekstenzija hrbtenice</text>
          </>
        )
      },
      'physio-sigh': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes physioBreath {
                0% { transform: scaleY(1); }
                15% { transform: scaleY(1.15); }
                25% { transform: scaleY(1.25); }
                75% { transform: scaleY(0.85); }
                100% { transform: scaleY(1); }
              }
              .ps-lungs { animation: physioBreath 5s ease-in-out infinite; transform-origin: center; }
              @keyframes phaseLabel {
                0%, 15% { opacity: 0; }
                16%, 25% { opacity: 1; }
                26%, 100% { opacity: 0; }
              }
              .ps-label1 { animation: phaseLabel 5s linear infinite; }
              @keyframes phaseLabel2 {
                0%, 25% { opacity: 0; }
                26%, 35% { opacity: 1; }
                36%, 100% { opacity: 0; }
              }
              .ps-label2 { animation: phaseLabel2 5s linear infinite; }
              @keyframes phaseLabel3 {
                0%, 35% { opacity: 0; }
                36%, 75% { opacity: 1; }
                76%, 100% { opacity: 0; }
              }
              .ps-label3 { animation: phaseLabel3 5s linear infinite; }
            `}</style>
            <line x1="50" y1="255" x2="350" y2="255" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="80" r="20" fill="#fbbf24" />
            <path d="M 178 100 L 173 200 L 227 200 L 222 100 Z" fill="#fbbf24" />
            {/* Pljuča vizualizacija */}
            <g className="ps-lungs">
              <ellipse cx="190" cy="135" rx="14" ry="25" fill="#0ea5e9" opacity="0.7" />
              <ellipse cx="210" cy="135" rx="14" ry="25" fill="#0ea5e9" opacity="0.7" />
            </g>
            <line x1="180" y1="115" x2="170" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <line x1="220" y1="115" x2="230" y2="200" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <line x1="185" y1="200" x2="180" y2="250" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="200" x2="220" y2="250" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            {/* Faze */}
            <text x="200" y="40" className="ps-label1" fill="#10b981" fontSize="13" fontWeight="bold" textAnchor="middle">1️⃣ Vdih (nos)</text>
            <text x="200" y="40" className="ps-label2" fill="#3b82f6" fontSize="13" fontWeight="bold" textAnchor="middle">2️⃣ Drugi vdih (nos)</text>
            <text x="200" y="40" className="ps-label3" fill="#dc2626" fontSize="13" fontWeight="bold" textAnchor="middle">3️⃣ Dolg izdih (usta)</text>
          </>
        )
      },
      'box-breathing': {
        viewBox: "0 0 400 320",
        elements: (
          <>
            <style>{`
              @keyframes boxMove {
                0%, 25% { left: 0%; top: 100%; }
                25.1%, 50% { left: 100%; top: 100%; }
                50.1%, 75% { left: 100%; top: 0%; }
                75.1%, 100% { left: 0%; top: 0%; }
              }
              @keyframes boxLabel1 {
                0%, 24% { opacity: 1; }
                25%, 100% { opacity: 0.3; }
              }
              @keyframes boxLabel2 {
                0%, 24% { opacity: 0.3; }
                25%, 49% { opacity: 1; }
                50%, 100% { opacity: 0.3; }
              }
              @keyframes boxLabel3 {
                0%, 49% { opacity: 0.3; }
                50%, 74% { opacity: 1; }
                75%, 100% { opacity: 0.3; }
              }
              @keyframes boxLabel4 {
                0%, 74% { opacity: 0.3; }
                75%, 100% { opacity: 1; }
              }
              .box-dot {
                position: absolute;
                width: 24px; height: 24px;
                background: #10b981;
                border-radius: 50%;
                animation: boxMove 8s linear infinite;
              }
              .box-label-1 { animation: boxLabel1 8s linear infinite; }
              .box-label-2 { animation: boxLabel2 8s linear infinite; }
              .box-label-3 { animation: boxLabel3 8s linear infinite; }
              .box-label-4 { animation: boxLabel4 8s linear infinite; }
            `}</style>
            <rect x="100" y="60" width="200" height="200" stroke="#10b981" strokeWidth="4" fill="none" rx="12" />
            <text x="200" y="50" fill="#10b981" fontSize="14" fontWeight="bold" textAnchor="middle" className="box-label-3">⬅️ Izdih 4 sek</text>
            <text x="200" y="285" fill="#10b981" fontSize="14" fontWeight="bold" textAnchor="middle" className="box-label-1">➡️ Vdih 4 sek</text>
            <text x="60" y="160" fill="#10b981" fontSize="14" fontWeight="bold" textAnchor="middle" className="box-label-4">⬆️</text>
            <text x="60" y="180" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle" className="box-label-4">Drži 4s</text>
            <text x="340" y="160" fill="#10b981" fontSize="14" fontWeight="bold" textAnchor="middle" className="box-label-2">⬇️</text>
            <text x="340" y="180" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle" className="box-label-2">Drži 4s</text>
            {/* Kvadrat z animacijo */}
            <circle cx="100" cy="260" r="10" fill="#10b981">
              <animate attributeName="cx" values="100;300;300;100;100" dur="8s" repeatCount="indefinite" />
              <animate attributeName="cy" values="260;260;60;60;260" dur="8s" repeatCount="indefinite" />
            </circle>
          </>
        )
      },
      '478-breathing': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes breathe478 {
                0%, 21% { transform: scale(1.2); }
                22%, 57% { transform: scale(1.2); }
                58%, 100% { transform: scale(0.7); }
              }
              .breathing-circle { animation: breathe478 19s ease-in-out infinite; transform-origin: center; }
              @keyframes label1 {
                0%, 21% { opacity: 1; }
                22%, 100% { opacity: 0; }
              }
              @keyframes label2 {
                0%, 21% { opacity: 0; }
                22%, 57% { opacity: 1; }
                58%, 100% { opacity: 0; }
              }
              @keyframes label3 {
                0%, 57% { opacity: 0; }
                58%, 100% { opacity: 1; }
              }
              .l-1 { animation: label1 19s linear infinite; }
              .l-2 { animation: label2 19s linear infinite; }
              .l-3 { animation: label3 19s linear infinite; }
            `}</style>
            <line x1="50" y1="255" x2="350" y2="255" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="140" r="60" fill="#0ea5e9" opacity="0.3" className="breathing-circle" />
            <circle cx="200" cy="140" r="40" fill="#0ea5e9" opacity="0.6" className="breathing-circle" />
            <text x="200" y="150" fill="#0ea5e9" fontSize="32" fontWeight="bold" textAnchor="middle" className="l-1">4</text>
            <text x="200" y="150" fill="#f59e0b" fontSize="32" fontWeight="bold" textAnchor="middle" className="l-2">7</text>
            <text x="200" y="150" fill="#dc2626" fontSize="32" fontWeight="bold" textAnchor="middle" className="l-3">8</text>
            <text x="200" y="35" fill="#10b981" fontSize="13" fontWeight="bold" textAnchor="middle" className="l-1">Vdih 4 sek</text>
            <text x="200" y="35" fill="#10b981" fontSize="13" fontWeight="bold" textAnchor="middle" className="l-2">Drži 7 sek</text>
            <text x="200" y="35" fill="#10b981" fontSize="13" fontWeight="bold" textAnchor="middle" className="l-3">Izdih 8 sek</text>
            <text x="200" y="225" fill="#6b7280" fontSize="11" textAnchor="middle">Idealno pred spanjem 😴</text>
          </>
        )
      },
      'desk-stretch': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes deskShoulder {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-12px); }
              }
              .desk-shoulders { animation: deskShoulder 2s ease-in-out infinite; }
            `}</style>
            <line x1="50" y1="255" x2="350" y2="255" stroke="#6b7280" strokeWidth="2" />
            {/* Stol */}
            <rect x="140" y="180" width="120" height="20" fill="#475569" />
            <rect x="140" y="80" width="20" height="120" fill="#475569" />
            <rect x="155" y="200" width="10" height="50" fill="#334155" />
            <rect x="245" y="200" width="10" height="50" fill="#334155" />
            {/* Glava */}
            <circle cx="200" cy="60" r="20" fill="#fbbf24" />
            {/* Trup sede */}
            <path d="M 178 80 L 173 175 L 227 175 L 222 80 Z" fill="#fbbf24" />
            {/* Animirane ramena */}
            <g className="desk-shoulders">
              <line x1="180" y1="95" x2="120" y2="100" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
              <line x1="220" y1="95" x2="280" y2="100" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            </g>
            {/* Noge sede */}
            <line x1="185" y1="175" x2="185" y2="225" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="175" x2="215" y2="225" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <text x="200" y="35" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle">⬆️⬇️ Sproščanje ramen</text>
          </>
        )
      },
      'wim-hof': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes wimHof {
                0%, 100% { transform: scale(0.9); }
                50% { transform: scale(1.15); }
              }
              .wh-circle { animation: wimHof 1.5s ease-in-out infinite; transform-origin: center; }
            `}</style>
            <line x1="50" y1="255" x2="350" y2="255" stroke="#6b7280" strokeWidth="2" />
            <circle cx="200" cy="140" r="70" fill="#dc2626" opacity="0.2" className="wh-circle" />
            <circle cx="200" cy="140" r="50" fill="#dc2626" opacity="0.4" className="wh-circle" />
            <circle cx="200" cy="140" r="30" fill="#dc2626" opacity="0.7" className="wh-circle" />
            <circle cx="200" cy="80" r="20" fill="#fbbf24" />
            <text x="200" y="148" fill="white" fontSize="14" fontWeight="bold" textAnchor="middle">⚡</text>
            <text x="200" y="225" fill="#dc2626" fontSize="11" fontWeight="bold" textAnchor="middle">30-40 hitrih dihov + zadrži</text>
            <text x="200" y="240" fill="#6b7280" fontSize="9" textAnchor="middle">⚠️ SAMO sede/leže</text>
          </>
        )
      },
      'neck-roll': {
        viewBox: "0 0 400 280",
        elements: (
          <>
            <style>{`
              @keyframes neckTilt {
                0%, 100% { transform: rotate(-25deg); }
                50% { transform: rotate(25deg); }
              }
              .nr-head { animation: neckTilt 4s ease-in-out infinite; transform-origin: 200px 110px; }
            `}</style>
            <line x1="50" y1="255" x2="350" y2="255" stroke="#6b7280" strokeWidth="2" />
            <g className="nr-head">
              <circle cx="200" cy="80" r="22" fill="#fbbf24" />
              <line x1="200" y1="100" x2="200" y2="120" stroke="#fbbf24" strokeWidth="14" strokeLinecap="round" />
            </g>
            <path d="M 178 122 L 173 220 L 227 220 L 222 122 Z" fill="#fbbf24" />
            <line x1="180" y1="135" x2="160" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <line x1="220" y1="135" x2="240" y2="220" stroke="#f59e0b" strokeWidth="11" strokeLinecap="round" />
            <line x1="185" y1="220" x2="180" y2="250" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <line x1="215" y1="220" x2="220" y2="250" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
            <text x="200" y="40" fill="#10b981" fontSize="11" fontWeight="bold" textAnchor="middle">↔️ Razteg vratu</text>
          </>
        )
      }
    };

    const anim = animations[type] || animations['squat'];
    return (
      <svg viewBox={anim.viewBox} className="w-full h-full">
        {anim.elements}
      </svg>
    );
  };

  // 🔄 Sistem zamenjave vaj
  // Alternative za vsako vajo - skupina po mišicah/funkciji
  const exerciseAlternatives = {
    // PRSI
    'bench': [
      { id: 'incline-db', reason: 'Zgornje prsi, varnejše za rame' },
      { id: 'tricep-push', reason: 'Brez palice, lažje na sklepe' }
    ],
    'incline-db': [
      { id: 'bench', reason: 'Sestavljena z palico' },
      { id: 'tricep-push', reason: 'Izolacija prsi/triceps' }
    ],
    
    // HRBET
    'pullup': [
      { id: 'lat-pull', reason: 'Lažji, na stroju' },
      { id: 'row', reason: 'Veslanje za debelino hrbta' }
    ],
    'lat-pull': [
      { id: 'pullup', reason: 'Težji, lastna teža' },
      { id: 'row', reason: 'Veslanje, debelina' }
    ],
    'row': [
      { id: 'lat-pull', reason: 'Vlek navzdol' },
      { id: 'face-pull', reason: 'Zadnji deltoid + zdravje ramen' }
    ],
    'face-pull': [
      { id: 'row', reason: 'Klasično veslanje' },
      { id: 'lat-pull', reason: 'Vlek navzdol' }
    ],
    
    // NOGE - počep alternative
    'squat': [
      { id: 'goblet-squat', reason: 'Lažje, brez palice' },
      { id: 'leg-press', reason: 'Stroj, manj stresa za hrbet' },
      { id: 'split-squat', reason: 'Unilateralno, manj teže' }
    ],
    'goblet-squat': [
      { id: 'squat', reason: 'S palico, težje' },
      { id: 'leg-press', reason: 'Stroj, podobno' }
    ],
    'leg-press': [
      { id: 'squat', reason: 'Sestavljena, palica' },
      { id: 'split-squat', reason: 'Unilateralno' },
      { id: 'goblet-squat', reason: 'Brez stroja' }
    ],
    'split-squat': [
      { id: 'sl-rdl', reason: 'Single-leg fokus na zadnjico' },
      { id: 'leg-press', reason: 'Bilateralno na stroju' },
      { id: 'goblet-squat', reason: 'Bilateralno z utežjo' }
    ],
    
    // MRTVI DVIG
    'deadlift': [
      { id: 'rdl', reason: 'Romunski - manj stresa za hrbet' },
      { id: 'sl-rdl', reason: 'Unilateralno, manjše uteži' },
      { id: 'hip-thrust', reason: 'Fokus na zadnjico' }
    ],
    'rdl': [
      { id: 'deadlift', reason: 'Klasični mrtvi dvig' },
      { id: 'sl-rdl', reason: 'Single-leg variacija' },
      { id: 'leg-curl', reason: 'Izolacija zadnjih stegen' }
    ],
    'sl-rdl': [
      { id: 'rdl', reason: 'Bilateralno' },
      { id: 'leg-curl', reason: 'Stroj za zadnja stegna' }
    ],
    
    // ZADNJICA
    'hip-thrust': [
      { id: 'rdl', reason: 'Romunski mrtvi dvig' },
      { id: 'sl-rdl', reason: 'Single-leg' }
    ],
    
    // RAMENA
    'ohp': [
      { id: 'lateral', reason: 'Brez stresa na rame' },
      { id: 'face-pull', reason: 'Zadnji deltoid + zdravje' }
    ],
    'lateral': [
      { id: 'ohp', reason: 'Sestavljena za ramena' },
      { id: 'face-pull', reason: 'Zadnji deltoid' }
    ],
    
    // ROKE
    'curl': [
      { id: 'hammer', reason: 'Hammer prijem, brachioradialis' }
    ],
    'hammer': [
      { id: 'curl', reason: 'Klasični biceps curl' }
    ],
    'tricep-push': [
      { id: 'overhead-tri', reason: 'Razteg triceps' }
    ],
    'overhead-tri': [
      { id: 'tricep-push', reason: 'Pushdown' }
    ],
    
    // NOGE - izolacija
    'leg-curl': [
      { id: 'rdl', reason: 'Sestavljena vaja' },
      { id: 'sl-rdl', reason: 'Single-leg' }
    ],
    'leg-ext': [
      { id: 'split-squat', reason: 'Sestavljena vaja' },
      { id: 'goblet-squat', reason: 'Sestavljena, prosta utež' }
    ],
    'calf': [
      { id: 'split-squat', reason: 'Vključuje meča' }
    ],
    
    // CORE
    'plank': [
      { id: 'side-plank', reason: 'Bočni stabilizatorji' },
      { id: 'dead-bug', reason: 'Anti-extension' },
      { id: 'bird-dog', reason: 'Anti-rotation' }
    ],
    'curl-up': [
      { id: 'dead-bug', reason: 'Brez kompresije hrbtenice' },
      { id: 'plank', reason: 'Statična stabilnost' }
    ],
    'side-plank': [
      { id: 'plank', reason: 'Bilateralna stabilnost' },
      { id: 'pallof-press', reason: 'Anti-rotacija' }
    ],
    'bird-dog': [
      { id: 'dead-bug', reason: 'Anti-extension' },
      { id: 'pallof-press', reason: 'Anti-rotation' }
    ],
    'dead-bug': [
      { id: 'bird-dog', reason: 'Quadruped variacija' },
      { id: 'curl-up', reason: 'McGill curl-up' }
    ],
    'pallof-press': [
      { id: 'side-plank', reason: 'Stabilnost' },
      { id: 'bird-dog', reason: 'Stabilnost' }
    ],
    
    // POWER CLEAN - le sestavljena za napredne
    'power-clean': [
      { id: 'deadlift', reason: 'Brez eksplozivne komponente' },
      { id: 'rdl', reason: 'Lažji hip-hinge vzorec' }
    ],
    
    // MOBILITY - alternative znotraj kategorije
    'foam-roll': [
      { id: 'world-greatest', reason: 'Aktivni razteg' },
      { id: 'thoracic-rotation', reason: 'T-spine mobility' }
    ],
    'world-greatest': [
      { id: 'thoracic-rotation', reason: 'T-spine fokus' },
      { id: 'hip-flexor', reason: 'Hip flexor razteg' }
    ],
    'hip-flexor': [
      { id: 'pigeon-stretch', reason: 'Globlji razteg bokov' },
      { id: 'figure-4', reason: 'Lažji, na hrbtu' }
    ],
    'thoracic-rotation': [
      { id: 'world-greatest', reason: 'Z lunge gibanjem' },
      { id: 'spinal-twist', reason: 'Pasivni razteg' }
    ],
    'ankle-mobility': [
      { id: 'foam-roll', reason: 'Sproščanje meč' }
    ],
    
    // RAZTEG
    'pigeon-stretch': [
      { id: 'figure-4', reason: 'Lažji, na hrbtu' },
      { id: 'hip-flexor', reason: 'Hip flexor fokus' }
    ],
    'figure-4': [
      { id: 'pigeon-stretch', reason: 'Globlji razteg' },
      { id: 'spinal-twist', reason: 'Z rotacijo' }
    ],
    'lat-stretch': [
      { id: 'childs-pose', reason: 'Sproščanje hrbta' },
      { id: 'thoracic-rotation', reason: 'T-spine mobility' }
    ],
    'pec-doorway': [
      { id: 'thoracic-rotation', reason: 'T-spine in prsi' }
    ],
    'childs-pose': [
      { id: 'cobra-stretch', reason: 'Ekstenzija hrbta' },
      { id: 'spinal-twist', reason: 'Rotacija' }
    ],
    'spinal-twist': [
      { id: 'childs-pose', reason: 'Mirovanje' },
      { id: 'figure-4', reason: 'Glute razteg' }
    ],
    'cobra-stretch': [
      { id: 'childs-pose', reason: 'Nasprotje (fleksija)' },
      { id: 'thoracic-rotation', reason: 'T-spine' }
    ],
    
    // CARS
    'cars-shoulder': [
      { id: 'thoracic-rotation', reason: 'T-spine rotacija' },
      { id: 'pec-doorway', reason: 'Razteg prsi' }
    ],
    'cars-hip': [
      { id: 'pigeon-stretch', reason: 'Pasivni razteg' },
      { id: 'world-greatest', reason: 'Dinamični razteg' }
    ],
    
    // DIHANJE - alternative
    'physio-sigh': [
      { id: 'box-breathing', reason: 'Za fokus' },
      { id: '478-breathing', reason: 'Za sprostitev' }
    ],
    'box-breathing': [
      { id: 'physio-sigh', reason: 'Hitra pomiritev' },
      { id: '478-breathing', reason: 'Globja sprostitev' }
    ],
    '478-breathing': [
      { id: 'box-breathing', reason: 'Brez zadrževanja' },
      { id: 'physio-sigh', reason: 'Kratka pomiritev' }
    ],
    'wim-hof': [
      { id: 'box-breathing', reason: 'Varnejša alternativa' },
      { id: 'physio-sigh', reason: 'Hitra energija' }
    ],
    'desk-stretch': [
      { id: 'neck-roll', reason: 'Samo vrat' },
      { id: 'thoracic-rotation', reason: 'T-spine' }
    ],
    'neck-roll': [
      { id: 'desk-stretch', reason: 'Celotna pisarniška rutina' }
    ]
  };
  
  // State za zamenjave - shrani v localStorage
  const [exerciseSwaps, setExerciseSwaps] = useState({});
  
  useEffect(() => {
    try {
      const saved = localStorage.getItem('fitscience_swaps');
      if (saved) setExerciseSwaps(JSON.parse(saved));
    } catch (e) {}
  }, []);
  
  useEffect(() => {
    try {
      localStorage.setItem('fitscience_swaps', JSON.stringify(exerciseSwaps));
    } catch (e) {}
  }, [exerciseSwaps]);
  
  // State za swap modal
  const [swapModalContext, setSwapModalContext] = useState(null);
  // { programId, dayIdx, exerciseIdx, originalExercise }
  
  // Pridobi prikazano vajo (originalna ali zamenjana)
  const getDisplayedExercise = (programId, dayIdx, exerciseIdx, originalExercise) => {
    const swapKey = `${programId}-${dayIdx}-${exerciseIdx}`;
    const swappedId = exerciseSwaps[swapKey];
    if (swappedId && exerciseDatabase[swappedId]) {
      // Vrnemo prilagojeno vajo z istimi parametri (sets, reps, rest, rpe)
      return {
        ...originalExercise,
        id: swappedId,
        name: exerciseDatabase[swappedId].name,
        isSwapped: true,
        originalId: originalExercise.id
      };
    }
    return originalExercise;
  };
  
  // Apply swap
  const applySwap = (programId, dayIdx, exerciseIdx, newExerciseId) => {
    const swapKey = `${programId}-${dayIdx}-${exerciseIdx}`;
    setExerciseSwaps(prev => ({ ...prev, [swapKey]: newExerciseId }));
    setSwapModalContext(null);
  };
  
  // Reset swap
  const resetSwap = (programId, dayIdx, exerciseIdx) => {
    const swapKey = `${programId}-${dayIdx}-${exerciseIdx}`;
    setExerciseSwaps(prev => {
      const updated = { ...prev };
      delete updated[swapKey];
      return updated;
    });
    setSwapModalContext(null);
  };

  // 🏆 Achievement sistem
  const checkAchievements = () => {
    const totalSessions = new Set(workoutHistory.map(h => h.sessionId)).size;
    const totalSets = workoutHistory.length;
    const totalVolume = workoutHistory.reduce((s, h) => s + (h.weight * h.reps), 0);
    const uniqueExercises = new Set(workoutHistory.map(h => h.exerciseId)).size;
    
    // Streak izračun
    let streak = 0;
    if (workoutHistory.length > 0) {
      const dates = [...new Set(workoutHistory.map(h => h.date))].sort().reverse();
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      if (dates[0] === today || dates[0] === yesterday) {
        streak = 1;
        let prev = new Date(dates[0]);
        for (let i = 1; i < dates.length; i++) {
          const cur = new Date(dates[i]);
          if ((prev - cur) / 86400000 === 1) { streak++; prev = cur; }
          else break;
        }
      }
    }
    
    return [
      { id: 'first', icon: '🎯', title: 'Prvi korak', desc: 'Opravi prvi trening', unlocked: totalSessions >= 1, progress: Math.min(totalSessions, 1), max: 1 },
      { id: 'streak3', icon: '🔥', title: '3-dnevni niz', desc: '3 dni zaporedoma', unlocked: streak >= 3, progress: Math.min(streak, 3), max: 3 },
      { id: 'streak7', icon: '⚡', title: 'Tedenski bojevnik', desc: '7 dni zaporedoma', unlocked: streak >= 7, progress: Math.min(streak, 7), max: 7 },
      { id: 'streak30', icon: '🏆', title: 'Mesečni mojster', desc: '30 dni zaporedoma', unlocked: streak >= 30, progress: Math.min(streak, 30), max: 30 },
      { id: 'sessions10', icon: '💪', title: 'Vztrajnost', desc: '10 treningov', unlocked: totalSessions >= 10, progress: Math.min(totalSessions, 10), max: 10 },
      { id: 'sessions50', icon: '🦾', title: 'Profesionalec', desc: '50 treningov', unlocked: totalSessions >= 50, progress: Math.min(totalSessions, 50), max: 50 },
      { id: 'sessions100', icon: '👑', title: 'Stotnik', desc: '100 treningov', unlocked: totalSessions >= 100, progress: Math.min(totalSessions, 100), max: 100 },
      { id: 'volume1000', icon: '📊', title: 'Tona dvignjenega', desc: '1.000 kg skupaj', unlocked: totalVolume >= 1000, progress: Math.min(totalVolume, 1000), max: 1000 },
      { id: 'volume10000', icon: '🏋️', title: '10 ton', desc: '10.000 kg skupaj', unlocked: totalVolume >= 10000, progress: Math.min(totalVolume, 10000), max: 10000 },
      { id: 'volume100000', icon: '🚀', title: '100 ton', desc: '100.000 kg skupaj', unlocked: totalVolume >= 100000, progress: Math.min(totalVolume, 100000), max: 100000 },
      { id: 'exercises20', icon: '🌟', title: 'Vsestranski', desc: '20 različnih vaj', unlocked: uniqueExercises >= 20, progress: Math.min(uniqueExercises, 20), max: 20 },
      { id: 'sets100', icon: '⭐', title: '100 serij', desc: 'Skupaj 100 serij', unlocked: totalSets >= 100, progress: Math.min(totalSets, 100), max: 100 },
      { id: 'sets1000', icon: '💎', title: '1000 serij', desc: 'Skupaj 1000 serij', unlocked: totalSets >= 1000, progress: Math.min(totalSets, 1000), max: 1000 }
    ];
  };
  
  // 📅 Koledar - dnevi treningov
  const getWorkoutDays = () => {
    const dates = [...new Set(workoutHistory.map(h => h.date))];
    return new Set(dates);
  };

  // Statistike - realne iz localStorage
  const stats = (() => {
    const totalSessions = new Set(workoutHistory.map(h => h.sessionId)).size;
    const totalVol = workoutHistory.reduce((s, h) => s + (h.weight * h.reps), 0);
    
    // Tedenske
    const weekAgo = Date.now() - 7 * 86400000;
    const thisWeekSessions = new Set(
      workoutHistory.filter(h => new Date(h.date).getTime() > weekAgo).map(h => h.sessionId)
    ).size;
    
    // Streak
    let streak = 0;
    if (workoutHistory.length > 0) {
      const dates = [...new Set(workoutHistory.map(h => h.date))].sort().reverse();
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      if (dates[0] === today || dates[0] === yesterday) {
        streak = 1;
        let prev = new Date(dates[0]);
        for (let i = 1; i < dates.length; i++) {
          const cur = new Date(dates[i]);
          if ((prev - cur) / 86400000 === 1) { streak++; prev = cur; }
          else break;
        }
      }
    }
    
    return {
      workoutsCompleted: totalSessions,
      streak,
      totalVolume: Math.round(totalVol),
      weeklyGoal: 4,
      thisWeek: thisWeekSessions
    };
  })();

  const toggleWorkoutComplete = (programId, dayIdx) => {
    const key = `${programId}-${dayIdx}`;
    setCompletedWorkouts(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const HomePage = () => (
    <div className="space-y-6 pb-20">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 p-6 text-white shadow-2xl">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-yellow-300/20 rounded-full blur-3xl"></div>
        <div className="relative">
          <div className="flex items-center gap-2 mb-3">
            <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold tracking-wider uppercase">
              ✨ Znanstveno utemeljeno
            </div>
          </div>
          <h1 className="text-4xl font-black mb-2 leading-tight">FitScience</h1>
          <p className="text-white/90 text-lg font-medium mb-4">
            Po načelih vrhunskih trenerjev sveta
          </p>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="px-3 py-1.5 bg-black/20 backdrop-blur-md rounded-full">Mike Israetel</span>
            <span className="px-3 py-1.5 bg-black/20 backdrop-blur-md rounded-full">Jeff Nippard</span>
            <span className="px-3 py-1.5 bg-black/20 backdrop-blur-md rounded-full">Andy Galpin</span>
            <span className="px-3 py-1.5 bg-black/20 backdrop-blur-md rounded-full">Brad Schoenfeld</span>
          </div>
        </div>
      </div>

      {/* Statistike */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <Flame className="w-5 h-5 text-orange-500" />
            <span className="text-xs font-bold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full">+2</span>
          </div>
          <div className="text-2xl font-black text-gray-900">{stats.streak}</div>
          <div className="text-xs text-gray-500 font-medium">Dni zaporedoma</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <Dumbbell className="w-5 h-5 text-blue-500" />
            <span className="text-xs font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">📈</span>
          </div>
          <div className="text-2xl font-black text-gray-900">{stats.workoutsCompleted}</div>
          <div className="text-xs text-gray-500 font-medium">Treningov opravljenih</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <BarChart3 className="w-5 h-5 text-emerald-500" />
            <span className="text-xs font-bold text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded-full">kg</span>
          </div>
          <div className="text-2xl font-black text-gray-900">{stats.totalVolume.toLocaleString()}</div>
          <div className="text-xs text-gray-500 font-medium">Skupni volumen</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <Target className="w-5 h-5 text-purple-500" />
            <span className="text-xs font-bold text-purple-500 bg-purple-50 px-2 py-0.5 rounded-full">{stats.thisWeek}/{stats.weeklyGoal}</span>
          </div>
          <div className="text-2xl font-black text-gray-900">{Math.min(100, Math.round((stats.thisWeek / stats.weeklyGoal) * 100))}%</div>
          <div className="text-xs text-gray-500 font-medium">Tedenski cilj</div>
        </div>
      </div>

      {/* Filter težavnosti */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-black text-gray-900">Programi treningov</h2>
          <span className="text-xs font-bold text-gray-500">{Object.keys(programs).length} programov</span>
        </div>
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1 -mx-4 px-4">
          {[
            { id: 'all', label: 'Vsi', emoji: '🎯' },
            { id: 'Začetnik', label: 'Začetnik', emoji: '🌱' },
            { id: 'Srednje napredno', label: 'Srednje', emoji: '⚡' },
            { id: 'Napredno', label: 'Napredno', emoji: '🔥' }
          ].map(filter => (
            <button
              key={filter.id}
              onClick={() => setLevelFilter(filter.id)}
              className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all flex-shrink-0 ${
                levelFilter === filter.id
                  ? 'bg-gray-900 text-white shadow-lg'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
            >
              {filter.emoji} {filter.label}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {Object.values(programs)
            .filter(p => levelFilter === 'all' || p.level === levelFilter)
            .map((program) => (
            <button
              key={program.id}
              onClick={() => {
                setSelectedProgram(program);
                setActiveTab('program');
              }}
              className={`w-full bg-gradient-to-br ${program.color} rounded-2xl p-5 text-white text-left shadow-lg active:scale-98 transition-transform relative overflow-hidden`}
            >
              <div className="absolute -top-4 -right-4 text-7xl opacity-20">{program.icon}</div>
              <div className="relative">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full backdrop-blur-md">{program.level}</span>
                </div>
                <h3 className="text-xl font-black mb-1">{program.name}</h3>
                <p className="text-sm text-white/90 mb-3">{program.author}</p>
                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {program.duration}</span>
                  <span className="flex items-center gap-1"><Target className="w-3 h-3" /> {program.goal}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 🧠 AI Pomočnik - GLAVNI (brezplačen) */}
      <button
        onClick={() => setActiveTab('aiassistant')}
        className="w-full bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 rounded-2xl p-5 text-white relative overflow-hidden shadow-lg active:scale-98 transition-transform text-left"
      >
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-yellow-300/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-emerald-300/30 rounded-full blur-2xl"></div>
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="px-2.5 py-1 bg-yellow-400 text-gray-900 rounded-full text-[10px] font-black tracking-wider">
                ✨ NOVO
              </div>
              <div className="px-2.5 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black tracking-wider">
                BREZPLAČEN
              </div>
            </div>
            <Brain className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-black mb-1 leading-tight">💬 AI Pomočnik</h3>
          <p className="text-sm text-white/90 leading-relaxed mb-3">
            Vprašaj me karkoli o treningu. <span className="font-bold">Deluje takoj, brez registracij.</span>
          </p>
          <div className="flex items-center gap-1.5 text-xs font-bold">
            Začni pogovor
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </button>

      {/* AI Coach - decision tree izbirnik programov */}
      <button
        onClick={() => setActiveTab('coach')}
        className="w-full bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-600 rounded-2xl p-5 text-white relative overflow-hidden shadow-lg active:scale-98 transition-transform text-left"
      >
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-yellow-300/20 rounded-full blur-3xl"></div>
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="px-2.5 py-1 bg-yellow-400 text-gray-900 rounded-full text-[10px] font-black tracking-wider">
                ✨ NOVO
              </div>
              <div className="px-2.5 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black tracking-wider">
                AI COACH
              </div>
            </div>
            <Brain className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-black mb-1 leading-tight">🧠 Naj AI izbere zate</h3>
          <p className="text-sm text-white/90 leading-relaxed mb-3">
            Odgovori na 5 vprašanj in dobi <span className="font-bold">popolnoma prilagojen program</span> iz baze 20 vrhunskih trenerjev.
          </p>
          <div className="flex items-center gap-1.5 text-xs font-bold">
            Začni zdaj
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </button>

      {/* Why Mode - Unique selling feature */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-2xl p-5 text-white relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-yellow-300/20 rounded-full blur-3xl"></div>
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <div className="px-2.5 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black tracking-wider uppercase">
              ✨ EDINSTVENO
            </div>
            <div className="px-2.5 py-1 bg-yellow-400 text-gray-900 rounded-full text-[10px] font-black tracking-wider uppercase">
              WHY MODE
            </div>
          </div>
          <h3 className="text-xl font-black mb-2 leading-tight">Razumi ZAKAJ za vsako odločitev</h3>
          <p className="text-sm text-white/90 leading-relaxed mb-3">
            Druge aplikacije ti rečejo "naredi 3×8". <span className="font-bold">Mi ti pojasnimo zakaj</span> točno toliko serij, ponovitev, počitka. Z znanstvenimi referencami.
          </p>
          <div className="flex items-center gap-2 bg-white/15 backdrop-blur-md rounded-xl p-3">
            <Info className="w-4 h-4 flex-shrink-0" />
            <p className="text-xs font-medium">
              Klikni <span className="font-black">ⓘ</span> ikono ob katerikoli vrednosti v treningih
            </p>
          </div>
        </div>
      </div>

      {/* Znanstveni nasveti */}
      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-5 border border-indigo-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">Znanstveni nasvet dneva</div>
            <h4 className="font-black text-gray-900 mb-1">Optimalni volumen za rast</h4>
            <p className="text-sm text-gray-600 leading-relaxed">
              Po raziskavah <span className="font-bold">dr. Mika Israetela</span>, je optimalni tedenski volumen <span className="font-bold text-indigo-600">10-20 serij</span> na mišično skupino. Manj kot 10 = pod-stimulacija, več kot 20 = pretreniranost.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const ProgramPage = () => (
    <div className="pb-20">
      <button
        onClick={() => setActiveTab('home')}
        className="flex items-center gap-2 mb-4 text-gray-600 font-semibold"
      >
        <ArrowLeft className="w-5 h-5" /> Nazaj
      </button>

      <div className={`bg-gradient-to-br ${selectedProgram.color} rounded-3xl p-6 text-white shadow-xl mb-6 relative overflow-hidden`}>
        <div className="absolute -top-10 -right-10 text-9xl opacity-10">{selectedProgram.icon}</div>
        <div className="relative">
          <h1 className="text-3xl font-black mb-1">{selectedProgram.name}</h1>
          <p className="text-white/90 mb-4">{selectedProgram.author}</p>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/20 backdrop-blur-md rounded-xl p-3">
              <div className="text-xs text-white/80">Nivo</div>
              <div className="font-bold text-sm">{selectedProgram.level}</div>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-xl p-3">
              <div className="text-xs text-white/80">Pogostost</div>
              <div className="font-bold text-sm">{selectedProgram.duration}</div>
            </div>
            <div className="bg-white/20 backdrop-blur-md rounded-xl p-3">
              <div className="text-xs text-white/80">Cilj</div>
              <div className="font-bold text-sm">{selectedProgram.goal}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Znanstvena podlaga */}
      <div className="bg-white rounded-2xl p-5 mb-6 border-l-4 border-indigo-500 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Brain className="w-5 h-5 text-indigo-500" />
          <h3 className="font-black text-gray-900">Znanstvena podlaga</h3>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed">{selectedProgram.science}</p>
      </div>

      {/* Dnevi treninga */}
      <h2 className="text-xl font-black text-gray-900 mb-3">Dnevi treninga</h2>
      <div className="space-y-3">
        {selectedProgram.days.map((day, dayIdx) => {
          const isCompleted = completedWorkouts[`${selectedProgram.id}-${dayIdx}`];
          return (
            <div key={dayIdx} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Dan {dayIdx + 1}</div>
                    <h3 className="text-xl font-black text-gray-900">{day.name}</h3>
                  </div>
                  <button
                    onClick={() => toggleWorkoutComplete(selectedProgram.id, dayIdx)}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                      isCompleted
                        ? 'bg-emerald-500 text-white'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    <CheckCircle2 className="w-6 h-6" />
                  </button>
                </div>

                {/* 🎯 ZAČNI TRENING gumb */}
                <button
                  onClick={() => {
                    setActiveWorkout({
                      programId: selectedProgram.id,
                      dayIdx,
                      exerciseIdx: 0,
                      setIdx: 0,
                      startTime: Date.now()
                    });
                    setWorkoutLog({});
                    setActiveTab('workout');
                  }}
                  className="w-full mb-4 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl p-4 font-black text-base shadow-md active:scale-98 transition-transform flex items-center justify-center gap-2"
                >
                  <Play className="w-5 h-5 fill-white" />
                  ZAČNI TRENING
                </button>

                <div className="space-y-2">
                  {day.exercises.map((exercise, exIdx) => {
                    const displayed = getDisplayedExercise(selectedProgram.id, dayIdx, exIdx, exercise);
                    const isSwapped = displayed.isSwapped;
                    const hasAlternatives = exerciseAlternatives[displayed.id]?.length > 0;
                    
                    return (
                    <div
                      key={exIdx}
                      className={`rounded-xl transition-colors overflow-hidden ${
                        isSwapped 
                          ? 'bg-violet-50 hover:bg-violet-100 ring-1 ring-violet-200' 
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <button
                        onClick={() => setSelectedExercise(exerciseDatabase[displayed.id])}
                        className="w-full flex items-center gap-3 p-3 text-left"
                      >
                        <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-red-100 rounded-xl flex items-center justify-center flex-shrink-0 relative">
                          <span className="text-lg font-black text-orange-600">{exIdx + 1}</span>
                          {exerciseDatabase[displayed.id]?.imageName && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm">
                              <Play className="w-2.5 h-2.5 text-white fill-white" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-gray-900 text-sm truncate flex items-center gap-1">
                            {displayed.name}
                            {isSwapped && (
                              <span className="text-[10px] bg-violet-200 text-violet-800 px-1.5 py-0.5 rounded-full font-black">⇄ ZAMENJANA</span>
                            )}
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                      </button>
                      {/* Why Mode parametri */}
                      <div className="px-3 pb-3 flex flex-wrap gap-1.5 items-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setWhyExplanation(getWhyExplanation('sets', exercise.sets, exercise));
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 bg-white rounded-lg text-xs font-bold text-gray-700 border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                        >
                          <span>{exercise.sets} serij</span>
                          <Info className="w-3 h-3 text-indigo-500" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setWhyExplanation(getWhyExplanation('reps', exercise.reps, exercise));
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 bg-white rounded-lg text-xs font-bold text-gray-700 border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                        >
                          <span>{exercise.reps} ponov.</span>
                          <Info className="w-3 h-3 text-indigo-500" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setWhyExplanation(getWhyExplanation('rest', exercise.rest, exercise));
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 bg-white rounded-lg text-xs font-bold text-gray-700 border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                        >
                          <Clock className="w-3 h-3" />
                          <span>{exercise.rest}</span>
                          <Info className="w-3 h-3 text-indigo-500" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setWhyExplanation(getWhyExplanation('rpe', exercise.rpe, exercise));
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 bg-orange-50 rounded-lg text-xs font-bold text-orange-700 border border-orange-200 hover:bg-orange-100 transition-colors"
                        >
                          <span>{exercise.rpe}</span>
                          <Info className="w-3 h-3 text-orange-600" />
                        </button>
                        
                        {/* Swap gumb - če obstajajo alternative */}
                        {hasAlternatives && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSwapModalContext({
                                programId: selectedProgram.id,
                                dayIdx,
                                exerciseIdx: exIdx,
                                originalExercise: exercise,
                                currentDisplayedId: displayed.id
                              });
                            }}
                            className="ml-auto flex items-center gap-1 px-2.5 py-1 bg-violet-50 rounded-lg text-xs font-bold text-violet-700 border border-violet-200 hover:bg-violet-100 transition-colors"
                            title="Zamenjaj vajo"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{isSwapped ? 'Spremeni' : 'Zamenjaj'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const ExerciseModal = () => {
    const [imageFrame, setImageFrame] = useState(0);
    const [imageError, setImageError] = useState(false);

    useEffect(() => {
      setImageError(false);
      setImageFrame(0);
      if (!selectedExercise?.imageName) return;
      const interval = setInterval(() => {
        setImageFrame(prev => (prev === 0 ? 1 : 0));
      }, 1000);
      return () => clearInterval(interval);
    }, [selectedExercise]);

    if (!selectedExercise) return null;

    const baseUrl = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';
    const imageUrl = selectedExercise.imageName 
      ? `${baseUrl}/${selectedExercise.imageName}/images/${imageFrame}.jpg`
      : null;

    // YouTube fallback search povezava
    const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(selectedExercise.name + ' form short')}`;

    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4" onClick={() => setSelectedExercise(null)}>
        <div className="bg-white w-full md:max-w-lg md:rounded-3xl rounded-t-3xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          {/* Realna slika vaje - 2 poziciji v zanki */}
          <div className="relative bg-gray-900">
            <button
              onClick={() => setSelectedExercise(null)}
              className="absolute top-4 right-4 w-10 h-10 bg-white/95 rounded-full flex items-center justify-center shadow-md z-10 hover:bg-white"
            >
              <X className="w-5 h-5 text-gray-700" />
            </button>

            {imageUrl && !imageError ? (
              <div className="relative w-full bg-gray-100" style={{ paddingBottom: '75%' }}>
                {/* Obe sliki naloženi, prikažemo eno z opacity */}
                <img
                  src={`${baseUrl}/${selectedExercise.imageName}/images/0.jpg`}
                  alt={selectedExercise.name + ' - začetni položaj'}
                  className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${imageFrame === 0 ? 'opacity-100' : 'opacity-0'}`}
                  onError={() => setImageError(true)}
                />
                <img
                  src={`${baseUrl}/${selectedExercise.imageName}/images/1.jpg`}
                  alt={selectedExercise.name + ' - končni položaj'}
                  className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${imageFrame === 1 ? 'opacity-100' : 'opacity-0'}`}
                  onError={() => setImageError(true)}
                />
                {/* Frame indikator */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full">
                  <div className={`w-2 h-2 rounded-full transition-all ${imageFrame === 0 ? 'bg-white scale-125' : 'bg-white/40'}`} />
                  <div className={`w-2 h-2 rounded-full transition-all ${imageFrame === 1 ? 'bg-white scale-125' : 'bg-white/40'}`} />
                </div>
                {/* Pozicija label */}
                <div className="absolute top-4 left-4 bg-black/70 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full">
                  {imageFrame === 0 ? '① Začetek' : '② Konec'}
                </div>
              </div>
            ) : (
              /* Fallback ko slike niso na voljo */
              <div className="relative w-full bg-gradient-to-br from-orange-100 via-amber-50 to-red-100 flex flex-col items-center justify-center p-8" style={{ paddingBottom: '75%', minHeight: '280px' }}>
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
                  <div className="w-20 h-20 bg-white rounded-2xl shadow-lg flex items-center justify-center mb-4">
                    <Dumbbell className="w-10 h-10 text-orange-500" />
                  </div>
                  <p className="text-sm font-bold text-gray-700 text-center mb-3">
                    Slika trenutno ni na voljo
                  </p>
                  <a
                    href={youtubeSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-full text-sm font-bold shadow-md"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    Poglej video na YouTube
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="p-6">
            <div className="mb-4">
              <h2 className="text-2xl font-black text-gray-900 mb-2">{selectedExercise.name}</h2>
              <div className="flex flex-wrap gap-2">
                {selectedExercise.muscleGroups.map((muscle, idx) => (
                  <span key={idx} className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold">
                    {muscle}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-gray-50 rounded-xl p-3">
                <div className="text-xs text-gray-500 font-semibold mb-1">Težavnost</div>
                <div className="font-bold text-gray-900">{selectedExercise.difficulty}</div>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <div className="text-xs text-gray-500 font-semibold mb-1">Oprema</div>
                <div className="font-bold text-gray-900 text-sm">{selectedExercise.equipment}</div>
              </div>
            </div>

            {/* Tehnika */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <h3 className="font-black text-gray-900">Pravilna tehnika</h3>
              </div>
              <div className="space-y-2">
                {selectedExercise.tips.map((tip, idx) => (
                  <div key={idx} className="flex gap-3 items-start">
                    <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-xs font-bold text-emerald-600">{idx + 1}</span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">{tip}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Pogoste napake */}
            <div className="mb-6 bg-red-50 rounded-2xl p-4 border-l-4 border-red-400">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">⚠️</span>
                <h3 className="font-black text-gray-900">Pogoste napake</h3>
              </div>
              <ul className="space-y-1.5">
                {selectedExercise.common_mistakes.map((mistake, idx) => (
                  <li key={idx} className="text-sm text-red-900 flex gap-2">
                    <span className="text-red-500">×</span>
                    <span>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Znanost */}
            <div className="bg-indigo-50 rounded-2xl p-4 border-l-4 border-indigo-500 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Brain className="w-5 h-5 text-indigo-500" />
                <h3 className="font-black text-gray-900">Znanstvena podlaga</h3>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{selectedExercise.science}</p>
            </div>

            {/* YouTube povezava */}
            <a
              href={youtubeSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full p-3 bg-gray-900 text-white rounded-xl font-bold text-sm"
            >
              <Play className="w-4 h-4 fill-white" />
              Poglej video demonstracijo na YouTube
            </a>
          </div>
        </div>
      </div>
    );
  };

  const SciencePage = () => (
    <div className="space-y-5 pb-20">
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-3xl p-6 text-white shadow-xl">
        <Brain className="w-10 h-10 mb-3" />
        <h1 className="text-3xl font-black mb-2">Znanost & Načela</h1>
        <p className="text-white/90 text-sm">
          Ključni principi, ki jih uporabljajo vrhunski trenerji sveta
        </p>
      </div>

      <div className="space-y-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center">
              <span className="text-2xl">📊</span>
            </div>
            <div>
              <h3 className="font-black text-gray-900">Načelo progresivne preobremenitve</h3>
              <p className="text-xs text-gray-500">Schoenfeld, B. (2010)</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">
            Za napredek MORAŠ postopoma povečevati težo, ponovitve ali serije. Brez tega ne bo rasti. Cilj: +2.5kg/teden ali +1 ponovitev za enako težo.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center">
              <span className="text-2xl">📈</span>
            </div>
            <div>
              <h3 className="font-black text-gray-900">Optimalni volumen (MEV/MAV/MRV)</h3>
              <p className="text-xs text-gray-500">Israetel, M. (Renaissance Periodization)</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed mb-2">
            Vsaka mišična skupina ima 3 ključne meje:
          </p>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between bg-gray-50 rounded-lg p-2">
              <span className="font-bold">MEV (Min Effective)</span>
              <span className="text-gray-600">8-10 serij/teden</span>
            </div>
            <div className="flex justify-between bg-emerald-50 rounded-lg p-2">
              <span className="font-bold text-emerald-700">MAV (Max Adaptive)</span>
              <span className="text-emerald-700">12-18 serij/teden ✓</span>
            </div>
            <div className="flex justify-between bg-red-50 rounded-lg p-2">
              <span className="font-bold text-red-700">MRV (Max Recoverable)</span>
              <span className="text-red-700">20-25+ serij/teden</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center">
              <span className="text-2xl">🎯</span>
            </div>
            <div>
              <h3 className="font-black text-gray-900">RPE Lestvica</h3>
              <p className="text-xs text-gray-500">Tuchscherer, M. - Reactive Training</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed mb-2">
            Rate of Perceived Exertion - subjektivna ocena napora:
          </p>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between p-2 bg-emerald-50 rounded"><span className="font-bold">RPE 6</span><span>4 ponovitve v rezervi</span></div>
            <div className="flex justify-between p-2 bg-yellow-50 rounded"><span className="font-bold">RPE 7</span><span>3 ponovitve v rezervi</span></div>
            <div className="flex justify-between p-2 bg-orange-50 rounded"><span className="font-bold">RPE 8</span><span>2 ponovitvi v rezervi ⭐</span></div>
            <div className="flex justify-between p-2 bg-red-50 rounded"><span className="font-bold">RPE 9</span><span>1 ponovitev v rezervi</span></div>
            <div className="flex justify-between p-2 bg-red-100 rounded"><span className="font-bold">RPE 10</span><span>Maksimalni napor</span></div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl flex items-center justify-center">
              <span className="text-2xl">😴</span>
            </div>
            <div>
              <h3 className="font-black text-gray-900">Regeneracija = Rast</h3>
              <p className="text-xs text-gray-500">Galpin, A. - Human Performance</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed mb-3">
            Mišice ne rastejo v telovadnici, ampak med spanjem in počitkom. Trening je le STIMUL.
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="bg-purple-50 rounded-lg p-2">
              <div className="font-bold text-purple-700">7-9h</div>
              <div className="text-xs text-gray-600">Spanje na noč</div>
            </div>
            <div className="bg-pink-50 rounded-lg p-2">
              <div className="font-bold text-pink-700">48-72h</div>
              <div className="text-xs text-gray-600">Med treningi iste mišice</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
              <span className="text-2xl">🍗</span>
            </div>
            <div>
              <h3 className="font-black text-gray-900">Beljakovine za rast</h3>
              <p className="text-xs text-gray-500">Morton et al. (2018) Meta-analiza</p>
            </div>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">
            Optimalni vnos: <span className="font-bold text-orange-600">1.6-2.2g beljakovin/kg telesne teže</span> dnevno. Razdeljeno na 4-5 obrokov po 0.4g/kg za maksimalno mišično sintezo.
          </p>
        </div>
      </div>
    </div>
  );

  // 🧠 AI Coach - pametni izbirnik programov
  // 🎯 Workout Mode - aktivni trening z logger in timer
  const WorkoutModePage = () => {
    if (!activeWorkout) return null;
    
    const program = programs[activeWorkout.programId];
    const day = program?.days[activeWorkout.dayIdx];
    const originalExercise = day?.exercises[activeWorkout.exerciseIdx];
    const exercise = originalExercise 
      ? getDisplayedExercise(activeWorkout.programId, activeWorkout.dayIdx, activeWorkout.exerciseIdx, originalExercise)
      : null;
    
    if (!exercise) return null;
    
    const isSwapped = exercise.isSwapped;
    const hasAlternatives = exerciseAlternatives[exercise.id]?.length > 0;
    
    const exerciseLog = workoutLog[activeWorkout.exerciseIdx] || [];
    const totalSets = exercise.sets;
    const completedSets = exerciseLog.filter(s => s?.completed).length;
    const isLastSet = activeWorkout.setIdx >= totalSets - 1;
    const isLastExercise = activeWorkout.exerciseIdx >= day.exercises.length - 1;
    
    // Pridobi prejšnji teži za vajo
    const getLastWeight = () => {
      const prevWorkout = workoutHistory.findLast(w => 
        w.exerciseId === exercise.id && w.programId === activeWorkout.programId
      );
      return prevWorkout?.weight || '';
    };
    
    const updateSetData = (setIdx, field, value) => {
      const newLog = { ...workoutLog };
      const exerciseSets = [...(newLog[activeWorkout.exerciseIdx] || [])];
      exerciseSets[setIdx] = { ...(exerciseSets[setIdx] || {}), [field]: value };
      newLog[activeWorkout.exerciseIdx] = exerciseSets;
      setWorkoutLog(newLog);
    };
    
    const completeSet = (setIdx) => {
      updateSetData(setIdx, 'completed', true);
      updateSetData(setIdx, 'timestamp', Date.now());
      
      // Zaženi rest timer
      startRestTimer(exercise.rest);
      
      // Premakni na naslednjo serijo
      if (setIdx < totalSets - 1) {
        setActiveWorkout({ ...activeWorkout, setIdx: setIdx + 1 });
      }
    };
    
    const goToNextExercise = () => {
      if (isLastExercise) {
        // Trening je končan - shrani v zgodovino
        finishWorkout();
      } else {
        setActiveWorkout({ ...activeWorkout, exerciseIdx: activeWorkout.exerciseIdx + 1, setIdx: 0 });
        skipRestTimer();
      }
    };
    
    const goToPrevExercise = () => {
      if (activeWorkout.exerciseIdx > 0) {
        setActiveWorkout({ ...activeWorkout, exerciseIdx: activeWorkout.exerciseIdx - 1, setIdx: 0 });
        skipRestTimer();
      }
    };
    
    const finishWorkout = () => {
      // Shrani vsak vnos v zgodovino
      const sessionId = Date.now();
      const newEntries = [];
      Object.entries(workoutLog).forEach(([exIdx, sets]) => {
        const ex = day.exercises[exIdx];
        if (!ex) return;
        sets.forEach((set, setIdx) => {
          if (set?.completed && (set.weight || set.reps)) {
            newEntries.push({
              sessionId,
              programId: activeWorkout.programId,
              programName: program.name,
              dayName: day.name,
              exerciseId: ex.id,
              exerciseName: ex.name,
              setIdx,
              weight: parseFloat(set.weight) || 0,
              reps: parseInt(set.reps) || 0,
              timestamp: set.timestamp || Date.now(),
              date: new Date().toISOString().split('T')[0]
            });
          }
        });
      });
      
      setWorkoutHistory(prev => [...prev, ...newEntries]);
      
      // Označi kot zaključen
      setCompletedWorkouts(prev => ({
        ...prev,
        [`${activeWorkout.programId}-${activeWorkout.dayIdx}`]: true
      }));
      
      // Reset
      setActiveWorkout(null);
      setWorkoutLog({});
      setRestTimer({ active: false, remaining: 0, total: 0 });
      setActiveTab('home');
      
      // Vibration & sound
      if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
    };
    
    const exitWorkout = () => {
      if (confirm('Zapustiti trening? Napredek se ne bo shranil.')) {
        setActiveWorkout(null);
        setWorkoutLog({});
        setRestTimer({ active: false, remaining: 0, total: 0 });
        setActiveTab('program');
      }
    };
    
    const lastWeight = getLastWeight();
    const exerciseDetails = exerciseDatabase[exercise.id];
    
    return (
      <div className="pb-20">
        {/* Header */}
        <div className="bg-gradient-to-br from-orange-500 to-red-600 rounded-3xl p-5 text-white shadow-lg mb-5">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={exitWorkout}
              className="w-9 h-9 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-center">
              <div className="text-xs font-bold opacity-90">VAJA {activeWorkout.exerciseIdx + 1} / {day.exercises.length}</div>
              <div className="text-xs opacity-75">{program.name}</div>
            </div>
            <button
              onClick={() => setSelectedExercise(exerciseDetails)}
              className="w-9 h-9 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center"
            >
              <Info className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex items-start justify-between gap-2 mb-2">
            <h2 className="text-2xl font-black flex-1">{exercise.name}</h2>
            {hasAlternatives && (
              <button
                onClick={() => setSwapModalContext({
                  programId: activeWorkout.programId,
                  dayIdx: activeWorkout.dayIdx,
                  exerciseIdx: activeWorkout.exerciseIdx,
                  originalExercise: originalExercise,
                  currentDisplayedId: exercise.id
                })}
                className="bg-white/20 backdrop-blur-md p-2 rounded-xl flex items-center gap-1.5"
                title="Zamenjaj vajo"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="text-xs font-bold">Zamenjaj</span>
              </button>
            )}
          </div>
          {isSwapped && (
            <div className="mb-2">
              <span className="text-[10px] bg-white/30 backdrop-blur-md px-2 py-1 rounded-full font-black">
                ⇄ ZAMENJANA VAJA
              </span>
            </div>
          )}
          
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full font-bold">
              {totalSets} × {exercise.reps}
            </span>
            <span className="bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full font-bold">
              ⏱️ {exercise.rest}
            </span>
            <span className="bg-yellow-400/30 backdrop-blur-md px-2.5 py-1 rounded-full font-bold">
              {exercise.rpe}
            </span>
          </div>
        </div>
        
        {/* Rest Timer (če aktiven) */}
        {restTimer.active && (
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-5 mb-5 text-white shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 animate-pulse" />
                <span className="font-bold text-sm">POČITEK</span>
              </div>
              <button
                onClick={skipRestTimer}
                className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full"
              >
                Preskoči
              </button>
            </div>
            <div className="text-5xl font-black text-center mb-3">
              {formatTime(restTimer.remaining)}
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div 
                className="h-full bg-white rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${((restTimer.total - restTimer.remaining) / restTimer.total) * 100}%` }}
              />
            </div>
            <div className="flex justify-center gap-2 mt-3">
              <button
                onClick={() => setRestTimer(prev => ({ ...prev, remaining: prev.remaining + 15 }))}
                className="text-xs font-bold bg-white/20 px-3 py-1.5 rounded-full"
              >
                +15s
              </button>
              <button
                onClick={() => setRestTimer(prev => ({ ...prev, remaining: Math.max(0, prev.remaining - 15) }))}
                className="text-xs font-bold bg-white/20 px-3 py-1.5 rounded-full"
              >
                -15s
              </button>
            </div>
          </div>
        )}
        
        {/* Prejšnji trening info */}
        {lastWeight && (
          <div className="bg-blue-50 rounded-xl p-3 mb-4 flex items-center gap-2 border-l-4 border-blue-500">
            <History className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <p className="text-sm text-blue-900">
              <span className="font-bold">Zadnjič:</span> {lastWeight} kg
            </p>
          </div>
        )}
        
        {/* Serije - logger */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-5">
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-gray-900">Serije ({completedSets}/{totalSets})</h3>
              <div className="flex gap-1">
                {Array.from({ length: totalSets }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-full ${
                      exerciseLog[i]?.completed ? 'bg-emerald-500' : 
                      i === activeWorkout.setIdx ? 'bg-orange-500' : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
          
          <div className="divide-y divide-gray-100">
            {Array.from({ length: totalSets }).map((_, setIdx) => {
              const setData = exerciseLog[setIdx] || {};
              const isActive = setIdx === activeWorkout.setIdx;
              const isCompleted = setData.completed;
              
              return (
                <div
                  key={setIdx}
                  className={`p-4 transition-colors ${
                    isCompleted ? 'bg-emerald-50' : 
                    isActive ? 'bg-orange-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm flex-shrink-0 ${
                      isCompleted ? 'bg-emerald-500 text-white' :
                      isActive ? 'bg-orange-500 text-white' :
                      'bg-gray-100 text-gray-400'
                    }`}>
                      {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : setIdx + 1}
                    </div>
                    
                    <div className="flex-1 grid grid-cols-2 gap-2">
                      {/* Teža */}
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase">kg</label>
                        <div className="flex items-center bg-white border-2 border-gray-200 rounded-lg overflow-hidden">
                          <button
                            onClick={() => {
                              const cur = parseFloat(setData.weight) || 0;
                              updateSetData(setIdx, 'weight', Math.max(0, cur - 2.5).toString());
                            }}
                            className="px-2 py-2 text-gray-500"
                            disabled={isCompleted}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.5"
                            value={setData.weight || ''}
                            onChange={(e) => updateSetData(setIdx, 'weight', e.target.value)}
                            placeholder={lastWeight || '0'}
                            disabled={isCompleted}
                            className="flex-1 text-center font-black text-base py-1.5 outline-none disabled:bg-transparent w-0"
                          />
                          <button
                            onClick={() => {
                              const cur = parseFloat(setData.weight) || 0;
                              updateSetData(setIdx, 'weight', (cur + 2.5).toString());
                            }}
                            className="px-2 py-2 text-gray-500"
                            disabled={isCompleted}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      
                      {/* Ponovitve */}
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase">ponov.</label>
                        <div className="flex items-center bg-white border-2 border-gray-200 rounded-lg overflow-hidden">
                          <button
                            onClick={() => {
                              const cur = parseInt(setData.reps) || 0;
                              updateSetData(setIdx, 'reps', Math.max(0, cur - 1).toString());
                            }}
                            className="px-2 py-2 text-gray-500"
                            disabled={isCompleted}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            inputMode="numeric"
                            value={setData.reps || ''}
                            onChange={(e) => updateSetData(setIdx, 'reps', e.target.value)}
                            placeholder={String(exercise.reps).split('-')[0] || '0'}
                            disabled={isCompleted}
                            className="flex-1 text-center font-black text-base py-1.5 outline-none disabled:bg-transparent w-0"
                          />
                          <button
                            onClick={() => {
                              const cur = parseInt(setData.reps) || 0;
                              updateSetData(setIdx, 'reps', (cur + 1).toString());
                            }}
                            className="px-2 py-2 text-gray-500"
                            disabled={isCompleted}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    {!isCompleted && isActive && (
                      <button
                        onClick={() => completeSet(setIdx)}
                        className="w-12 h-12 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl flex items-center justify-center flex-shrink-0 shadow-md active:scale-95 transition-all"
                      >
                        <CheckCircle2 className="w-6 h-6" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        
        {/* Navigacija med vajami */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <button
            onClick={goToPrevExercise}
            disabled={activeWorkout.exerciseIdx === 0}
            className="p-3 bg-white border-2 border-gray-200 rounded-xl font-bold text-sm text-gray-700 disabled:opacity-30 flex items-center justify-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" /> Prejšnja
          </button>
          <button
            onClick={goToNextExercise}
            className={`p-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 ${
              isLastExercise ? 'bg-emerald-500 text-white' : 'bg-gray-900 text-white'
            }`}
          >
            {isLastExercise ? <>🏁 Zaključi</> : <>Naslednja <ChevronRight className="w-4 h-4" /></>}
          </button>
        </div>
        
        {/* Quick info */}
        <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-600">
          <div className="flex items-center gap-2 mb-1">
            <Info className="w-4 h-4" />
            <span className="font-bold">Hitri nasveti:</span>
          </div>
          <ul className="space-y-0.5 ml-6">
            <li>• Vpiši težo v kg, nato klikni ✓</li>
            <li>• Timer se zažene avtomatsko</li>
            <li>• Lahko preskočiš ali dodaš +15s</li>
            <li>• Klikni ⓘ za tehniko vaje</li>
          </ul>
        </div>
      </div>
    );
  };
  
  // 🧠 AI Pomočnik (Decision Tree) - pametni odgovori brez API ključa
  // Baza odgovorov za pogosta fitnes vprašanja
  const knowledgeBase = [
    // === MIŠICE / HIPERTROFIJA ===
    {
      keywords: ['prsi', 'prsa', 'klop', 'bench', 'pectoral'],
      response: `Za **rast prsi** je optimalnih **10-20 serij na teden** (Schoenfeld 2017). Najbolj učinkovite vaje:\n\n• **Bench press** (palica) - klasika za maso\n• **Incline DB press** - zgornje prsi\n• **Cable fly** - razteg pod napetostjo\n• **Dipi** - spodnje prsi\n\n**Priporočam:** PPL program (Nippard/Israetel) ali Bro Split, kjer prsi treniraš 1-2x tedensko.\n\n⚠️ **Zaradi tvoje poškodbe rame:** poskrbi za pravilno tehniko - komolci pod kotom 45° (ne 90°), izogibaj se preveč širokemu prijemu.`,
      programSuggestion: 'ppl'
    },
    {
      keywords: ['hrbet', 'lat', 'zgib', 'pull', 'row', 'širši'],
      response: `Za **širok in močan hrbet** potrebuješ kombinacijo:\n\n• **Vlek navzdol (lat pulldown)** - širina\n• **Veslanje (rows)** - debelina\n• **Zgibi (pullups)** - kralj vaj za hrbet\n• **Face pulls** - zdravje ramen + zadnji deltoid\n\nOptimalno: **12-20 serij na teden** za hrbet (po Israetelu MAV za hrbet je visok).\n\n**Priporočam:** PPL ali Upper/Lower split, kjer hrbet treniraš 2x tedensko.`,
      programSuggestion: 'ppl'
    },
    {
      keywords: ['noge', 'počep', 'squat', 'mrtvi', 'deadlift', 'kvadriceps', 'stegna'],
      response: `**Noge so 50% telesa** - ne preskakuj jih! Ključne vaje:\n\n• **Počep (squat)** - kralj vseh vaj\n• **Mrtvi dvig (deadlift)** - posteriorni del\n• **Romunski mrtvi dvig (RDL)** - zadnja stegna + zadnjica\n• **Bolgarski split squat** - unilateralno\n• **Leg press, leg curl, leg ext** - dopolnilo\n\n**Priporočam:** Po Boyleu - **single-leg vaje so boljše od bilateralih** za atlete (manj poškodb, boljša simetrija).\n\nOptimalno: **10-20 serij/teden na kvadriceps + zadnja stegna**.`,
      programSuggestion: 'boyleFunctional'
    },
    {
      keywords: ['zadnjica', 'glute', 'rit', 'gluteus'],
      response: `Za **razvoj zadnjice** je **Bret Contreras** svetovni strokovnjak. Njegove znanstvene ugotovitve:\n\n• **Hip thrust** aktivira zadnjico **1.5-3x bolj kot počep** (EMG študije)\n• Potrebuješ kombinacijo: hip thrust, RDL, glute bridge, abdukcije\n• Visok volumen (20+ serij/teden) toleriraš dobro\n\n**Priporočam:** Bret Contreras Glute Lab program - 4 dni tedensko z 2 fokus dnevoma na zadnjico.`,
      programSuggestion: 'contrerasGlute'
    },
    {
      keywords: ['ramena', 'shoulder', 'delt', 'lateral', 'ohp'],
      response: `Za **zdrava in močna ramena** potrebuješ vse 3 glave deltoida:\n\n• **Sprednja:** OHP, incline press (ampak preveč zaradi bench press = ravnotežje)\n• **Stranska:** Lateral raises - 15-25 ponovitev (po Helms 2019)\n• **Zadnja:** Face pull, reverse fly - **najpomembnejša za zdravje rame**\n\n⚠️ **POZOR za tvojo poškodbo:** težak OHP odsvetujem, dokler ne dobiš zelene luči od fizioterapevta. Začni z DB press z nevtralnim prijemom in lažje uteži.\n\n**Priporočam:** Shoulder-Safe program v aplikaciji.`,
      programSuggestion: 'shoulderSafe'
    },
    {
      keywords: ['roke', 'biceps', 'triceps', 'rok'],
      response: `Za **razvoj rok**:\n\n• **Biceps:** dumbbell curl, hammer curl, preacher curl\n• **Triceps:** pushdowns, overhead extensions, dipi\n• **Roke že delajo** med push/pull treningi - dodaj 6-12 serij/teden direktno\n\n**Pomembno:** triceps je **2/3 obsega roke** - če hočeš večje roke, fokus na triceps! Mit je, da je biceps najpomembnejši.\n\n**Priporočam:** Arnold split ali Bro split, kjer dan rokam posvetiš poseben dan.`,
      programSuggestion: 'arnoldSplit'
    },
    {
      keywords: ['core', 'trup', 'trebuh', 'six pack', 'shrbtenica', 'križ'],
      response: `Za **močan core in zdravo hrbtenico** je **dr. Stuart McGill** svetovna avtoriteta:\n\n**McGill Big 3:**\n• **Curl-up** (varnejša alternativa sit-ups)\n• **Side plank**\n• **Bird dog**\n\nUporabi piramido **5-3-1** sekund. Po McGill: tradicionalni sit-ups povzročajo do 3,300N kompresijske sile na hrbtenico - blizu meje za poškodbo!\n\n**Priporočam:** McGill Big 3 program (samo 10 min/dan) ali Athlete Core za napredne.`,
      programSuggestion: 'mcgillBig3'
    },
    
    // === SPLOŠNI CILJI ===
    {
      keywords: ['začetnik', 'novi', 'začet', 'prvi', 'kako začeti'],
      response: `Za **začetnika** priporočam **3 dni tedensko full body trening**. Razlogi:\n\n• Visoka frekvenca = hitro učenje gibalnih vzorcev\n• Vsaka mišica trenirana 3x tedensko\n• Optimalno za "novice gains" (Helms 2018)\n• Manj možnosti pretreniranosti\n\n**Najboljši programi za začetnike:**\n• **Full Body** (Andy Galpin) - splošen pristop\n• **Starting Strength** (Mark Rippetoe) - če hočeš moč\n• **McGill Big 3** - če imaš težave s hrbtenico\n\nFokus: nauči se tehnike, ne hiti s težami. Linearna progresija (vsak trening +2.5 kg) bo delovala 6-12 mesecev.`,
      programSuggestion: 'fullBody'
    },
    {
      keywords: ['hipertrofija', 'masa', 'mišice', 'večji', 'narast'],
      response: `Za **hipertrofijo (rast mišic)** so po znanosti ključni 3 elementi:\n\n1. **Mehanska napetost** - dovolj težko (RPE 7-9)\n2. **Volumen** - 10-20 serij/teden na mišico\n3. **Progresija** - vsak teden nekaj več\n\n**Znanstvene smernice (Schoenfeld 2017):**\n• 6-12 ponovitev je "sweet spot"\n• 60-90 sek počitka\n• Vsako mišico 2x tedensko\n• 0.7-1g beljakovin/funt telesne teže\n\n**Priporočam:** PPL (Push/Pull/Legs) - klasika za hipertrofijo. Vsaka mišica 2x tedensko, 6 dni vadbe.`,
      programSuggestion: 'ppl'
    },
    {
      keywords: ['moč', 'močnejši', 'powerlifting', '1rm', 'maksimalno'],
      response: `Za **maksimalno moč** je ključno:\n\n• **Težko trenirati** (3-6 ponovitev pri 80-95% 1RM)\n• **Dolg počitek** (3-5 minut med serijami)\n• **Specifičnost** - velike sestavljene vaje\n• **Periodizacija** - menjaj intenziteto skozi tedne\n\n**Najboljši programi za moč:**\n• **5/3/1 Wendler** (napredni) - powerlifting klasika\n• **Starting Strength** (začetnik) - linearna progresija\n• **PHAT** (Layne Norton) - moč + masa\n\nKaj je tvoj nivo? Začetnik = Starting Strength, Napredni = 5/3/1.`,
      programSuggestion: 'wendler531'
    },
    {
      keywords: ['shujšati', 'maščoba', 'kalorij', 'fat loss', 'cut'],
      response: `Za **izgubo maščobe** velja preprosta formula:\n\n**1. Kalorični deficit** = porabiš več kot ješ (osnova!)\n2. **Trening za moč** = ohraniš mišice med dietom\n3. **Cardio** = poveča deficit, ni pa ključen\n4. **Beljakovine** = 1.6-2.2g/kg telesne teže\n\n**Po Galpinu:** brez deficita NI izgube maščobe, ne glede na koliko treniraš. Aplikacije za štetje kalorij: MyFitnessPal, Cronometer.\n\n**Priporočam:** Galpin Hybrid Athlete program - kombinira moč, hipertrofijo in cardio. Idealen za "recomp" (izgubiš maščobo, ohraniš mišice).`,
      programSuggestion: 'galpinHybrid'
    },
    
    // === REGENERACIJA / SPANJE ===
    {
      keywords: ['regeneracija', 'počitek', 'okrevanje', 'recovery'],
      response: `**Regeneracija** je tam, kjer se mišice gradijo, ne v telovadnici!\n\n**Ključni elementi (Huberman protokol):**\n\n1. **Spanje** - 7-9 ur/noč (najpomembnejše!)\n2. **Beljakovine** - 1.6-2.2g/kg telesne teže\n3. **Stres management** - kortizol uniči gains\n4. **Aktivna regeneracija** - hoja, mobility, raztegi\n5. **Sauna 2-3x/teden** - po Hubermanu poveča rast hormona\n\n**Priporočam:** Mobility & Recovery program za vsakodnevno uporabo.\n\nPozor: če trenirast 6+ dni in nisi v formi, **preveč treniraš**. Manj je včasih več!`,
      programSuggestion: 'mobilityRecovery'
    },
    {
      keywords: ['spanje', 'sleep', 'spim', 'utrujen', 'kvalitetno'],
      response: `**Spanje je #1 dejavnik** za rast mišic, izgubo maščobe in regeneracijo.\n\n**Hubermanovi protokoli za boljši spanec:**\n\n• **2-10 minut sončne svetlobe** v očeh zjutraj (čim prej!)\n• **Brez kofeina po 14h** (polčas 6 ur)\n• **Brez ekranov 1h pred spanjem** (modra svetloba)\n• **Hladna soba** (18-20°C)\n• **4-7-8 dihanje** pred spanjem\n• **Konsistenten urnik** - ista ura vsako noč\n\n**Priporočam:** Anti-Stress program ima sekcijo "Pred spanjem" z dihalnim protokolom.\n\nPo Walkerju (2017): manj kot 6h spanca = 30% manj testosterona naslednji dan.`,
      programSuggestion: 'antiStress'
    },
    {
      keywords: ['stres', 'anksiozn', 'pomir', 'sprost', 'služba', 'pisarn'],
      response: `Za **anti-stres** je dr. Andrew Huberman (Stanford) razvil več protokolov:\n\n**🚨 Akutni stres (1-3 min):**\n**Physiological Sigh** - 2 vdiha + dolg izdih. Po študiji Cell Reports Medicine (2023): 5 min dnevno zniža stres bolj kot meditacija!\n\n**🎯 Fokus pred sestankom:**\n**Box Breathing 4-4-4-4** - tehnika Navy SEAL-ov\n\n**😴 Pred spanjem:**\n**4-7-8 dihanje** - aktivira parasimpatik\n\n**Priporočam:** Anti-Stress program v aplikaciji - kompletne rutine za pisarno.`,
      programSuggestion: 'antiStress'
    },
    
    // === PREHRANA ===
    {
      keywords: ['beljakovin', 'protein', 'whey', 'kazein'],
      response: `**Beljakovine** so najpomembnejši makro za mišice.\n\n**Znanstvene smernice:**\n• **1.6-2.2g/kg telesne teže** (Helms 2018, meta-analiza)\n• **Razdeli na 4-5 obrokov** (~30-40g/obrok)\n• **Po treningu** v 1-2 urah (ni "anabolično okno", ampak pomaga)\n• **Pred spanjem** kazein ali skuta\n\n**Najboljši viri:**\n• Piščanec, govedina, ribe (jajca z rumeno)\n• Skuta, jogurt, sirovi izdelki\n• Whey protein (priročno po treningu)\n• Stročnice (vegetarijanci)\n\nPrimer za 80kg: 130-180g beljakovin/dan.`,
      programSuggestion: null
    },
    {
      keywords: ['kreatin', 'creatine', 'dodatk', 'supplement'],
      response: `**Kreatin** je najbolj raziskan in učinkovit dodatek:\n\n• **5g dnevno** (kreatin monohidrat)\n• Brez "loading" faze (ni potrebna)\n• Lahko kadar koli (jutro, po treningu, vseeno)\n• Jemlji **vsak dan**, tudi ko ne treniraš\n• Učinki vidni po **2-4 tednih**\n\n**Dokazano povečuje:**\n✅ Moč (5-15%)\n✅ Mišično maso (1-2 kg vode + dejanske mišice)\n✅ Kognitivne funkcije\n✅ Spomini\n\n**Drugi dodatki vredni:**\n• **Kofein** (3-6mg/kg pred treningom)\n• **Vitamin D** (če ne vidiš sonca)\n• **Omega-3** (1-3g/dan)\n\n*Whey protein ni nujen - lahko ga nadomestiš z hrano.*`,
      programSuggestion: null
    },
    {
      keywords: ['kalorij', 'tdee', 'bmr', 'kako veliko'],
      response: `**Kalorije** določajo, ali pridobiš ali izgubiš težo.\n\n**Izračun TDEE (dnevna poraba):**\n• Sedeč: telesna teža × 30 kcal\n• Aktiven: telesna teža × 35 kcal\n• Zelo aktiven: telesna teža × 40 kcal\n\n**Cilji:**\n• **Cut (shujševanje):** -300 do -500 kcal\n• **Maintenance:** TDEE\n• **Bulk (rast):** +200 do +500 kcal\n\nPrimer 80kg, aktiven: TDEE = 2800 kcal\n→ Cut: 2300-2500 kcal\n→ Bulk: 3000-3300 kcal\n\n**Po Israetelu:** počasi je bolje. +0.5kg/teden bulk je dovolj. Hitrejši bulk = preveč maščobe.`,
      programSuggestion: null
    },
    
    // === POŠKODBE ===
    {
      keywords: ['rama', 'ramen', 'shoulder pain', 'subscapularis'],
      response: `**Pri poškodbi rame** je ključno:\n\n1. **OBVEZNO obišči fizioterapevta** ali ortopeda - vsaka poškodba je individualna\n2. Brez kliničnega pregleda ne morem dati specifičnih nasvetov\n3. **Ne treniraj skozi bolečino** - to lahko poslabša stanje\n\n**Splošne smernice (do pregleda):**\n• Treniraj noge in trup normalno\n• Brez bench press, OHP, pull-ups, dipi\n• Plavanje (brez kraul/prsno), kolesarjenje, hoja\n• Foam rolling zdrave strani\n\n**Priporočam:** Shoulder-Safe program v aplikaciji - varni začasni načrt do pregleda.\n\n⚠️ Zdravniški izvid (ki si ga delil prej) jasno svetuje: če sumi na rupturo labruma → MR artrografija. Ne odlašaj!`,
      programSuggestion: 'shoulderSafe'
    },
    {
      keywords: ['hrbet', 'križ', 'lower back', 'ledveni', 'bolečina'],
      response: `**Bolečine v hrbtu** so ena najpogostejših težav. Ključno:\n\n1. **Najprej obišči zdravnika** - izključi resne težave\n2. **Ne mirovati** - to poslabša (Cochrane 2017)\n3. **McGill Big 3** je svetovno priznan protokol\n\n**Začni z:**\n• **Cat-Camel** - mobilizacija (5-8x)\n• **Curl-Up** - jedro, brez sit-ups!\n• **Side Plank** - bočni stabilizatorji\n• **Bird Dog** - globoki stabilizatorji\n\n**Izogibaj se:**\n❌ Sit-ups (3,300N pritiska na ledveni del!)\n❌ Težkega mrtvega dviga z ukrivljenim hrbtom\n❌ Long sitting (vstani vsako uro!)\n\n**Priporočam:** McGill Big 3 program - 10 min/dan, znanstveno utemeljen.`,
      programSuggestion: 'mcgillBig3'
    },
    {
      keywords: ['koleno', 'knee', 'kolen'],
      response: `**Pri težavah s kolenom:**\n\n1. **Obvezno obišči ortopeda** - ne ignorira boli!\n2. **Joint-by-Joint** princip (Boyle): koleno mora biti **stabilno**, gibljivost je v gležnju in boku\n3. **Krepi okolne mišice:** kvadriceps, zadnja stegna, gluteus medius\n\n**Varne vaje:**\n✅ Goblet squat (omejena globina)\n✅ Bolgarski split squat (kontroliran)\n✅ Leg press\n✅ Leg curl, leg extension\n✅ Single-leg RDL\n\n**Izogibaj se:**\n❌ Globokega počepa (do izboljšanja)\n❌ Box jumps, plyometrics\n❌ Tekanje (vibracija)\n\n**Priporočam:** Boyle Functional Training - osredotočen na zdravje sklepov.`,
      programSuggestion: 'boyleFunctional'
    },
    
    // === VARIANTNA VPRAŠANJA ===
    {
      keywords: ['kako pogosto', 'koliko krat', 'frekvenca', 'kolikokrat'],
      response: `**Frekvenca treninga** odvisi od cilja:\n\n**Začetnik:**\n• 3 dni/teden full body je optimalno\n• Vsaka mišica 3x tedensko\n• Linearna progresija\n\n**Srednje napreden:**\n• 4-5 dni/teden upper/lower ali PPL\n• Vsaka mišica 2x tedensko\n• Optimalno za hipertrofijo (Schoenfeld)\n\n**Napreden:**\n• 5-6 dni/teden split\n• Različne tehnike (drop sets, super sets)\n• Periodizacija\n\n**Pomembno:** več NI vedno boljše. Po Israetelu MRV (Maximum Recoverable Volume) je individualen. Bolje 4 kvalitetni dnevi kot 6 zafušanih.`,
      programSuggestion: null
    },
    {
      keywords: ['rpe', 'koliko težko', 'intenzivnost', 'rir'],
      response: `**RPE** (Rate of Perceived Exertion) je lestvica subjektivnega napora 1-10.\n\n**Razumevanje RPE:**\n• **RPE 6** = imel bi še 4 ponovitve v rezervi\n• **RPE 7** = 3 v rezervi (idealno za začetnike)\n• **RPE 8** = 2 v rezervi (**ZLATI STANDARD za hipertrofijo**)\n• **RPE 9** = 1 v rezervi (visoka intenziteta)\n• **RPE 10** = max, ne moreš več (redko!)\n\n**Po Helms et al. (2018):** RPE 8 prinese 90% učinka z manj utrujenosti od RPE 9-10. Priporočljivo za večino delovnih serij.\n\n**Praksa:** zadnja serija naj bo težja od prvih (RPE 8 → 9). To se imenuje "Top set + back-off".`,
      programSuggestion: null
    },
    {
      keywords: ['počitek', 'pavza', 'rest', 'med serij'],
      response: `**Počitek** prilagajaš cilju treninga:\n\n**Maksimalna moč (1-5 ponovitev):**\n• 3-5 minut\n• CŽS rabi popolno regeneracijo\n• Po Schoenfeldu (2016) krajši počitki = 7% manjši prirast moči\n\n**Hipertrofija (6-12 ponovitev):**\n• 60-90 sekund (klasika)\n• ALI 2-3 minute za sestavljene vaje\n• "Sweet spot" za masa + metabolični stres\n\n**Vzdržljivost (15+ ponovitev):**\n• 30-60 sekund\n• Aktivira tip I vlakna\n• Metabolični stres\n\n**HIIT/conditioning:**\n• Razmerje 1:1 do 1:3 (delo:počitek)`,
      programSuggestion: null
    },
    {
      keywords: ['kreat', 'kofein', 'pred trening'],
      response: `**Pre-workout** za boljši trening:\n\n**Najbolj učinkovito (znanstveno):**\n• **Kofein** - 3-6mg/kg, 30-60 min pred (povečuje moč 5-10%)\n• **Kreatin** - 5g dnevno (kadar koli, ne samo pred treningom)\n• **Polnozrnata hrana** 1-2h pred (energija)\n• **Voda** - 500-700ml uro pred\n\n**Manj učinkovito (ampak ne škodljivo):**\n• Beta-alanin (občutek mravljincenja)\n• Citrulin malat (pump)\n• Beetroot juice\n\n**Izogibaj se:**\n❌ Težki obrok 30 min pred (slabost)\n❌ Preveč kofeina (>400mg dnevno)\n❌ Energijske pijače z kupčkom sladkorja\n\n*Po Galpinu: voda, kofein, kreatin = vse, kar dejansko rabiš.*`,
      programSuggestion: null
    },
    {
      keywords: ['ogrev', 'warm up', 'segret'],
      response: `**Pravilno ogrevanje** = manj poškodb + boljša izvedba.\n\n**Hitri 10-min protokol (po Boyleu):**\n\n1. **Foam rolling** - 2 min (kvadriceps, ITB, lat)\n2. **Dynamic stretching** - 3 min:\n   • Worlds Greatest Stretch\n   • Hip CARs\n   • Shoulder CARs\n   • Leg swings\n3. **Aktivacija** - 2 min:\n   • Plank\n   • Glute bridge\n4. **Specifični warm-up** - 3 min:\n   • Lažje serije vaje (50%, 70%, 85% delovne teže)\n\n⚠️ **NE** delaj **statičnih raztegov** PRED treningom! Po dr. Spina (FRC): pasivni razteg PRED treningom zniža moč. Statični raztegi SAMO PO treningu.\n\n**Priporočam:** Mobility & Recovery program za pred-trening rutino.`,
      programSuggestion: 'mobilityRecovery'
    },
    {
      keywords: ['cardio', 'tek', 'intervalni', 'hiit'],
      response: `**Cardio** za zdravje srca in dolgoživost.\n\n**Hubermanov pristop (Foundational Protocol):**\n\n• **Zone 2 cardio** (60-70% max HR) - **150-180 min/teden**\n  - Hoja po klancu, lažje kolesarjenje, plavanje\n  - Lahko se pogovarjaš med vadbo\n  - Najboljše za zdravje\n\n• **HIIT** - 1-2x tedensko, 10-20 min\n  - Sprinti, zračni bicikel, betkovi\n  - Povečuje VO2 max\n\n• **Norveške 4×4** - 1x tedensko\n  - 4 minute težko (90% max HR) + 3 minute lahko, x4\n  - Zlati standard za VO2 max\n\n**Po Galpinu:** če hočeš biti maksimalno funkcionalen, potrebuješ obe vrsti - aerobno in anaerobno.\n\n⚠️ Tekanje pri poškodbi rame/koleno: preveri z zdravnikom (vibracija).`,
      programSuggestion: 'hubermanFoundational'
    },
    {
      keywords: ['mobility', 'gibljivost', 'flexibility', 'razteg'],
      response: `**Gibljivost** je razlika med "imeti razteg" in "uporabiti gibljivost".\n\n**Po dr. Andreo Spini (FRC):**\n• **Gibljivost = fleksibilnost + moč v končnih razponih**\n• PAILs/RAILs - aktivna izometrija za "uporabno gibljivost"\n• CARs (Controlled Articular Rotations) - vsakodnevno za zdravje sklepov\n\n**Ključni razteg po treningu:**\n• Pigeon stretch (boki) - 60-90 sek/stran\n• Couch stretch (hip flexor)\n• Lat stretch\n• Childs pose\n\n⚠️ **Pravila:**\n✅ Pasivni razteg SAMO po treningu\n❌ NIKOLI pasivnega raztega pred treningom (zmanjša moč)\n\n**Priporočam:** Razteg po treningu (FRC) program.`,
      programSuggestion: 'postWorkoutStretch'
    },
    {
      keywords: ['mlajši', 'star', 'ženska', 'moška'],
      response: `**Treniranje glede na starost in spol:**\n\n**Mladi (16-25):**\n• Visoka regeneracija = visok volumen\n• Linearna progresija deluje dolgo\n• Fokus: tehnika, gradi temelje\n\n**Srednje (25-50):**\n• Optimalna kombinacija moči in regeneracije\n• 4-5 dni tedensko optimalno\n\n**Starejši (50+):**\n• Pomembno: trening **moči** (ne samo "lahka teža")\n• 2-3x tedensko sestavljene vaje\n• Fokus: kosti, ravnotežje, mobility\n• Mobility & Recovery program\n\n**Ženske vs moški:**\n• Načeloma enako trenirajo\n• Ženske naravno višja regeneracija = lahko več volumna\n• Po Israetelu razlik v programih ni (samo intenziteta)`,
      programSuggestion: null
    },
  ];

  // Funkcija za iskanje najboljšega odgovora
  const findBestResponse = (question) => {
    const lowerQ = question.toLowerCase();
    let bestMatch = null;
    let bestScore = 0;

    for (const entry of knowledgeBase) {
      let score = 0;
      for (const keyword of entry.keywords) {
        if (lowerQ.includes(keyword.toLowerCase())) {
          score += keyword.length; // Daljši keyword = bolj specifičen
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestMatch = entry;
      }
    }

    if (bestMatch && bestScore >= 3) {
      return bestMatch;
    }

    // Fallback - splošni odgovor
    return {
      response: `Hmm, na to vprašanje nimam specifičnega odgovora 🤔\n\nPoskusi se vprašati o:\n\n💪 **Mišicah:** prsi, hrbet, noge, ramena, roke, zadnjica, core\n🎯 **Ciljih:** masa, moč, shujševanje, začetnik\n🍎 **Prehrani:** beljakovine, kalorije, kreatin\n😴 **Regeneraciji:** spanje, stres, počitek\n🩹 **Poškodbah:** rama, hrbet, koleno\n⏱️ **Treningih:** RPE, počitek, frekvenca, ogrevanje\n\nLahko poskušaš tudi z **Naprednim AI** (Claude API) za bolj kompleksna vprašanja.`,
      programSuggestion: null
    };
  };

  // 🧠 AI Pomočnik (Decision Tree) - deluje takoj brez API ključa
  const AIAssistantPage = () => {
    const chatEndRef = useRef(null);
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [isThinking, setIsThinking] = useState(false);

    useEffect(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isThinking]);

    // Naloži zgodovino
    useEffect(() => {
      try {
        const saved = localStorage.getItem('fitscience_assistant_chat');
        if (saved) setMessages(JSON.parse(saved));
      } catch (e) {}
    }, []);

    // Shrani zgodovino
    useEffect(() => {
      try {
        localStorage.setItem('fitscience_assistant_chat', JSON.stringify(messages.slice(-30)));
      } catch (e) {}
    }, [messages]);

    const sendQuestion = (text) => {
      const question = text.trim();
      if (!question) return;

      const userMsg = { role: 'user', content: question };
      setMessages(prev => [...prev, userMsg]);
      setInputText('');
      setIsThinking(true);

      // Simuliraj "razmišljanje" za boljši UX
      setTimeout(() => {
        const result = findBestResponse(question);
        const assistantMsg = {
          role: 'assistant',
          content: result.response,
          programId: result.programSuggestion
        };
        setMessages(prev => [...prev, assistantMsg]);
        setIsThinking(false);
      }, 600);
    };

    const clearChat = () => {
      if (confirm('Izbrišem pogovor?')) {
        setMessages([]);
        localStorage.removeItem('fitscience_assistant_chat');
      }
    };

    const suggestedQuestions = [
      '💪 Kako naj povečam mišice prsi?',
      '🦵 Kateri program za začetnika?',
      '🍎 Koliko beljakovin na dan?',
      '😴 Kako pomembno je spanje?',
      '🩹 Imam poškodbo rame, kaj naj treniram?',
      '⏱️ Koliko počitka med serijami?',
      '🎯 Razlika med RPE in RIR?',
      '🌬️ Kako se znebiti stresa v službi?'
    ];

    return (
      <div className="pb-20 flex flex-col" style={{ minHeight: 'calc(100vh - 120px)' }}>
        {/* Header */}
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 text-white shadow-lg mb-4 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">AI Pomočnik</span>
                <span className="text-[10px] bg-yellow-400 text-gray-900 px-2 py-0.5 rounded-full font-black">BREZPLAČEN</span>
              </div>
              <p className="text-xs text-white/80">Tvoj fitnes svetovalec • Deluje takoj</p>
            </div>
            <div className="flex gap-1">
              {messages.length > 0 && (
                <button
                  onClick={clearChat}
                  className="w-8 h-8 bg-white/20 backdrop-blur-md rounded-lg flex items-center justify-center"
                  title="Izbriši pogovor"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setActiveTab('aichat')}
                className="px-3 h-8 bg-violet-600 rounded-lg flex items-center justify-center gap-1.5"
                title="Napredni AI"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold">Napredni</span>
              </button>
            </div>
          </div>
        </div>

        {/* Welcome */}
        {messages.length === 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
            <div className="text-center mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-black text-gray-900 mb-1">Pozdravljen! 👋</h3>
              <p className="text-sm text-gray-500">
                Vprašaj me karkoli o treningu, prehrani ali regeneraciji
              </p>
            </div>
            <div className="text-xs font-bold text-gray-500 uppercase mb-2">Predlogi vprašanj:</div>
            <div className="grid grid-cols-1 gap-2">
              {suggestedQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => sendQuestion(q.replace(/^[^\s]+ /, ''))}
                  className="w-full text-left p-3 bg-gray-50 hover:bg-emerald-50 rounded-xl text-sm text-gray-700 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="mt-4 bg-emerald-50 rounded-xl p-3 border-l-4 border-emerald-500">
              <p className="text-xs text-emerald-900">
                <span className="font-black">💡 Tip:</span> Za bolj kompleksne pogovore lahko uporabiš <span className="font-bold">Napredni AI (Claude)</span> z lastnim API ključem.
              </p>
            </div>
          </div>
        )}

        {/* Sporočila */}
        <div className="flex-1 space-y-3 mb-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-3 ${
                msg.role === 'user'
                  ? 'bg-emerald-600 text-white rounded-tr-sm'
                  : 'bg-white border border-gray-200 text-gray-900 rounded-tl-sm shadow-sm'
              }`}>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <div className="w-5 h-5 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center">
                      <Brain className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-[10px] font-black text-emerald-600 uppercase">AI Pomočnik</span>
                  </div>
                )}
                <div className="text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.content.split('\n').map((line, i) => {
                    // Rendering za **bold** in • bullets
                    const parts = line.split(/(\*\*[^*]+\*\*)/g);
                    return (
                      <p key={i} className={i > 0 ? 'mt-1' : ''}>
                        {parts.map((part, j) =>
                          part.startsWith('**') && part.endsWith('**') ? (
                            <strong key={j} className="font-bold">{part.slice(2, -2)}</strong>
                          ) : part
                        )}
                      </p>
                    );
                  })}
                </div>
                
                {/* Predlog programa */}
                {msg.programId && programs[msg.programId] && (
                  <button
                    onClick={() => {
                      setSelectedProgram(programs[msg.programId]);
                      setActiveTab('program');
                    }}
                    className={`mt-3 w-full bg-gradient-to-br ${programs[msg.programId].color} text-white rounded-xl p-3 text-left active:scale-98 transition-transform`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs opacity-90 font-bold">▶ ODPRI PROGRAM</div>
                        <div className="font-black text-sm">{programs[msg.programId].icon} {programs[msg.programId].name}</div>
                      </div>
                      <ChevronRight className="w-5 h-5" />
                    </div>
                  </button>
                )}
              </div>
            </div>
          ))}

          {isThinking && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm p-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                  <span className="text-sm text-gray-500">razmišljam...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="sticky bottom-20 bg-white border border-gray-200 rounded-2xl p-2 shadow-lg flex gap-2 items-end">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendQuestion(inputText);
              }
            }}
            placeholder="Vprašaj me kar koli..."
            disabled={isThinking}
            rows={1}
            className="flex-1 resize-none p-2 text-sm outline-none disabled:bg-gray-50 max-h-32"
            style={{ minHeight: '36px' }}
          />
          <button
            onClick={() => sendQuestion(inputText)}
            disabled={!inputText.trim() || isThinking}
            className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-xl flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  };

  // 🤖 AI Chat z Claude (BYOK)
  const AIChatPage = () => {
    const chatEndRef = useRef(null);
    const [tempApiKey, setTempApiKey] = useState('');
    const [showApiKeyForm, setShowApiKeyForm] = useState(!apiKey);
    
    // Auto-scroll na zadnje sporočilo
    useEffect(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages, chatLoading]);
    
    // Pripravi system prompt s kontekstom uporabnika
    const buildSystemPrompt = () => {
      const totalSessions = new Set(workoutHistory.map(h => h.sessionId)).size;
      const recentExercises = [...new Set(workoutHistory.slice(-20).map(h => h.exerciseName))];
      const programNames = Object.values(programs).map(p => `${p.name} (${p.author})`);
      
      return `Si izkušen slovenski osebni fitnes trener z znanstvenim pristopom. Uporabnik te uporablja v aplikaciji FitScience.

KONTEKST UPORABNIKA:
- Skupaj opravljenih treningov: ${totalSessions}
- Zadnje vaje: ${recentExercises.slice(0, 8).join(', ') || 'še nobenih'}
- Ima poškodbo rame (subscapularis tendinoza, manjša ruptura) - PAZI pri predlogih za zgornji del telesa!

DOSTOPNI PROGRAMI V APLIKACIJI (lahko jih predlagaš):
${programNames.join(', ')}

TVOJA NALOGA:
- Odgovarjaj v slovenščini
- Bodi prijazen, motivacijski, ampak strokoven
- Sklicuj se na znanstvene reference (Schoenfeld, Helms, Israetel, Galpin, McGill, Spina, Huberman)
- Pri vprašanjih o vajah upoštevaj poškodbo rame
- Če predlagaš nekaj iz aplikacije, omeni ime programa
- Odgovori naj bodo kratki (3-5 stavkov običajno), razen če uporabnik prosi za podrobnosti
- Pri RPE/serijah/ponovitvah pojasni ZAKAJ tako (Why Mode pristop)
- NIKOLI ne predpišeš zdravstvenih nasvetov za poškodbe - usmeri uporabnika k fizioterapevtu`;
    };
    
    const sendMessage = async () => {
      const text = chatInput.trim();
      if (!text || chatLoading || !apiKey) return;
      
      const userMessage = { role: 'user', content: text };
      const newMessages = [...chatMessages, userMessage];
      setChatMessages(newMessages);
      setChatInput('');
      setChatLoading(true);
      setChatError(null);
      
      try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-5-20250929',
            max_tokens: 1024,
            system: buildSystemPrompt(),
            messages: newMessages.slice(-10).map(m => ({
              role: m.role,
              content: m.content
            }))
          })
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          let errMsg = 'Napaka pri komunikaciji z AI.';
          if (response.status === 401) errMsg = 'Napačen API ključ. Preveri svoj ključ.';
          else if (response.status === 429) errMsg = 'Preveč zahtev. Počakaj minuto.';
          else if (response.status === 400) errMsg = errorData.error?.message || 'Slaba zahteva.';
          else if (response.status >= 500) errMsg = 'Napaka strežnika Anthropic. Poskusi kasneje.';
          throw new Error(errMsg);
        }
        
        const data = await response.json();
        const assistantText = data.content?.[0]?.text || 'Brez odgovora.';
        
        setChatMessages([...newMessages, { role: 'assistant', content: assistantText }]);
      } catch (e) {
        console.error('Chat error:', e);
        setChatError(e.message || 'Neznana napaka');
        // Vrni input nazaj
        setChatInput(text);
        setChatMessages(chatMessages); // razveljavi user message dodajanje
      } finally {
        setChatLoading(false);
      }
    };
    
    const saveApiKey = () => {
      const trimmed = tempApiKey.trim();
      if (!trimmed.startsWith('sk-ant-')) {
        setChatError('Napačen format ključa. Mora se začeti z "sk-ant-"');
        return;
      }
      try {
        localStorage.setItem('fitscience_api_key', trimmed);
        setApiKey(trimmed);
        setShowApiKeyForm(false);
        setTempApiKey('');
        setChatError(null);
      } catch (e) {
        setChatError('Ne morem shraniti ključa.');
      }
    };
    
    const clearApiKey = () => {
      if (confirm('Odstrani API ključ? Boš ga moral spet vpisati.')) {
        localStorage.removeItem('fitscience_api_key');
        setApiKey('');
        setShowApiKeyForm(true);
      }
    };
    
    const clearChat = () => {
      if (confirm('Izbrišem zgodovino pogovora?')) {
        setChatMessages([]);
        localStorage.removeItem('fitscience_chat');
      }
    };
    
    // Predlogi vprašanj za nove uporabnike
    const suggestedQuestions = [
      '🦵 Kateri program priporočaš za začetnika?',
      '💪 Kako naj povečam mišice prsi?',
      '🏋️ Koliko serij na teden je optimalno?',
      '🩹 Imam poškodbo rame, kaj naj treniram?',
      '😴 Kako pomembna je regeneracija?',
      '🍎 Koliko beljakovin na dan rabim?'
    ];
    
    // Brez API ključa - prikaži setup
    if (showApiKeyForm) {
      return (
        <div className="space-y-5 pb-20">
          <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="px-3 py-1 bg-yellow-400 text-gray-900 rounded-full text-xs font-black tracking-wider">
                  ⚡ NAPREDNO
                </div>
                <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold">
                  CLAUDE 4.5
                </div>
              </div>
              <Sparkles className="w-10 h-10 mb-3" />
              <h1 className="text-3xl font-black mb-2">Napredni AI Chat</h1>
              <p className="text-white/90 text-sm">
                Pravi Claude AI z neomejenimi pogovori. Za napredne uporabnike, ki želijo več od Decision Tree.
              </p>
            </div>
          </div>
          
          {/* Razlika od Pomočnika */}
          <div className="bg-blue-50 rounded-2xl p-4 border-l-4 border-blue-500">
            <p className="text-xs text-blue-900 leading-relaxed">
              <span className="font-black">💡 Razlika od AI Pomočnika:</span> AI Pomočnik je brezplačen in deluje takoj, ampak pozna le pogosta vprašanja. Napredni AI Chat je pravi Claude AI - razume kompleksne pogovore, sledi kontekstu in odgovori na karkoli.
            </p>
            <button
              onClick={() => {
                setShowApiKeyForm(false);
                setActiveTab('aiassistant');
              }}
              className="mt-2 text-xs font-bold text-blue-700 underline"
            >
              ← Vrni se na AI Pomočnik (brezplačen)
            </button>
          </div>
          
          {/* Kako dobiti ključ */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-black text-gray-900 mb-3 flex items-center gap-2">
              <Key className="w-5 h-5 text-indigo-500" /> Kako začeti?
            </h3>
            <div className="space-y-3 text-sm text-gray-700">
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">1</div>
                <p>Pojdi na <a href="https://console.anthropic.com" target="_blank" rel="noopener" className="text-indigo-600 font-bold underline">console.anthropic.com</a> in se prijavi</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">2</div>
                <p>Klikni <span className="font-bold">"Get API Keys"</span> in ustvari nov ključ</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">3</div>
                <p>Naloži <span className="font-bold">$5</span> kredita (zadošča za 1000+ pogovorov)</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">4</div>
                <p>Kopiraj ključ (začne se z <span className="font-mono text-xs bg-gray-100 px-1 rounded">sk-ant-...</span>) in ga prilepi spodaj</p>
              </div>
            </div>
            
            <a
              href="https://console.anthropic.com"
              target="_blank"
              rel="noopener"
              className="mt-4 inline-flex items-center gap-2 text-indigo-600 font-bold text-sm"
            >
              Odpri Anthropic Console <ExternalLink className="w-4 h-4" />
            </a>
          </div>
          
          {/* Vnos API ključa */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Tvoj API ključ</label>
            <input
              type="password"
              value={tempApiKey}
              onChange={(e) => setTempApiKey(e.target.value)}
              placeholder="sk-ant-..."
              className="w-full p-3 border-2 border-gray-200 rounded-xl font-mono text-sm focus:border-indigo-500 outline-none mb-3"
            />
            
            {chatError && (
              <div className="bg-red-50 border-l-4 border-red-400 rounded-lg p-3 mb-3 flex gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-900">{chatError}</p>
              </div>
            )}
            
            <button
              onClick={saveApiKey}
              disabled={!tempApiKey.trim()}
              className="w-full p-3 bg-indigo-600 text-white rounded-xl font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" /> Shrani ključ
            </button>
          </div>
          
          {/* Privacy info */}
          <div className="bg-emerald-50 rounded-2xl p-4 border-l-4 border-emerald-500">
            <p className="text-xs text-emerald-900 leading-relaxed">
              <span className="font-black">🔒 Zasebnost:</span> Tvoj API ključ se shrani SAMO na tvojem telefonu (localStorage). Sporočila gredo direktno Anthropic API-ju, brez vmesnih strežnikov. Stroški: ~0.01€ na pogovor.
            </p>
          </div>
          
          {/* Cenovne info */}
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200">
            <p className="text-xs text-amber-900 leading-relaxed">
              <span className="font-black">💰 Cena:</span> Anthropic zaračuna ~$3 za 1M vhodnih tokenov in $15 za 1M izhodnih. Tipičen pogovor stane 0.5-2 cente. <span className="font-bold">$5 kredita = 500+ pogovorov.</span>
            </p>
          </div>
        </div>
      );
    }
    
    // Z API ključem - prikaži chat
    return (
      <div className="pb-20 flex flex-col" style={{ minHeight: 'calc(100vh - 120px)' }}>
        {/* Header */}
        <div className="bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-4 text-white shadow-lg mb-4 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Napredni AI</span>
                <span className="text-[10px] bg-yellow-400 text-gray-900 px-2 py-0.5 rounded-full font-black">CLAUDE 4.5</span>
              </div>
              <p className="text-xs text-white/80">Pravi AI s tvojim API ključem</p>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setActiveTab('aiassistant')}
                className="px-3 h-8 bg-emerald-600 rounded-lg flex items-center justify-center gap-1.5"
                title="Brezplačni Pomočnik"
              >
                <Brain className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold">Brezplačno</span>
              </button>
              {chatMessages.length > 0 && (
                <button
                  onClick={clearChat}
                  className="w-8 h-8 bg-white/20 backdrop-blur-md rounded-lg flex items-center justify-center"
                  title="Izbriši pogovor"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={clearApiKey}
                className="w-8 h-8 bg-white/20 backdrop-blur-md rounded-lg flex items-center justify-center"
                title="Odjava"
              >
                <Key className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        
        {/* Welcome - če ni sporočil */}
        {chatMessages.length === 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
            <div className="text-center mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-black text-gray-900 mb-1">Pozdravljen, jaz sem Claude!</h3>
              <p className="text-sm text-gray-500">
                Tvoj osebni AI trener s znanstvenim pristopom
              </p>
            </div>
            <div className="text-xs font-bold text-gray-500 uppercase mb-2">Predlogi vprašanj:</div>
            <div className="space-y-2">
              {suggestedQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => setChatInput(q.replace(/^[^\s]+ /, ''))}
                  className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-xl text-sm text-gray-700 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        
        {/* Sporočila */}
        <div className="flex-1 space-y-3 mb-4">
          {chatMessages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] rounded-2xl p-3 ${
                msg.role === 'user'
                  ? 'bg-violet-600 text-white rounded-tr-sm'
                  : 'bg-white border border-gray-200 text-gray-900 rounded-tl-sm shadow-sm'
              }`}>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <div className="w-5 h-5 bg-gradient-to-br from-violet-500 to-purple-600 rounded-full flex items-center justify-center">
                      <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-[10px] font-black text-violet-600 uppercase">Claude</span>
                  </div>
                )}
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}
          
          {chatLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm p-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <Loader className="w-4 h-4 text-violet-500 animate-spin" />
                  <span className="text-sm text-gray-500">Claude razmišlja...</span>
                </div>
              </div>
            </div>
          )}
          
          {chatError && (
            <div className="bg-red-50 border-l-4 border-red-400 rounded-lg p-3 flex gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-900">{chatError}</p>
            </div>
          )}
          
          <div ref={chatEndRef} />
        </div>
        
        {/* Input */}
        <div className="sticky bottom-20 bg-white border border-gray-200 rounded-2xl p-2 shadow-lg flex gap-2 items-end">
          <textarea
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Vprašaj kar koli o treningu..."
            disabled={chatLoading}
            rows={1}
            className="flex-1 resize-none p-2 text-sm outline-none disabled:bg-gray-50 max-h-32"
            style={{ minHeight: '36px' }}
          />
          <button
            onClick={sendMessage}
            disabled={!chatInput.trim() || chatLoading}
            className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 text-white rounded-xl flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  };

  const AICoachPage = () => {
    const [coachStep, setCoachStep] = useState(0);
    const [coachAnswers, setCoachAnswers] = useState({});
    const [recommendation, setRecommendation] = useState(null);

    const questions = [
      {
        id: 'goal',
        question: 'Kaj je tvoj glavni cilj?',
        emoji: '🎯',
        options: [
          { value: 'strength', label: '💪 Pridobiti moč', desc: 'Težke teže, povečati 1RM' },
          { value: 'hypertrophy', label: '🏋️ Zgraditi mišice', desc: 'Estetski razvoj, večji obseg' },
          { value: 'both', label: '⚡ Moč + masa', desc: 'Kombinacija obeh ciljev' },
          { value: 'health', label: '❤️ Splošno zdravje', desc: 'Aktivnost, dolgoživost' },
          { value: 'athletic', label: '🏃 Atletska zmogljivost', desc: 'Eksplozivnost, vzdržljivost' },
          { value: 'glute', label: '🍑 Razvoj zadnjice/nog', desc: 'Glute fokus, oblikovanje' },
          { value: 'core', label: '🦴 Trup & zdravje hrbtenice', desc: 'Stabilnost, preprečitev bolečin' },
          { value: 'mobility', label: '🧘 Gibljivost & regeneracija', desc: 'Fleksibilnost, sproščanje' },
          { value: 'stress', label: '🌬️ Anti-stres / pisarna', desc: 'Dihanje + raztegi za službo' }
        ]
      },
      {
        id: 'experience',
        question: 'Koliko izkušenj imaš s treningom?',
        emoji: '📊',
        options: [
          { value: 'beginner', label: '🌱 Začetnik', desc: 'Manj kot 1 leto / nikoli' },
          { value: 'intermediate', label: '⚡ Srednje napredno', desc: '1-3 leta dosledne vadbe' },
          { value: 'advanced', label: '🔥 Napredno', desc: '3+ let, znam tehniko' }
        ]
      },
      {
        id: 'frequency',
        question: 'Kolikokrat tedensko lahko treniraš?',
        emoji: '📅',
        options: [
          { value: '3', label: '3 dni / teden', desc: 'Pon, Sre, Pet' },
          { value: '4', label: '4 dni / teden', desc: 'Optimalno za večino' },
          { value: '5', label: '5 dni / teden', desc: 'Resnejši pristop' },
          { value: '6+', label: '6+ dni / teden', desc: 'Visoki volumen' }
        ]
      },
      {
        id: 'equipment',
        question: 'Kakšno opremo imaš na voljo?',
        emoji: '🏋️',
        options: [
          { value: 'gym', label: '🏢 Polna telovadnica', desc: 'Palice, stroji, vse' },
          { value: 'home-full', label: '🏠 Domača teretana', desc: 'Palica, klop, stojalo' },
          { value: 'home-basic', label: '🏡 Samo ročke / KB', desc: 'Doma s ročkami' },
          { value: 'bodyweight', label: '🤸 Lastna teža', desc: 'Brez opreme' }
        ]
      },
      {
        id: 'injury',
        question: 'Imaš kakšne poškodbe ali omejitve?',
        emoji: '🩺',
        options: [
          { value: 'none', label: '✅ Brez poškodb', desc: 'Vse delam brez bolečin' },
          { value: 'shoulder', label: '🩹 Rama', desc: 'Bolečine v rami' },
          { value: 'back', label: '🦴 Hrbet/križ', desc: 'Občasna bolečina v križu' },
          { value: 'knee', label: '🦵 Koleno', desc: 'Težave s kolenom' },
          { value: 'older', label: '👴 Več kot 50 let', desc: 'Pazljivejši pristop' }
        ]
      }
    ];

    // AI Logika - izberi najboljši program glede na odgovore
    const getRecommendation = (answers) => {
      const { goal, experience, frequency, equipment, injury } = answers;

      // PRIORITETA 1: Poškodbe imajo prednost
      if (injury === 'shoulder') {
        return {
          programId: 'shoulderSafe',
          confidence: 'Visoka',
          reasoning: [
            'Zaznana poškodba ramena - varnost ima prednost',
            'Ta program popolnoma izključuje obremenitev ramen',
            'Vzdržuje moč nog in trupa, dokler se ramo ne pozdravi',
            'POMEMBNO: Obvezno se posvetuj s fizioterapevtom'
          ],
          warning: '⚠️ Ta program je ZAČASEN. Obišči fizioterapevta za pravo rehabilitacijo.'
        };
      }

      if (injury === 'back') {
        return {
          programId: 'mcgillBig3',
          confidence: 'Visoka',
          reasoning: [
            'Težave v križu zahtevajo McGill protokol',
            'Začni z dnevno Big 3 rutino za 4-6 tednov',
            'Po izboljšanju lahko dodaš lažji program',
            'Preprečuje poslabšanje in gradi stabilnost'
          ],
          alternativeId: 'mobilityRecovery',
          alternativeReason: 'Mobility & Recovery program kot dopolnilo'
        };
      }

      if (goal === 'stress') {
        return {
          programId: 'antiStress',
          confidence: 'Zelo visoka',
          reasoning: [
            'Hubermanovi dihalni protokoli (Stanford, 2023)',
            '5 min Cyclic Sighing > meditacija za stres',
            'Različne rutine za različne dele dneva',
            'Idealen za pisarniške delavce'
          ],
          alternativeId: 'mobilityRecovery',
          alternativeReason: 'Mobility & Recovery program kot dopolnilo'
        };
      }

      if (goal === 'mobility' || injury === 'older') {
        return {
          programId: 'postWorkoutStretch',
          confidence: 'Visoka',
          reasoning: [
            'Fokus na gibljivosti je tvoj cilj',
            'Po dr. Andreo Spina (FRC) - svetovna avtoriteta',
            'Različne rutine za različne dele dneva in po treningu',
            'PAILs/RAILs za "uporabno gibljivost"'
          ],
          alternativeId: 'mobilityRecovery',
          alternativeReason: 'Mobility & Recovery program za vsakodnevno uporabo'
        };
      }

      if (goal === 'core') {
        return {
          programId: experience === 'beginner' ? 'mcgillBig3' : 'athleteCore',
          confidence: 'Visoka',
          reasoning: experience === 'beginner' 
            ? ['McGill Big 3 - znanstveno utemeljen začetek', 'Samo 10 min na dan', 'Postopoma gradi stabilnost', 'Prevencija poškodb']
            : ['Athlete Core za napredne', 'Anti-rotacija + anti-fleksija', 'Funkcionalna moč trupa', '3 dni tedensko']
        };
      }

      if (goal === 'glute') {
        return {
          programId: 'contrerasGlute',
          confidence: 'Visoka',
          reasoning: [
            'Bret Contreras je svetovna avtoriteta za zadnjico',
            '4 dni tedensko z 2x glute fokus dnevoma',
            'Hip thrust 1.5-3x bolj aktivira zadnjico kot počep',
            'Tudi za moške in ženske'
          ]
        };
      }

      // ZAČETNIKI
      if (experience === 'beginner') {
        if (frequency === '3') {
          if (goal === 'strength') {
            return {
              programId: 'startingStrength',
              confidence: 'Zelo visoka',
              reasoning: [
                'Mark Rippetoe - najboljši začetniški program za moč',
                'Linearna progresija: vsak trening +težo',
                '3 dni tedensko, samo sestavljene vaje',
                'Izkorišča "Novice Effect" za hitre rezultate'
              ]
            };
          }
          return {
            programId: 'fullBody',
            confidence: 'Visoka',
            reasoning: [
              'Andy Galpin - full body za začetnike',
              'Visoka frekvenca = hitro učenje gibalnih vzorcev',
              '3 dni tedensko, optimalno za regeneracijo',
              'Idealen prvi program'
            ]
          };
        }
        if (frequency === '4') {
          return {
            programId: 'upperLower',
            confidence: 'Visoka',
            reasoning: [
              'Brad Schoenfeld - Upper/Lower split',
              'Vsaka mišica trenirana 2x tedensko (optimalno)',
              '4 dni - idealno razmerje med treningom in regeneracijo',
              'Dobro za začetnike, ki želijo več'
            ]
          };
        }
      }

      // SREDNJE NAPREDNI
      if (experience === 'intermediate') {
        if (goal === 'athletic') {
          return {
            programId: frequency === '6+' ? 'galpinHybrid' : 'galpin35',
            confidence: 'Visoka',
            reasoning: frequency === '6+'
              ? ['Galpin Hybrid Athlete', 'Moč + hipertrofija + vzdržljivost', '5-6 dni tedensko', 'Za napredne atlete']
              : ['Galpin 3×5 Protokol', 'Pravilo 3-5: vaj, ponovitev, serij, minut', 'Maksimalna eksplozivnost', '3-5 dni tedensko']
          };
        }
        if (goal === 'health' && frequency === '6+') {
          return {
            programId: 'hubermanFoundational',
            confidence: 'Zelo visoka',
            reasoning: [
              'Andrew Huberman - Foundational Protocol',
              '7-dnevni razpored za vse adaptacije',
              'Moč + cardio + recovery + HIIT',
              'Optimalen za dolgoživost in zdravje'
            ]
          };
        }
        if (frequency === '6+') {
          return {
            programId: 'ppl',
            confidence: 'Zelo visoka',
            reasoning: [
              'Push/Pull/Legs po Jeff Nippard & Mike Israetel',
              'Vsaka mišica 2x tedensko',
              'Optimalen volumen za hipertrofijo',
              '6 dni - klasika za maso'
            ]
          };
        }
        if (frequency === '5') {
          if (goal === 'strength' || goal === 'both') {
            return {
              programId: 'phat',
              confidence: 'Visoka',
              reasoning: [
                'PHAT - dr. Layne Norton',
                '2 power dni + 3 hipertrofija dni',
                'Znanstveno utemeljena periodizacija',
                'Moč IN masa hkrati'
              ]
            };
          }
          return {
            programId: 'broSplit',
            confidence: 'Srednja',
            reasoning: [
              'Klasični 5-dnevni split',
              'Ena mišična skupina na dan',
              'Visok volumen na trening',
              'Klasika za hipertrofijo'
            ]
          };
        }
        if (frequency === '4') {
          if (goal === 'both' || goal === 'strength') {
            return {
              programId: 'phul',
              confidence: 'Zelo visoka',
              reasoning: [
                'PHUL - Power Hypertrophy Upper Lower',
                '2 power + 2 hypertrophy dni',
                'Idealno razmerje moč : masa',
                'Brandon Campbell, znanstveno utemeljen'
              ]
            };
          }
          return {
            programId: 'boyleFunctional',
            confidence: 'Visoka',
            reasoning: [
              'Mike Boyle - profi trener (NHL, NFL)',
              'Joint-by-Joint pristop',
              'Unilateralni trening (single-leg)',
              'Funkcionalna moč in prevencija poškodb'
            ]
          };
        }
      }

      // NAPREDNI
      if (experience === 'advanced') {
        if (goal === 'strength') {
          return {
            programId: 'wendler531',
            confidence: 'Zelo visoka',
            reasoning: [
              '5/3/1 Wendler - powerlifting klasika',
              'Periodizacija s 4-tedenskimi cikli',
              'Bazira na Training Max (90% 1RM)',
              'Vzdržna dolgoročna rast moči'
            ]
          };
        }
        if (goal === 'hypertrophy' && frequency === '5') {
          return {
            programId: 'germanVolume',
            confidence: 'Visoka',
            reasoning: [
              'GVT - 10×10 Charles Poliquin',
              'Šokiranje sistema z volumnom',
              'SAMO 4-6 tednov, ne dlje',
              'Mejna meja regeneracije'
            ]
          };
        }
        if (frequency === '6+') {
          return {
            programId: 'arnoldSplit',
            confidence: 'Visoka',
            reasoning: [
              'Arnold Split - 6 dni tedensko',
              'Vsaka mišica 2x tedensko',
              'Visok volumen za maksimalno maso',
              'Klasika iz "Pumping Iron" ere'
            ]
          };
        }
      }

      // FALLBACK - če nismo zadeli specifičnega
      if (equipment === 'bodyweight' || equipment === 'home-basic') {
        return {
          programId: 'fullBody',
          confidence: 'Srednja',
          reasoning: [
            'Glede na omejeno opremo predlagam Full Body',
            'Vaje lahko prilagodiš svoji opremi',
            'Visoka frekvenca treninga',
            'Univerzalen pristop'
          ],
          equipmentWarning: equipment === 'bodyweight' 
            ? '💡 Z lastno težo: zamenjaj palico z zgibanjem, počep s pistol squat alternativami'
            : '💡 Z ročkami: zamenjaj palico z dumbbell variantami vseh vaj'
        };
      }

      return {
        programId: 'upperLower',
        confidence: 'Srednja',
        reasoning: [
          'Univerzalen Upper/Lower split',
          '4 dni tedensko, klasika',
          'Primerno za večino ciljev',
          'Brad Schoenfeld pristop'
        ]
      };
    };

    const handleAnswer = (questionId, value) => {
      const newAnswers = { ...coachAnswers, [questionId]: value };
      setCoachAnswers(newAnswers);
      
      if (coachStep < questions.length - 1) {
        setCoachStep(coachStep + 1);
      } else {
        // Vsa vprašanja odgovorjena - generiraj predlog
        const rec = getRecommendation(newAnswers);
        setRecommendation(rec);
      }
    };

    const resetCoach = () => {
      setCoachStep(0);
      setCoachAnswers({});
      setRecommendation(null);
    };

    // Prikaz rezultata
    if (recommendation) {
      const program = programs[recommendation.programId];
      const altProgram = recommendation.alternativeId ? programs[recommendation.alternativeId] : null;

      return (
        <div className="space-y-5 pb-20">
          {/* Hero rezultat */}
          <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="px-3 py-1 bg-yellow-400 text-gray-900 rounded-full text-xs font-black tracking-wider">
                  ✨ TVOJA POPOLNA IZBIRA
                </div>
              </div>
              <Brain className="w-10 h-10 mb-3" />
              <h1 className="text-2xl font-black mb-2">AI Coach predlaga:</h1>
              <p className="text-white/90 text-sm">
                Na osnovi tvojih odgovorov je to najboljši program zate
              </p>
            </div>
          </div>

          {/* Glavni predlog */}
          <button
            onClick={() => {
              setSelectedProgram(program);
              setActiveTab('program');
            }}
            className={`w-full bg-gradient-to-br ${program.color} rounded-2xl p-5 text-white text-left shadow-lg active:scale-98 transition-transform relative overflow-hidden`}
          >
            <div className="absolute -top-4 -right-4 text-7xl opacity-20">{program.icon}</div>
            <div className="relative">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full backdrop-blur-md">{program.level}</span>
                <span className="text-xs font-bold bg-yellow-400 text-gray-900 px-2 py-0.5 rounded-full">
                  Točnost: {recommendation.confidence}
                </span>
              </div>
              <h3 className="text-2xl font-black mb-1">{program.name}</h3>
              <p className="text-sm text-white/90 mb-3">{program.author}</p>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {program.duration}</span>
                <span className="flex items-center gap-1"><Target className="w-3 h-3" /> {program.goal}</span>
              </div>
            </div>
          </button>

          {/* Razlogi za izbiro */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-black text-gray-900 mb-3 flex items-center gap-2">
              <Brain className="w-5 h-5 text-indigo-500" /> Zakaj točno ta program?
            </h3>
            <div className="space-y-2.5">
              {recommendation.reasoning.map((reason, idx) => (
                <div key={idx} className="flex gap-3 items-start">
                  <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed">{reason}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Opozorilo (če je) */}
          {recommendation.warning && (
            <div className="bg-red-50 rounded-2xl p-4 border-l-4 border-red-500">
              <p className="text-sm text-red-900 font-medium">{recommendation.warning}</p>
            </div>
          )}

          {/* Equipment warning (če je) */}
          {recommendation.equipmentWarning && (
            <div className="bg-amber-50 rounded-2xl p-4 border-l-4 border-amber-500">
              <p className="text-sm text-amber-900">{recommendation.equipmentWarning}</p>
            </div>
          )}

          {/* Alternativni program */}
          {altProgram && (
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Dopolnilni program
              </div>
              <button
                onClick={() => {
                  setSelectedProgram(altProgram);
                  setActiveTab('program');
                }}
                className={`w-full bg-gradient-to-br ${altProgram.color} rounded-xl p-4 text-white text-left active:scale-98 transition-transform`}
              >
                <h4 className="font-black mb-1">{altProgram.name}</h4>
                <p className="text-xs text-white/90">{recommendation.alternativeReason}</p>
              </button>
            </div>
          )}

          {/* Tvoji odgovori (povzetek) */}
          <div className="bg-gray-50 rounded-2xl p-4">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
              Tvoji odgovori
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(coachAnswers).map(([key, value]) => {
                const q = questions.find(q => q.id === key);
                const opt = q?.options.find(o => o.value === value);
                return (
                  <div key={key} className="bg-white rounded-lg p-2">
                    <div className="text-gray-500">{q?.emoji} {q?.question.split('?')[0]}</div>
                    <div className="font-bold text-gray-900 truncate">{opt?.label}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Akcijski gumbi */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={resetCoach}
              className="p-4 bg-white border-2 border-gray-200 rounded-xl font-bold text-sm text-gray-700"
            >
              🔄 Ponovi
            </button>
            <button
              onClick={() => {
                setSelectedProgram(program);
                setActiveTab('program');
              }}
              className="p-4 bg-gray-900 text-white rounded-xl font-bold text-sm"
            >
              Začni →
            </button>
          </div>
        </div>
      );
    }

    const currentQuestion = questions[coachStep];

    return (
      <div className="pb-20">
        {/* Header */}
        <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 rounded-3xl p-6 text-white shadow-xl mb-5 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="px-3 py-1 bg-yellow-400 text-gray-900 rounded-full text-xs font-black tracking-wider">
                ✨ NOVO
              </div>
              <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold">
                AI POWERED
              </div>
            </div>
            <Brain className="w-10 h-10 mb-3" />
            <h1 className="text-3xl font-black mb-2">AI Coach</h1>
            <p className="text-white/90 text-sm">
              Odgovori na nekaj vprašanj in dobi prilagojen program iz baze 20 vrhunskih trenerjev
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-gray-500">
              Vprašanje {coachStep + 1} od {questions.length}
            </span>
            <span className="text-xs font-bold text-violet-600">
              {Math.round(((coachStep + 1) / questions.length) * 100)}%
            </span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-violet-500 to-pink-500 rounded-full transition-all duration-500"
              style={{ width: `${((coachStep + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Vprašanje */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
          <div className="text-4xl mb-3">{currentQuestion.emoji}</div>
          <h2 className="text-xl font-black text-gray-900 mb-1">{currentQuestion.question}</h2>
          <p className="text-sm text-gray-500">Izberi tisto, kar ti najbolj ustreza</p>
        </div>

        {/* Možnosti */}
        <div className="space-y-2">
          {currentQuestion.options.map((option) => (
            <button
              key={option.value}
              onClick={() => handleAnswer(currentQuestion.id, option.value)}
              className="w-full bg-white hover:bg-violet-50 border-2 border-gray-200 hover:border-violet-400 rounded-xl p-4 text-left transition-all active:scale-98"
            >
              <div className="font-bold text-gray-900 mb-0.5">{option.label}</div>
              <div className="text-xs text-gray-500">{option.desc}</div>
            </button>
          ))}
        </div>

        {/* Nazaj gumb */}
        {coachStep > 0 && (
          <button
            onClick={() => setCoachStep(coachStep - 1)}
            className="mt-4 w-full p-3 text-gray-500 font-semibold text-sm flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Prejšnje vprašanje
          </button>
        )}
      </div>
    );
  };

  // 📷 AI Form Check - analiza tehnike z računalniškim vidom
  const FormCheckPage = () => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const poseLandmarkerRef = useRef(null);
    const animationFrameRef = useRef(null);
    const repStateRef = useRef({ phase: 'up', count: 0, lastAngle: 0 });
    
    const [selectedFormExercise, setSelectedFormExercise] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isActive, setIsActive] = useState(false);
    const [feedback, setFeedback] = useState([]);
    const [repCount, setRepCount] = useState(0);
    const [error, setError] = useState(null);

    const formExercises = [
      { id: 'squat', name: 'Počep', icon: '🦵', description: 'Analiza globine, kolen in trupa' },
      { id: 'deadlift', name: 'Mrtvi dvig', icon: '🏋️', description: 'Hrbet, hip hinge, palica' },
      { id: 'bench', name: 'Klop s palico', icon: '💪', description: 'Komolci, prijem, pot palice' },
      { id: 'ohp', name: 'Ramenski potisk', icon: '🆙', description: 'Pot palice, ledveni del' },
      { id: 'lunge', name: 'Izpadni korak', icon: '🚶', description: 'Ravnotežje, koleno, globina' },
      { id: 'pushup', name: 'Skleca', icon: '👐', description: 'Komolci, telo ravno, globina' }
    ];

    // Izračun kota med tremi točkami
    const calculateAngle = (a, b, c) => {
      if (!a || !b || !c) return 0;
      const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
      let angle = Math.abs(radians * 180.0 / Math.PI);
      if (angle > 180.0) angle = 360 - angle;
      return angle;
    };

    // Analiza specifičnih vaj
    const analyzeExercise = (landmarks, exerciseId) => {
      const issues = [];
      let goodPoints = [];
      
      // Landmark indeksi MediaPipe Pose
      const LEFT_SHOULDER = 11, RIGHT_SHOULDER = 12;
      const LEFT_ELBOW = 13, RIGHT_ELBOW = 14;
      const LEFT_WRIST = 15, RIGHT_WRIST = 16;
      const LEFT_HIP = 23, RIGHT_HIP = 24;
      const LEFT_KNEE = 25, RIGHT_KNEE = 26;
      const LEFT_ANKLE = 27, RIGHT_ANKLE = 28;

      const lShoulder = landmarks[LEFT_SHOULDER];
      const rShoulder = landmarks[RIGHT_SHOULDER];
      const lHip = landmarks[LEFT_HIP];
      const rHip = landmarks[RIGHT_HIP];
      const lKnee = landmarks[LEFT_KNEE];
      const rKnee = landmarks[RIGHT_KNEE];
      const lAnkle = landmarks[LEFT_ANKLE];
      const rAnkle = landmarks[RIGHT_ANKLE];

      if (exerciseId === 'squat') {
        const leftKneeAngle = calculateAngle(lHip, lKnee, lAnkle);
        const rightKneeAngle = calculateAngle(rHip, rKnee, rAnkle);
        const avgKneeAngle = (leftKneeAngle + rightKneeAngle) / 2;
        
        // Štetje ponovitev
        const state = repStateRef.current;
        if (avgKneeAngle < 100 && state.phase === 'up') {
          state.phase = 'down';
        } else if (avgKneeAngle > 160 && state.phase === 'down') {
          state.phase = 'up';
          state.count += 1;
          setRepCount(state.count);
        }
        state.lastAngle = avgKneeAngle;

        // Globina
        if (state.phase === 'down') {
          if (avgKneeAngle > 100) {
            issues.push({ type: 'warning', text: 'Premajhna globina - spusti se nižje' });
          } else if (avgKneeAngle < 70) {
            goodPoints.push('✓ Odlična globina');
          } else {
            goodPoints.push('✓ Dobra globina');
          }
        }
        
        // Kolena navznoter
        if (lKnee && rKnee && lAnkle && rAnkle) {
          const kneeDist = Math.abs(lKnee.x - rKnee.x);
          const ankleDist = Math.abs(lAnkle.x - rAnkle.x);
          if (kneeDist < ankleDist * 0.85) {
            issues.push({ type: 'error', text: 'Kolena padajo navznoter (valgus)' });
          } else {
            goodPoints.push('✓ Kolena v liniji');
          }
        }

        // Naklon trupa
        if (lShoulder && lHip) {
          const torsoAngle = Math.abs(Math.atan2(lShoulder.x - lHip.x, lShoulder.y - lHip.y) * 180 / Math.PI);
          if (torsoAngle > 45) {
            issues.push({ type: 'warning', text: 'Trup preveč nagnjen naprej' });
          } else {
            goodPoints.push('✓ Pokončen trup');
          }
        }
      }

      if (exerciseId === 'deadlift') {
        const lElbow = landmarks[LEFT_ELBOW];
        const lShoulderHipKnee = calculateAngle(lShoulder, lHip, lKnee);
        
        const state = repStateRef.current;
        if (lShoulderHipKnee < 110 && state.phase === 'up') {
          state.phase = 'down';
        } else if (lShoulderHipKnee > 160 && state.phase === 'down') {
          state.phase = 'up';
          state.count += 1;
          setRepCount(state.count);
        }

        // Hrbet ravnost
        if (lShoulder && lHip && lKnee) {
          const backAngle = calculateAngle(lShoulder, lHip, lKnee);
          if (state.phase === 'down' && backAngle < 90) {
            issues.push({ type: 'error', text: 'Pazi na ukrivljen hrbet!' });
          } else {
            goodPoints.push('✓ Raven hrbet');
          }
        }
      }

      if (exerciseId === 'bench' || exerciseId === 'pushup') {
        const lElbow = landmarks[LEFT_ELBOW];
        const rElbow = landmarks[RIGHT_ELBOW];
        const lWrist = landmarks[LEFT_WRIST];
        const rWrist = landmarks[RIGHT_WRIST];
        
        if (lShoulder && lElbow && lWrist) {
          const elbowAngle = calculateAngle(lShoulder, lElbow, lWrist);
          
          const state = repStateRef.current;
          if (elbowAngle < 90 && state.phase === 'up') {
            state.phase = 'down';
          } else if (elbowAngle > 160 && state.phase === 'down') {
            state.phase = 'up';
            state.count += 1;
            setRepCount(state.count);
          }
          
          // Komolci preveč razprti (flare)
          if (lShoulder && lElbow) {
            const elbowFlare = Math.abs(lElbow.y - lShoulder.y);
            if (elbowFlare < 0.05 && state.phase === 'down') {
              issues.push({ type: 'warning', text: 'Komolci preveč razprti (flare)' });
            } else if (state.phase === 'down') {
              goodPoints.push('✓ Komolci v liniji');
            }
          }
        }
      }

      if (exerciseId === 'lunge') {
        const lKneeAngle = calculateAngle(lHip, lKnee, lAnkle);
        const rKneeAngle = calculateAngle(rHip, rKnee, rAnkle);
        
        const state = repStateRef.current;
        const minKnee = Math.min(lKneeAngle, rKneeAngle);
        if (minKnee < 100 && state.phase === 'up') {
          state.phase = 'down';
        } else if (minKnee > 160 && state.phase === 'down') {
          state.phase = 'up';
          state.count += 1;
          setRepCount(state.count);
        }
        
        if (state.phase === 'down') {
          if (minKnee > 110) {
            issues.push({ type: 'warning', text: 'Sprednje koleno - poglobi pod 90°' });
          } else {
            goodPoints.push('✓ Dobra globina kolena');
          }
        }
      }

      if (exerciseId === 'ohp') {
        const lElbow = landmarks[LEFT_ELBOW];
        const lWrist = landmarks[LEFT_WRIST];
        
        if (lShoulder && lElbow && lWrist) {
          const elbowAngle = calculateAngle(lShoulder, lElbow, lWrist);
          
          const state = repStateRef.current;
          if (elbowAngle < 100 && state.phase === 'up') {
            state.phase = 'down';
          } else if (elbowAngle > 160 && state.phase === 'down') {
            state.phase = 'up';
            state.count += 1;
            setRepCount(state.count);
          }
        }

        // Pretirano izlokavanje ledvenega dela
        if (lShoulder && lHip && lKnee) {
          const torsoLean = Math.abs(lShoulder.x - lHip.x);
          if (torsoLean > 0.1) {
            issues.push({ type: 'warning', text: 'Preveč nagnjen nazaj (ledveni del)' });
          } else {
            goodPoints.push('✓ Trup v liniji');
          }
        }
      }

      return { issues, goodPoints };
    };

    // Risanje okostja na canvas
    const drawPose = (landmarks, ctx, width, height) => {
      ctx.clearRect(0, 0, width, height);
      
      // Povezave med točkami (okostje)
      const connections = [
        [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // roke
        [11, 23], [12, 24], [23, 24], // trup
        [23, 25], [25, 27], [24, 26], [26, 28], // noge
      ];
      
      // Riši povezave
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 4;
      connections.forEach(([a, b]) => {
        const pa = landmarks[a];
        const pb = landmarks[b];
        if (pa && pb && pa.visibility > 0.5 && pb.visibility > 0.5) {
          ctx.beginPath();
          ctx.moveTo(pa.x * width, pa.y * height);
          ctx.lineTo(pb.x * width, pb.y * height);
          ctx.stroke();
        }
      });

      // Riši točke
      landmarks.forEach((landmark, idx) => {
        if (landmark.visibility > 0.5 && idx >= 11) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(landmark.x * width, landmark.y * height, 6, 0, 2 * Math.PI);
          ctx.fill();
          ctx.strokeStyle = 'white';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
    };

    // Glavna analitična zanka
    const detectFrame = async () => {
      if (!poseLandmarkerRef.current || !videoRef.current || !canvasRef.current) return;
      
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      if (video.readyState < 2) {
        animationFrameRef.current = requestAnimationFrame(detectFrame);
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      try {
        const results = await poseLandmarkerRef.current.detectForVideo(video, performance.now());
        
        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0];
          const ctx = canvas.getContext('2d');
          drawPose(landmarks, ctx, canvas.width, canvas.height);
          
          if (selectedFormExercise) {
            const analysis = analyzeExercise(landmarks, selectedFormExercise.id);
            setFeedback([...analysis.issues, ...analysis.goodPoints.map(g => ({ type: 'good', text: g }))]);
          }
        }
      } catch (e) {
        console.error('Detection error:', e);
      }
      
      animationFrameRef.current = requestAnimationFrame(detectFrame);
    };

    // Naloži MediaPipe in zaženi kamero
    const startFormCheck = async (exercise) => {
      setSelectedFormExercise(exercise);
      setIsLoading(true);
      setError(null);
      setRepCount(0);
      repStateRef.current = { phase: 'up', count: 0, lastAngle: 0 };

      try {
        // 1. Najprej preveri dostop do kamere
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Tvoj brskalnik ne podpira dostopa do kamere. Poskusi v Safari ali Chrome.');
        }

        // 2. Zaženi kamero PRVA (preden naložimo MediaPipe)
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { 
              facingMode: 'user', 
              width: { ideal: 640 }, 
              height: { ideal: 480 } 
            },
            audio: false
          });
        } catch (camErr) {
          if (camErr.name === 'NotAllowedError') {
            throw new Error('Dostop do kamere je zavrnjen. Pojdi v nastavitve brskalnika in dovoli kamero za to stran.');
          } else if (camErr.name === 'NotFoundError') {
            throw new Error('Kamera ni najdena. Preveri, da je telefon priklopljen in delujoč.');
          } else if (camErr.name === 'NotReadableError') {
            throw new Error('Kamero že uporablja druga aplikacija. Zapri ostale aplikacije.');
          } else {
            throw new Error('Napaka kamere: ' + camErr.message);
          }
        }

        // 3. Pripni stream na video element
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await new Promise((resolve) => {
            videoRef.current.onloadedmetadata = () => {
              videoRef.current.play();
              resolve();
            };
          });
        }

        // 4. Počakaj, da se MediaPipe naloži (če še ni)
        if (!window.MediaPipeVision) {
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('MediaPipe AI model se ni mogel naložiti v 15 sekundah. Preveri internet povezavo.'));
            }, 15000);
            
            if (window.MediaPipeVision) {
              clearTimeout(timeout);
              resolve();
            } else {
              window.addEventListener('mediapipe-loaded', () => {
                clearTimeout(timeout);
                resolve();
              }, { once: true });
            }
          });
        }

        // 5. Inicializiraj PoseLandmarker
        const { PoseLandmarker, FilesetResolver } = window.MediaPipeVision;
        
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.9/wasm"
        );
        
        const landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numPoses: 1
        });
        
        poseLandmarkerRef.current = landmarker;
        setIsLoading(false);
        setIsActive(true);
        detectFrame();
        
      } catch (e) {
        console.error('Form Check error:', e);
        setError(e.message || 'Neznana napaka. Poskusi znova.');
        setIsLoading(false);
        // Zapri kamero če je bila odprta
        if (videoRef.current && videoRef.current.srcObject) {
          videoRef.current.srcObject.getTracks().forEach(t => t.stop());
          videoRef.current.srcObject = null;
        }
      }
    };

    const stopFormCheck = () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      if (poseLandmarkerRef.current) {
        poseLandmarkerRef.current.close();
        poseLandmarkerRef.current = null;
      }
      setIsActive(false);
      setSelectedFormExercise(null);
      setFeedback([]);
      setRepCount(0);
    };

    useEffect(() => {
      return () => {
        stopFormCheck();
      };
    }, []);

    // Brez izbrane vaje - prikaži izbiro
    if (!selectedFormExercise) {
      return (
        <div className="space-y-5 pb-20">
          <div className="bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-600 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="px-3 py-1 bg-yellow-400 text-gray-900 rounded-full text-xs font-black tracking-wider">
                  ✨ AI POWERED
                </div>
                <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold">
                  BETA
                </div>
              </div>
              <Camera className="w-10 h-10 mb-3" />
              <h1 className="text-3xl font-black mb-2">Form Check AI</h1>
              <p className="text-white/90 text-sm">
                AI analizira tvojo izvedbo vaje v realnem času in ti pove, kaj delaš narobe
              </p>
            </div>
          </div>

          {/* Kako deluje */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-black text-gray-900 mb-3 flex items-center gap-2">
              <Info className="w-5 h-5 text-indigo-500" /> Kako deluje?
            </h3>
            <div className="space-y-2.5 text-sm text-gray-700">
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">1</div>
                <p>Izberi vajo, ki jo želiš preveriti</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">2</div>
                <p>Postavi telefon ~2-3 metre od sebe (stranski pogled za počep, sprednji za bench)</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">3</div>
                <p>AI bo prepoznal tvojo pozo in v realnem času analiziral tehniko</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">4</div>
                <p>Dobiš takojšnji feedback o napakah + štetje ponovitev</p>
              </div>
            </div>
          </div>

          {/* Tehnična info */}
          <div className="bg-emerald-50 rounded-2xl p-4 border-l-4 border-emerald-500">
            <p className="text-xs text-emerald-900 leading-relaxed">
              <span className="font-black">🔒 Zasebnost:</span> Vse poteka na tvojem telefonu. AI model se izvaja lokalno, video se NIKOLI ne pošilja na strežnik.
            </p>
          </div>

          {/* Izbira vaje */}
          <div>
            <h2 className="text-xl font-black text-gray-900 mb-3">Izberi vajo za analizo</h2>
            <div className="grid grid-cols-2 gap-3">
              {formExercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => startFormCheck(ex)}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:border-violet-400 hover:shadow-md transition-all text-left active:scale-95"
                >
                  <div className="text-3xl mb-2">{ex.icon}</div>
                  <h3 className="font-black text-gray-900 mb-1">{ex.name}</h3>
                  <p className="text-xs text-gray-500 leading-snug">{ex.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Opomba */}
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200">
            <div className="flex gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <span className="font-black">Opomba:</span> AI Form Check je v BETA verziji. Daje koristne smernice, ampak ne zamenjuje pravega trenerja. Za resne tehnične popravke obišči trenerja v živo.
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Aktivna analiza
    return (
      <div className="pb-20">
        <button
          onClick={stopFormCheck}
          className="flex items-center gap-2 mb-4 text-gray-600 font-semibold"
        >
          <ArrowLeft className="w-5 h-5" /> Nazaj
        </button>

        <div className="bg-gradient-to-br from-violet-600 to-fuchsia-700 rounded-2xl p-4 text-white mb-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold opacity-90">ANALIZIRAM</div>
              <h2 className="text-xl font-black">{selectedFormExercise.icon} {selectedFormExercise.name}</h2>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold opacity-90">PONOVITVE</div>
              <div className="text-3xl font-black">{repCount}</div>
            </div>
          </div>
        </div>

        {/* Video + canvas */}
        <div className="relative bg-black rounded-2xl overflow-hidden mb-4 aspect-[3/4]">
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10 text-white">
              <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin mb-4"></div>
              <p className="font-bold">Nalagam AI model...</p>
              <p className="text-xs text-white/70 mt-2">Prvi zagon traja 5-10 sekund</p>
            </div>
          )}
          
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-10 text-white p-6">
              <AlertCircle className="w-12 h-12 text-red-400 mb-3" />
              <p className="text-center text-sm">{error}</p>
              <button
                onClick={stopFormCheck}
                className="mt-4 px-4 py-2 bg-white text-gray-900 rounded-xl font-bold text-sm"
              >
                Nazaj
              </button>
            </div>
          )}
          
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            muted
            style={{ transform: 'scaleX(-1)' }}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full"
            style={{ transform: 'scaleX(-1)' }}
          />
          
          {isActive && (
            <div className="absolute top-3 left-3 bg-red-500 text-white text-xs font-black px-3 py-1.5 rounded-full flex items-center gap-1.5">
              <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
              UŽIVO
            </div>
          )}
        </div>

        {/* Feedback */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-black text-gray-900 mb-3 flex items-center gap-2">
            <Brain className="w-5 h-5 text-indigo-500" /> AI Analiza
          </h3>
          {feedback.length === 0 && isActive && (
            <p className="text-sm text-gray-500 text-center py-4">Začni z vajo, AI analizira tehniko...</p>
          )}
          <div className="space-y-2">
            {feedback.map((item, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2 p-3 rounded-xl text-sm ${
                  item.type === 'error' ? 'bg-red-50 text-red-900 border-l-4 border-red-400' :
                  item.type === 'warning' ? 'bg-amber-50 text-amber-900 border-l-4 border-amber-400' :
                  'bg-emerald-50 text-emerald-900 border-l-4 border-emerald-400'
                }`}
              >
                {item.type === 'error' && <X className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                {item.type === 'warning' && <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                {item.type === 'good' && <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                <span className="font-medium">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Reset gumb */}
        <button
          onClick={() => {
            repStateRef.current = { phase: 'up', count: 0, lastAngle: 0 };
            setRepCount(0);
          }}
          className="mt-4 w-full p-3 bg-gray-900 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> Resetiraj števec
        </button>
      </div>
    );
  };

  const ProgressPage = () => {
    // Računaj realne statistike iz workoutHistory
    const totalWorkouts = new Set(workoutHistory.map(h => h.sessionId)).size;
    const totalSets = workoutHistory.length;
    const totalVolume = workoutHistory.reduce((sum, h) => sum + (h.weight * h.reps), 0);
    
    // Personal records (1RM po Brzycki formuli)
    const calculate1RM = (weight, reps) => weight * (36 / (37 - reps));
    
    const personalRecords = {};
    workoutHistory.forEach(entry => {
      if (!entry.weight || !entry.reps) return;
      const oneRM = calculate1RM(entry.weight, entry.reps);
      if (!personalRecords[entry.exerciseId] || personalRecords[entry.exerciseId].oneRM < oneRM) {
        personalRecords[entry.exerciseId] = {
          name: entry.exerciseName,
          weight: entry.weight,
          reps: entry.reps,
          oneRM: Math.round(oneRM),
          date: entry.date
        };
      }
    });
    
    // Streak izračun (zaporedni dnevi)
    const calcStreak = () => {
      if (workoutHistory.length === 0) return 0;
      const dates = [...new Set(workoutHistory.map(h => h.date))].sort().reverse();
      let streak = 0;
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      
      if (dates[0] !== today && dates[0] !== yesterday) return 0;
      
      let prevDate = new Date(dates[0]);
      streak = 1;
      for (let i = 1; i < dates.length; i++) {
        const curDate = new Date(dates[i]);
        const diff = (prevDate - curDate) / 86400000;
        if (diff === 1) {
          streak++;
          prevDate = curDate;
        } else break;
      }
      return streak;
    };
    
    const streak = calcStreak();
    
    // Zadnji treningi
    const recentSessions = [...new Set(workoutHistory.map(h => h.sessionId))]
      .sort((a, b) => b - a)
      .slice(0, 5)
      .map(sessionId => {
        const entries = workoutHistory.filter(h => h.sessionId === sessionId);
        const totalVol = entries.reduce((sum, e) => sum + (e.weight * e.reps), 0);
        return {
          sessionId,
          date: entries[0].date,
          programName: entries[0].programName,
          dayName: entries[0].dayName,
          totalSets: entries.length,
          totalVolume: Math.round(totalVol)
        };
      });
    
    return (
      <div className="space-y-5 pb-20">
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-6 text-white shadow-xl">
          <TrendingUp className="w-10 h-10 mb-3" />
          <h1 className="text-3xl font-black mb-2">Tvoj napredek</h1>
          <p className="text-white/90 text-sm">
            {totalWorkouts > 0 
              ? `${totalWorkouts} treningov, ${totalSets} serij` 
              : 'Začni svoj prvi trening!'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl p-5 text-white shadow-md">
            <Award className="w-7 h-7 mb-3 opacity-80" />
            <div className="text-3xl font-black">{streak}</div>
            <div className="text-sm font-medium opacity-90">Dni v vrsti 🔥</div>
          </div>
          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-5 text-white shadow-md">
            <Dumbbell className="w-7 h-7 mb-3 opacity-80" />
            <div className="text-3xl font-black">{totalWorkouts}</div>
            <div className="text-sm font-medium opacity-90">Treningov</div>
          </div>
          <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl p-5 text-white shadow-md">
            <BarChart3 className="w-7 h-7 mb-3 opacity-80" />
            <div className="text-3xl font-black">{Math.round(totalVolume).toLocaleString()}</div>
            <div className="text-sm font-medium opacity-90">kg dvignjeno</div>
          </div>
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-5 text-white shadow-md">
            <Target className="w-7 h-7 mb-3 opacity-80" />
            <div className="text-3xl font-black">{totalSets}</div>
            <div className="text-sm font-medium opacity-90">Serij skupaj</div>
          </div>
        </div>

        {/* Osebni rekordi - resnični */}
        {Object.keys(personalRecords).length > 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-black text-gray-900 mb-4 flex items-center gap-2">
              <Award className="w-5 h-5 text-yellow-500" /> Osebni rekordi
            </h3>
            <div className="space-y-2">
              {Object.entries(personalRecords)
                .sort((a, b) => b[1].oneRM - a[1].oneRM)
                .slice(0, 8)
                .map(([id, pr]) => (
                <div key={id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-gray-900 text-sm truncate">{pr.name}</div>
                    <div className="text-xs text-gray-500">{pr.weight} kg × {pr.reps}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-500">~1RM</div>
                    <div className="font-black text-orange-600">{pr.oneRM} kg</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Zadnji treningi */}
        {recentSessions.length > 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-black text-gray-900 mb-4 flex items-center gap-2">
              <History className="w-5 h-5 text-blue-500" /> Zadnji treningi
            </h3>
            <div className="space-y-2">
              {recentSessions.map((session) => (
                <div key={session.sessionId} className="p-3 bg-gray-50 rounded-xl">
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-gray-900 text-sm truncate">{session.dayName}</div>
                      <div className="text-xs text-gray-500 truncate">{session.programName}</div>
                    </div>
                    <div className="text-xs font-bold text-gray-400 ml-2 whitespace-nowrap">
                      {new Date(session.date).toLocaleDateString('sl-SI', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                  <div className="flex gap-3 text-xs text-gray-600 mt-1">
                    <span>📊 {session.totalSets} serij</span>
                    <span>🏋️ {session.totalVolume.toLocaleString()} kg</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Empty state */}
        {totalWorkouts === 0 && (
          <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-6 text-center border-2 border-dashed border-orange-200">
            <div className="text-5xl mb-3">💪</div>
            <h3 className="font-black text-gray-900 mb-2">Še nimaš treningov</h3>
            <p className="text-sm text-gray-600 mb-4">
              Začni svoj prvi trening in tvoj napredek se bo avtomatsko shranjeval tukaj.
            </p>
            <button
              onClick={() => setActiveTab('home')}
              className="inline-flex items-center gap-2 bg-orange-500 text-white rounded-xl px-5 py-2.5 font-bold text-sm"
            >
              <Play className="w-4 h-4 fill-white" /> Začni trening
            </button>
          </div>
        )}
        
        {/* 🏆 Achievement-i */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-black text-gray-900 mb-4 flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-500" /> Dosežki ({checkAchievements().filter(a => a.unlocked).length}/{checkAchievements().length})
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {checkAchievements().map((ach) => (
              <div
                key={ach.id}
                className={`p-3 rounded-xl border-2 transition-all ${
                  ach.unlocked
                    ? 'bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-300'
                    : 'bg-gray-50 border-gray-200 opacity-60'
                }`}
              >
                <div className="text-3xl mb-2">{ach.unlocked ? ach.icon : '🔒'}</div>
                <div className="font-black text-sm text-gray-900 mb-0.5">{ach.title}</div>
                <div className="text-[10px] text-gray-500 mb-2">{ach.desc}</div>
                {!ach.unlocked && (
                  <>
                    <div className="text-[10px] font-bold text-gray-600 mb-1">
                      {ach.progress.toLocaleString()}/{ach.max.toLocaleString()}
                    </div>
                    <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full transition-all"
                        style={{ width: `${(ach.progress / ach.max) * 100}%` }}
                      />
                    </div>
                  </>
                )}
                {ach.unlocked && (
                  <div className="text-[10px] font-black text-yellow-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> ODKLENJENO
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 📅 Koledar treningov */}
        {totalWorkouts > 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 className="font-black text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-500" /> Koledar treningov
            </h3>
            {(() => {
              const workoutDays = getWorkoutDays();
              const today = new Date();
              const year = today.getFullYear();
              const month = today.getMonth();
              const firstDay = new Date(year, month, 1);
              const lastDay = new Date(year, month + 1, 0);
              const startWeekday = (firstDay.getDay() + 6) % 7; // Pon = 0
              const daysInMonth = lastDay.getDate();
              const monthName = today.toLocaleString('sl-SI', { month: 'long', year: 'numeric' });
              
              const days = [];
              for (let i = 0; i < startWeekday; i++) days.push(null);
              for (let d = 1; d <= daysInMonth; d++) {
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                days.push({
                  day: d,
                  dateStr,
                  isWorkout: workoutDays.has(dateStr),
                  isToday: d === today.getDate()
                });
              }
              
              return (
                <>
                  <div className="text-center mb-3">
                    <span className="font-bold text-gray-700 capitalize">{monthName}</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {['P', 'T', 'S', 'Č', 'P', 'S', 'N'].map((d, i) => (
                      <div key={i} className="text-center text-[10px] font-black text-gray-400 py-1">{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {days.map((d, i) => (
                      <div
                        key={i}
                        className={`aspect-square rounded-lg flex items-center justify-center text-xs font-bold ${
                          !d ? '' :
                          d.isWorkout ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-sm' :
                          d.isToday ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-500' :
                          'bg-gray-50 text-gray-400'
                        }`}
                      >
                        {d?.day}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-gradient-to-br from-orange-500 to-red-500"></div>
                      <span>Trening</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-blue-100 ring-1 ring-blue-500"></div>
                      <span>Danes</span>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}
        
        {/* Streak motivacija (Duolingo style) */}
        {streak > 0 && (
          <div className="bg-gradient-to-br from-orange-500 via-red-500 to-pink-500 rounded-2xl p-5 text-white shadow-lg relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-yellow-300/20 rounded-full blur-2xl"></div>
            <div className="relative">
              <div className="flex items-center gap-3 mb-3">
                <div className="text-5xl">🔥</div>
                <div>
                  <div className="text-4xl font-black">{streak}</div>
                  <div className="text-sm font-bold opacity-90">DNI ZAPOREDOMA</div>
                </div>
              </div>
              <p className="text-sm opacity-95 leading-relaxed">
                {streak < 3 ? 'Odlično! Nadaljuj z vztrajnostjo. Vsak dan šteje!' :
                 streak < 7 ? '🚀 Niz raste! Ne prekini ga zdaj.' :
                 streak < 30 ? '💎 Neverjetno! Si v top 1% uporabnikov.' :
                 '👑 LEGENDA! Ti si pravi mojster discipline.'}
              </p>
            </div>
          </div>
        )}

        {/* Reset (samo če obstajajo podatki) */}
        {totalWorkouts > 0 && (
          <button
            onClick={() => {
              if (confirm('Izbrišem VSE podatke o treningih? Tega ne moreš razveljaviti.')) {
                setWorkoutHistory([]);
                setCompletedWorkouts({});
                localStorage.removeItem('fitscience_history');
                localStorage.removeItem('fitscience_completed');
              }
            }}
            className="w-full p-3 text-red-600 font-bold text-sm flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" /> Izbriši vse podatke
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div className="max-w-md mx-auto px-4 pt-6">
        {activeTab === 'home' && <HomePage />}
        {activeTab === 'program' && selectedProgram && <ProgramPage />}
        {activeTab === 'workout' && activeWorkout && <WorkoutModePage />}
        {activeTab === 'coach' && <AICoachPage />}
        {activeTab === 'aiassistant' && <AIAssistantPage />}
        {activeTab === 'aichat' && <AIChatPage />}
        {activeTab === 'science' && <SciencePage />}
        {activeTab === 'formcheck' && <FormCheckPage />}
        {activeTab === 'progress' && <ProgressPage />}
      </div>

      {selectedExercise && <ExerciseModal />}

      {/* 🔄 Swap Modal - zamenjava vaje */}
      {swapModalContext && (() => {
        const ctx = swapModalContext;
        const alternatives = exerciseAlternatives[ctx.currentDisplayedId] || [];
        const currentSwapKey = `${ctx.programId}-${ctx.dayIdx}-${ctx.exerciseIdx}`;
        const isCurrentlySwapped = !!exerciseSwaps[currentSwapKey];
        const currentExercise = exerciseDatabase[ctx.currentDisplayedId];
        const originalExercise = exerciseDatabase[ctx.originalExercise.id];
        
        return (
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={() => setSwapModalContext(null)}
          >
            <div 
              className="bg-white w-full md:max-w-lg md:rounded-3xl rounded-t-3xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="relative bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 px-6 pt-6 pb-8 text-white overflow-hidden">
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                <button
                  onClick={() => setSwapModalContext(null)}
                  className="absolute top-4 right-4 w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
                <div className="relative">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold tracking-wider">
                      🔄 ZAMENJAJ VAJO
                    </div>
                  </div>
                  <h2 className="text-2xl font-black leading-tight mb-1">{currentExercise?.name}</h2>
                  <p className="text-white/80 text-sm">Izberi alternativo z istim učinkom</p>
                </div>
              </div>
              
              {/* Trenutna vaja */}
              <div className="p-5 -mt-4">
                <div className="bg-white border-2 border-violet-300 rounded-2xl p-4 shadow-md mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="w-4 h-4 text-violet-600" />
                    <span className="text-xs font-black text-violet-600 uppercase">Trenutno aktivna</span>
                  </div>
                  <div className="font-black text-gray-900">{currentExercise?.name}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {currentExercise?.muscleGroups?.slice(0, 3).join(' • ')}
                  </div>
                </div>
                
                {/* Reset gumb (če je zamenjano) */}
                {isCurrentlySwapped && (
                  <button
                    onClick={() => resetSwap(ctx.programId, ctx.dayIdx, ctx.exerciseIdx)}
                    className="w-full mb-4 p-3 bg-orange-50 hover:bg-orange-100 border-2 border-orange-200 rounded-xl text-orange-700 font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Vrni originalno vajo: {originalExercise?.name}
                  </button>
                )}
                
                {/* Alternative */}
                <div className="mb-3">
                  <h3 className="font-black text-gray-900 mb-1">Alternative</h3>
                  <p className="text-xs text-gray-500">Izberi vajo, ki ti najbolj ustreza</p>
                </div>
                
                <div className="space-y-2">
                  {alternatives.map((alt) => {
                    const altExercise = exerciseDatabase[alt.id];
                    if (!altExercise) return null;
                    
                    return (
                      <button
                        key={alt.id}
                        onClick={() => applySwap(ctx.programId, ctx.dayIdx, ctx.exerciseIdx, alt.id)}
                        className="w-full bg-white hover:bg-violet-50 border-2 border-gray-200 hover:border-violet-400 rounded-xl p-4 text-left transition-all active:scale-98"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-violet-100 to-fuchsia-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <RotateCcw className="w-5 h-5 text-violet-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-black text-gray-900 mb-0.5">{altExercise.name}</div>
                            <div className="text-xs text-violet-600 font-bold mb-1">↳ {alt.reason}</div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {altExercise.muscleGroups?.slice(0, 3).map((m, i) => (
                                <span key={i} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                                  {m}
                                </span>
                              ))}
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                        </div>
                      </button>
                    );
                  })}
                </div>
                
                {/* Info */}
                <div className="mt-4 bg-blue-50 rounded-xl p-3 border-l-4 border-blue-500">
                  <p className="text-xs text-blue-900 leading-relaxed">
                    <span className="font-black">💡 Nasvet:</span> Zamenjana vaja ohrani iste serije, ponovitve in počitek. Sprememba se shrani, dokler je ne razveljaviš.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Why Mode - Razlaga modal */}
      {whyExplanation && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setWhyExplanation(null)}
        >
          <div 
            className="bg-white w-full md:max-w-md md:rounded-3xl rounded-t-3xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-600 px-6 pt-8 pb-12 text-white overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
              <button
                onClick={() => setWhyExplanation(null)}
                className="absolute top-4 right-4 w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
              <div className="relative">
                <div className="flex items-center gap-2 mb-3">
                  <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold tracking-wider">
                    🧠 WHY MODE
                  </div>
                </div>
                <h2 className="text-2xl font-black leading-tight mb-2">{whyExplanation.title}</h2>
                <p className="text-white/80 text-sm">{whyExplanation.author}</p>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 -mt-8">
              {/* Glavna razlaga */}
              <div className="bg-white rounded-2xl shadow-lg p-5 mb-4 border border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                    <Brain className="w-4 h-4 text-indigo-600" />
                  </div>
                  <h3 className="font-black text-gray-900 text-sm">Razlaga</h3>
                </div>
                <p className="text-gray-700 leading-relaxed text-sm">
                  {whyExplanation.content}
                </p>
              </div>

              {/* Znanstvena referenca */}
              {whyExplanation.research && (
                <div className="bg-emerald-50 rounded-2xl p-4 border-l-4 border-emerald-500 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    <h4 className="font-black text-emerald-900 text-xs uppercase tracking-wider">Znanstvena podlaga</h4>
                  </div>
                  <p className="text-xs text-emerald-900 leading-relaxed italic">
                    {whyExplanation.research}
                  </p>
                </div>
              )}

              {/* Akcijski gumb */}
              <button
                onClick={() => setWhyExplanation(null)}
                className="w-full p-3 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-gray-800 transition-colors"
              >
                Razumem 👍
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Spodnja navigacija */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-gray-200 z-40">
        <div className="max-w-md mx-auto px-4 py-2">
          <div className="flex justify-around">
            {[
              { id: 'home', icon: Dumbbell, label: 'Domov' },
              { id: 'aiassistant', icon: Sparkles, label: 'AI Pomočnik', highlight: true },
              { id: 'coach', icon: Brain, label: 'Coach' },
              { id: 'progress', icon: TrendingUp, label: 'Napredek' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSelectedProgram(null);
                }}
                className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all min-w-[70px] relative ${
                  activeTab === tab.id ? 'text-orange-500' : 'text-gray-400'
                }`}
              >
                {tab.highlight && (
                  <div className="absolute -top-1 right-1 w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                )}
                <tab.icon className={`w-6 h-6 ${activeTab === tab.id ? 'scale-110' : ''} transition-transform`} />
                <span className="text-[10px] font-bold">{tab.label}</span>
              </button>
            ))}
          </div>
          
          {/* Aktivni workout banner - vedno na vrhu */}
          {activeWorkout && activeTab !== 'workout' && (
            <button
              onClick={() => setActiveTab('workout')}
              className="absolute -top-12 left-4 right-4 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl p-3 flex items-center justify-between shadow-lg animate-pulse"
            >
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                <span className="font-bold text-sm">Trening v teku</span>
              </div>
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
