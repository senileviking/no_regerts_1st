import { useState, useEffect, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useParams } from "react-router-dom";
import axios from "axios";
import { Sun, Moon, Copy, Share2, Shuffle, Send, CheckCircle, AlertTriangle, Users, ExternalLink, Zap, Volume2, VolumeX } from "lucide-react";
import { Toaster, toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Sound effects using Web Audio API
const useSoundEffects = () => {
  const [audioContext, setAudioContext] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    // Initialize audio context on first user interaction
    const initAudio = () => {
      if (!audioContext) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        setAudioContext(ctx);
      }
      document.removeEventListener('click', initAudio);
    };
    document.addEventListener('click', initAudio);
    return () => document.removeEventListener('click', initAudio);
  }, [audioContext]);

  const playTone = useCallback((frequency, duration, type = 'sine') => {
    if (!audioContext || !soundEnabled) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
  }, [audioContext, soundEnabled]);

  const playRevealSound = useCallback((score) => {
    if (!audioContext || !soundEnabled) return;
    
    // Play dramatic reveal based on score
    if (score > 80) {
      // Catastrophic - descending doom tones
      playTone(400, 0.15, 'sawtooth');
      setTimeout(() => playTone(300, 0.15, 'sawtooth'), 100);
      setTimeout(() => playTone(200, 0.3, 'sawtooth'), 200);
    } else if (score > 60) {
      // Bad - warning tones
      playTone(350, 0.1, 'square');
      setTimeout(() => playTone(300, 0.2, 'square'), 150);
    } else if (score > 40) {
      // Questionable - uncertain wobble
      playTone(300, 0.15, 'triangle');
      setTimeout(() => playTone(320, 0.15, 'triangle'), 100);
    } else if (score > 20) {
      // Mild - slight concern
      playTone(400, 0.1, 'sine');
      setTimeout(() => playTone(380, 0.15, 'sine'), 80);
    } else {
      // Safe - pleasant ding
      playTone(523, 0.1, 'sine');
      setTimeout(() => playTone(659, 0.15, 'sine'), 100);
    }
  }, [audioContext, soundEnabled, playTone]);

  const playClickSound = useCallback(() => {
    if (!audioContext || !soundEnabled) return;
    playTone(800, 0.05, 'square');
  }, [audioContext, soundEnabled, playTone]);

  const playCopySound = useCallback(() => {
    if (!audioContext || !soundEnabled) return;
    playTone(600, 0.08, 'sine');
    setTimeout(() => playTone(800, 0.08, 'sine'), 50);
  }, [audioContext, soundEnabled, playTone]);

  return { soundEnabled, setSoundEnabled, playRevealSound, playClickSound, playCopySound };
};

// Improved clipboard copy function with multiple fallbacks
const copyToClipboard = async (text) => {
  // Try modern clipboard API first
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.log('Clipboard API failed, trying fallback');
    }
  }
  
  // Fallback: Create temporary textarea
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    
    if (successful) return true;
  } catch (err) {
    console.log('execCommand fallback failed');
  }
  
  return false;
};

// Animated Severity badge component
const SeverityBadge = ({ severity, score }) => {
  const getSeverityClass = () => {
    if (score <= 20) return "severity-safe";
    if (score <= 40) return "severity-mild";
    if (score <= 60) return "severity-questionable";
    if (score <= 80) return "severity-bad";
    return "severity-catastrophic animate-pulse";
  };

  return (
    <span 
      data-testid="severity-badge"
      className={`inline-block px-6 py-3 border-4 border-black dark:border-white font-black uppercase text-base md:text-lg transform -rotate-1 shadow-brutal-sm ${getSeverityClass()}`}
    >
      {severity}
    </span>
  );
};

// Enhanced Animated Regret Meter component
const RegretMeter = ({ score, animate }) => {
  const [displayScore, setDisplayScore] = useState(0);
  
  useEffect(() => {
    if (animate) {
      const duration = 1500;
      const steps = 60;
      const increment = score / steps;
      let current = 0;
      const timer = setInterval(() => {
        current += increment;
        if (current >= score) {
          setDisplayScore(score);
          clearInterval(timer);
        } else {
          setDisplayScore(Math.round(current));
        }
      }, duration / steps);
      return () => clearInterval(timer);
    } else {
      setDisplayScore(score);
    }
  }, [score, animate]);

  const getMeterColor = () => {
    if (displayScore <= 20) return "meter-safe";
    if (displayScore <= 40) return "meter-mild";
    if (displayScore <= 60) return "meter-questionable";
    if (displayScore <= 80) return "meter-bad";
    return "meter-catastrophic";
  };

  const getGlowClass = () => {
    if (displayScore > 80) return "meter-glow-catastrophic";
    if (displayScore > 60) return "meter-glow-bad";
    return "";
  };

  return (
    <div className="w-full py-4" data-testid="regret-meter">
      <div className="flex justify-between items-end mb-3">
        <span className="font-bold uppercase text-xs tracking-widest text-muted-foreground">Regret Level</span>
        <div className="text-right">
          <span className={`font-black text-5xl md:text-6xl font-syne leading-none ${displayScore > 70 ? 'text-severity-catastrophic' : ''}`}>
            {displayScore}
          </span>
          <span className="text-2xl text-muted-foreground">/100</span>
        </div>
      </div>
      <div className={`h-6 md:h-8 w-full border-4 border-current relative overflow-hidden ${getGlowClass()}`}>
        <div 
          className={`h-full ${getMeterColor()} transition-all duration-100 ease-out relative`}
          style={{ width: `${displayScore}%` }}
        >
          {displayScore > 50 && (
            <div className="absolute inset-0 meter-stripes opacity-30" />
          )}
        </div>
      </div>
      {/* Meter scale markers */}
      <div className="flex justify-between mt-1 text-xs text-muted-foreground font-mono">
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>
    </div>
  );
};

// Result card component - Enhanced for sharing
const ResultCard = ({ result, onNewDecision, isSharedView = false, playCopySound }) => {
  const [copied, setCopied] = useState(false);
  const [challengeCopied, setChallengeCopied] = useState(false);
  const shouldShake = result.regret_score > 70;
  const shareUrl = `${window.location.origin}/r/${result.id}`;

  const handleCopy = async () => {
    const text = `FUTURE REGERTS REPORT

Decision: "${result.decision}"
Regret Score: ${result.regret_score}/100
Status: ${result.severity}

Future Me says:
"${result.future_message}"

Check your future regrets at: ${shareUrl}`;

    const success = await copyToClipboard(text);
    if (success) {
      if (playCopySound) playCopySound();
      setCopied(true);
      toast.success("Copied to clipboard!", { duration: 3000 });
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Couldn't copy automatically. Try selecting the text manually.");
    }
  };

  const handleWebShare = async () => {
    const shareData = {
      title: 'Future Regerts Report',
      text: `My decision "${result.decision}" scored ${result.regret_score}/100 - ${result.severity}! Future Me says: "${result.future_message.slice(0, 100)}..."`,
      url: shareUrl
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        toast.success("Shared successfully!");
      } catch (err) {
        if (err.name !== 'AbortError') {
          handleShareTwitter();
        }
      }
    } else {
      handleShareTwitter();
    }
  };

  const handleShareTwitter = () => {
    const text = encodeURIComponent(
      `My decision: "${result.decision}"\n\nFuture Me's verdict: ${result.regret_score}/100 - ${result.severity}\n\n"${result.future_message.slice(0, 80)}..."\n\nCheck your regrets:`
    );
    const url = encodeURIComponent(shareUrl);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
  };

  const handleChallengeAFriend = async () => {
    const challengeText = `I just found out my decision scores ${result.regret_score}/100 on the regret meter! Think you can do worse? Test YOUR decision: ${window.location.origin}`;
    
    const success = await copyToClipboard(challengeText);
    if (success) {
      if (playCopySound) playCopySound();
      setChallengeCopied(true);
      toast.success("Challenge link copied! Send it to a friend!", { duration: 3000 });
      setTimeout(() => setChallengeCopied(false), 2000);
    } else {
      toast.error("Couldn't copy automatically. Try selecting and copying the link.");
    }
  };

  const handleCopyLink = async () => {
    const success = await copyToClipboard(shareUrl);
    if (success) {
      if (playCopySound) playCopySound();
      toast.success("Link copied!");
    } else {
      toast.error("Couldn't copy link");
    }
  };

  return (
    <div 
      data-testid="result-card"
      className={`result-card-enhanced animate-slide-up ${shouldShake ? 'shake-it' : ''}`}
    >
      {/* Decorative corner */}
      <div className="absolute top-0 right-0 w-16 h-16 bg-primary" style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }} />
      
      {/* Header */}
      <div className="border-b-4 border-current pb-6 mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Zap className="w-6 h-6 text-primary" />
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Transmission Received</span>
        </div>
        <h2 className="font-syne text-3xl md:text-4xl font-extrabold uppercase tracking-tight">
          Future Regerts Report
        </h2>
      </div>

      {/* Decision reviewed */}
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-3 font-bold">Decision Reviewed</p>
        <div className="bg-muted/50 border-l-4 border-primary p-4 md:p-6">
          <p className="text-xl md:text-2xl font-bold font-syne" data-testid="result-decision">
            "{result.decision}"
          </p>
        </div>
      </div>

      {/* Regret Score - Large and prominent */}
      <div className="mb-8">
        <RegretMeter score={result.regret_score} animate={!isSharedView} />
      </div>

      {/* Severity Badge - Centered */}
      <div className="mb-8 flex justify-center">
        <SeverityBadge severity={result.severity} score={result.regret_score} />
      </div>

      {/* Future Message - Highlighted */}
      <div className="message-box mb-8">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-5 h-5" />
          <p className="text-xs uppercase tracking-widest font-bold">Message from Future You</p>
        </div>
        <p className="text-lg md:text-xl font-mono leading-relaxed" data-testid="future-message">
          "{result.future_message}"
        </p>
      </div>

      {/* Share link - Subtle */}
      <div className="bg-muted/30 border-2 border-dashed border-current/50 p-3 mb-8 flex items-center justify-between gap-2 text-muted-foreground">
        <span className="text-xs font-mono truncate flex-1">{shareUrl}</span>
        <button
          onClick={handleCopyLink}
          className="text-xs font-bold uppercase hover:text-foreground flex items-center gap-1 transition-colors"
          data-testid="copy-link-btn"
        >
          <ExternalLink className="w-3 h-3" />
          Copy
        </button>
      </div>

      {/* Action buttons - Well spaced */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <button 
          onClick={handleCopy}
          data-testid="copy-btn"
          className="share-btn flex items-center justify-center gap-2"
        >
          {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span className="hidden sm:inline">{copied ? "Copied!" : "Copy"}</span>
        </button>
        <button 
          onClick={handleWebShare}
          data-testid="share-btn"
          className="share-btn flex items-center justify-center gap-2"
        >
          <Share2 className="w-4 h-4" />
          <span className="hidden sm:inline">Share</span>
        </button>
        <button 
          onClick={handleChallengeAFriend}
          data-testid="challenge-btn"
          className="share-btn challenge-btn flex items-center justify-center gap-2"
        >
          {challengeCopied ? <CheckCircle className="w-4 h-4" /> : <Users className="w-4 h-4" />}
          <span className="hidden sm:inline">{challengeCopied ? "Copied!" : "Challenge"}</span>
        </button>
      </div>

      {/* Prompt text */}
      <div className="text-center mb-6 py-4 border-t-2 border-dashed border-current/30">
        <p className="text-muted-foreground text-sm font-mono">Think this prediction is wrong?</p>
        <p className="text-primary font-bold text-lg uppercase tracking-wide">Try a worse decision.</p>
      </div>

      {/* Try another - only show if not shared view */}
      {!isSharedView && (
        <div className="flex justify-center">
          <button 
            onClick={onNewDecision}
            data-testid="new-decision-btn"
            className="btn-brutal flex items-center gap-3"
          >
            <Shuffle className="w-5 h-5" />
            Try Another
          </button>
        </div>
      )}

      {/* CTA for shared view */}
      {isSharedView && (
        <div className="flex justify-center">
          <a 
            href="/"
            data-testid="try-yours-btn"
            className="btn-brutal flex items-center gap-3 no-underline"
          >
            <Send className="w-5 h-5" />
            Test YOUR Decision
          </a>
        </div>
      )}
    </div>
  );
};

// Recent Regerts Feed Component - Updated header
const RecentRegertsFeed = () => {
  const [recentRegrets, setRecentRegrets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecent = async () => {
      try {
        const response = await axios.get(`${API}/recent-regrets`);
        setRecentRegrets(response.data);
      } catch (err) {
        console.error("Failed to fetch recent regrets");
      } finally {
        setLoading(false);
      }
    };
    fetchRecent();
    const interval = setInterval(fetchRecent, 30000);
    return () => clearInterval(interval);
  }, []);

  const getMeterColor = (score) => {
    if (score <= 20) return "bg-severity-safe";
    if (score <= 40) return "bg-severity-mild";
    if (score <= 60) return "bg-severity-questionable";
    if (score <= 80) return "bg-severity-bad";
    return "bg-severity-catastrophic";
  };

  const truncateDecision = (decision) => {
    return decision.length > 35 ? decision.slice(0, 35) + "..." : decision;
  };

  if (loading || recentRegrets.length === 0) return null;

  return (
    <div className="mt-16 card-brutal p-6 md:p-8" data-testid="recent-feed">
      {/* New header style */}
      <div className="text-center mb-6">
        <h3 className="font-syne text-3xl md:text-4xl font-extrabold uppercase tracking-tight mb-1">
          No Regerts???
        </h3>
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
          Recent Regerts Feed
        </p>
      </div>
      <div className="space-y-2 max-h-72 overflow-y-auto">
        {recentRegrets.map((regret, index) => (
          <a 
            key={regret.id || index}
            href={`/r/${regret.id}`}
            className="flex items-center justify-between gap-4 border-2 border-current p-3 hover:bg-muted transition-all no-underline group"
            data-testid={`feed-item-${index}`}
          >
            <p className="font-mono text-sm flex-1 truncate group-hover:text-primary transition-colors">
              "{truncateDecision(regret.decision)}"
            </p>
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className={`w-4 h-4 ${getMeterColor(regret.regret_score)} border border-current`} />
              <span className="font-black text-lg w-8 text-right">{regret.regret_score}</span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};

// Regret Leaderboard Component - Hall of Shame
const RegretLeaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const response = await axios.get(`${API}/leaderboard`);
        setLeaderboard(response.data);
      } catch (err) {
        console.error("Failed to fetch leaderboard");
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  const getMeterColor = (score) => {
    if (score <= 20) return "bg-severity-safe";
    if (score <= 40) return "bg-severity-mild";
    if (score <= 60) return "bg-severity-questionable";
    if (score <= 80) return "bg-severity-bad";
    return "bg-severity-catastrophic";
  };

  const truncateDecision = (decision) => {
    return decision.length > 30 ? decision.slice(0, 30) + "..." : decision;
  };

  const getMedal = (index) => {
    if (index === 0) return "🏆";
    if (index === 1) return "🥈";
    if (index === 2) return "🥉";
    return `#${index + 1}`;
  };

  if (loading || leaderboard.length === 0) return null;

  return (
    <div className="mt-8 card-brutal p-6 md:p-8" data-testid="leaderboard">
      <div className="text-center mb-6">
        <h3 className="font-syne text-3xl md:text-4xl font-extrabold uppercase tracking-tight mb-1">
          Hall of Shame
        </h3>
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
          Top 10 Worst Decisions
        </p>
      </div>
      <div className="space-y-2">
        {leaderboard.map((regret, index) => (
          <a 
            key={regret.id || index}
            href={`/r/${regret.id}`}
            className={`flex items-center justify-between gap-3 border-2 border-current p-3 hover:bg-muted transition-all no-underline group ${index < 3 ? 'bg-muted/30' : ''}`}
            data-testid={`leaderboard-item-${index}`}
          >
            <span className="text-xl w-10 text-center flex-shrink-0">{getMedal(index)}</span>
            <p className="font-mono text-sm flex-1 truncate group-hover:text-primary transition-colors">
              "{truncateDecision(regret.decision)}"
            </p>
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className={`w-4 h-4 ${getMeterColor(regret.regret_score)} border border-current`} />
              <span className="font-black text-xl w-10 text-right">{regret.regret_score}</span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};

// Shared Result Page Component
const SharedResultPage = () => {
  const { regretId } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(true);
  const { soundEnabled, setSoundEnabled, playCopySound } = useSoundEffects();

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const response = await axios.get(`${API}/regret/${regretId}`);
        setResult(response.data);
      } catch (err) {
        setError("This regret has been lost to time...");
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [regretId]);

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <div className="noise-overlay" />
      
      {/* Control buttons */}
      <div className="fixed top-4 right-4 z-50 flex gap-2">
        <button 
          onClick={() => setSoundEnabled(!soundEnabled)}
          data-testid="sound-toggle"
          className="theme-toggle"
          aria-label="Toggle sound"
        >
          {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>
        <button 
          onClick={() => setDarkMode(!darkMode)}
          data-testid="theme-toggle"
          className="theme-toggle"
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <Toaster 
        position="top-center" 
        toastOptions={{
          style: {
            border: '4px solid currentColor',
            borderRadius: '0',
            fontFamily: 'Space Mono, monospace',
          }
        }}
      />

      <main className="max-w-2xl mx-auto px-4 py-12 md:py-16 min-h-screen flex flex-col justify-center">
        <header className="text-center mb-10">
          <a href="/" className="no-underline inline-block">
            <h1 
              data-testid="app-title"
              className="font-syne text-4xl md:text-6xl font-extrabold uppercase tracking-tighter mb-3 glitch"
              data-text="Future Regerts"
            >
              Future Regerts
            </h1>
          </a>
          <p className="text-base md:text-lg text-muted-foreground font-mono">
            Someone shared their regret with you
          </p>
        </header>

        {loading ? (
          <div className="card-brutal p-12 flex flex-col items-center justify-center gap-4">
            <div className="loader-large" />
            <span className="font-bold text-lg">Loading regret...</span>
          </div>
        ) : error ? (
          <div className="card-brutal p-12 text-center">
            <p className="text-2xl font-bold mb-6">{error}</p>
            <a href="/" className="btn-brutal inline-flex items-center gap-3 no-underline">
              <Send className="w-5 h-5" />
              Test Your Own Decision
            </a>
          </div>
        ) : result ? (
          <ResultCard result={result} isSharedView={true} playCopySound={playCopySound} />
        ) : null}

        <footer className="mt-10 text-center text-sm text-muted-foreground">
          <p>Powered by questionable life choices and AI</p>
        </footer>
      </main>
    </div>
  );
};

// Main Home Component
const Home = () => {
  const [decision, setDecision] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const { soundEnabled, setSoundEnabled, playRevealSound, playClickSound, playCopySound } = useSoundEffects();

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Play sound when result arrives
  useEffect(() => {
    if (result) {
      // Delay sound slightly for dramatic effect
      setTimeout(() => {
        playRevealSound(result.regret_score);
      }, 500);
    }
  }, [result, playRevealSound]);

  const fetchExample = async () => {
    playClickSound();
    try {
      const response = await axios.get(`${API}/example-decision`);
      setDecision(response.data.decision);
      toast.success("Bad idea loaded!", { duration: 2000 });
    } catch (err) {
      toast.error("Failed to get example");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!decision.trim()) {
      toast.error("Please enter a decision first!");
      return;
    }

    playClickSound();
    setLoading(true);
    setResult(null);

    try {
      const response = await axios.post(`${API}/predict-regret`, {
        decision: decision.trim()
      });
      setResult(response.data);
    } catch (err) {
      console.error(err);
      toast.error("Future communication failed. Try again!");
    } finally {
      setLoading(false);
    }
  };

  const handleNewDecision = () => {
    playClickSound();
    setResult(null);
    setDecision("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <div className="noise-overlay" />

      {/* Control buttons */}
      <div className="fixed top-4 right-4 z-50 flex gap-2">
        <button 
          onClick={() => setSoundEnabled(!soundEnabled)}
          data-testid="sound-toggle"
          className="theme-toggle"
          aria-label="Toggle sound"
        >
          {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>
        <button 
          onClick={() => setDarkMode(!darkMode)}
          data-testid="theme-toggle"
          className="theme-toggle"
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      <Toaster 
        position="top-center" 
        toastOptions={{
          style: {
            border: '4px solid currentColor',
            borderRadius: '0',
            fontFamily: 'Space Mono, monospace',
          }
        }}
      />

      <main className="max-w-2xl mx-auto px-4 py-12 md:py-16">
        <header className="text-center mb-10 md:mb-14">
          <h1 
            data-testid="app-title"
            className="font-syne text-5xl md:text-7xl font-extrabold uppercase tracking-tighter mb-4 glitch"
            data-text="Future Regerts"
          >
            Future Regerts
          </h1>
          <p className="text-base md:text-xl text-muted-foreground font-mono">
            Find out how much you'll regret this decision
          </p>
        </header>

        {result ? (
          <ResultCard result={result} onNewDecision={handleNewDecision} playCopySound={playCopySound} />
        ) : (
          <div className="card-brutal p-6 md:p-10">
            <form onSubmit={handleSubmit}>
              <div className="mb-8">
                <label 
                  htmlFor="decision-input" 
                  className="block text-xs uppercase tracking-widest mb-4 font-bold text-muted-foreground"
                >
                  What are you thinking about doing?
                </label>
                <textarea
                  id="decision-input"
                  data-testid="decision-input"
                  value={decision}
                  onChange={(e) => setDecision(e.target.value)}
                  placeholder="e.g., Texting my ex at 2am..."
                  className="w-full h-36 bg-transparent border-4 border-current text-lg md:text-xl p-5 font-bold focus:ring-0 focus:outline-none focus:bg-primary/10 placeholder:text-muted-foreground/40 transition-all resize-none"
                  maxLength={500}
                  disabled={loading}
                />
                <p className="text-xs text-muted-foreground mt-2 text-right font-mono">
                  {decision.length}/500
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  type="button"
                  onClick={fetchExample}
                  data-testid="random-bad-idea-btn"
                  className="share-btn flex items-center justify-center gap-2 flex-1 py-4"
                  disabled={loading}
                >
                  <Shuffle className="w-5 h-5" />
                  Random Bad Idea
                </button>
                <button
                  type="submit"
                  data-testid="submit-btn"
                  className="btn-brutal flex items-center justify-center gap-3 flex-1"
                  disabled={loading || !decision.trim()}
                >
                  {loading ? (
                    <>
                      <div className="loader" />
                      Consulting Future...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Consult Future Me
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Recent Regerts Feed - only show on home when no result */}
        {!result && <RegretLeaderboard />}
        {!result && <RecentRegertsFeed />}

        <footer className="mt-10 text-center text-sm text-muted-foreground">
          <p>Powered by questionable life choices and AI</p>
        </footer>
      </main>
    </div>
  );
};

// App with Routes
function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/r/:regretId" element={<SharedResultPage />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
