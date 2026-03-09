import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Sun, Moon, Copy, Share2, Shuffle, Send, CheckCircle, AlertTriangle, Users, Clock, ExternalLink } from "lucide-react";
import { Toaster, toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Severity badge component
const SeverityBadge = ({ severity, score }) => {
  const getSeverityClass = () => {
    if (score <= 20) return "severity-safe";
    if (score <= 40) return "severity-mild";
    if (score <= 60) return "severity-questionable";
    if (score <= 80) return "severity-bad";
    return "severity-catastrophic";
  };

  return (
    <span 
      data-testid="severity-badge"
      className={`inline-block px-4 py-2 border-2 border-black dark:border-white font-bold uppercase text-sm transform -rotate-2 ${getSeverityClass()}`}
    >
      {severity}
    </span>
  );
};

// Regret meter component
const RegretMeter = ({ score, animate }) => {
  const getMeterColor = () => {
    if (score <= 20) return "bg-severity-safe";
    if (score <= 40) return "bg-severity-mild";
    if (score <= 60) return "bg-severity-questionable";
    if (score <= 80) return "bg-severity-bad";
    return "bg-severity-catastrophic";
  };

  return (
    <div className="w-full" data-testid="regret-meter">
      <div className="flex justify-between items-center mb-2">
        <span className="font-bold uppercase text-sm tracking-widest">Regret Level</span>
        <span className="font-bold text-2xl font-syne">{score}/100</span>
      </div>
      <div className="h-8 w-full border-4 border-current bg-muted relative overflow-hidden">
        <div 
          className={`h-full ${getMeterColor()} transition-all duration-1000 ease-out ${animate ? 'meter-fill' : ''}`}
          style={{ 
            '--fill-width': `${score}%`,
            width: animate ? undefined : `${score}%` 
          }}
        />
      </div>
    </div>
  );
};

// Result card component
const ResultCard = ({ result, onNewDecision, isSharedView = false }) => {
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

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success("Copied to clipboard!", { duration: 3000 });
        setTimeout(() => setCopied(false), 2000);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setCopied(true);
        toast.success("Copied to clipboard!", { duration: 3000 });
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      toast.error("Failed to copy - try selecting and copying manually");
    }
  };

  // Web Share API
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
          // Fallback to Twitter if share was cancelled
          handleShareTwitter();
        }
      }
    } else {
      // Fallback for browsers without Web Share API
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
    
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(challengeText);
        setChallengeCopied(true);
        toast.success("Challenge link copied! Send it to a friend!", { duration: 3000 });
        setTimeout(() => setChallengeCopied(false), 2000);
      }
    } catch (err) {
      toast.error("Failed to copy challenge");
    }
  };

  return (
    <div 
      data-testid="result-card"
      className={`card-brutal p-6 md:p-8 animate-slide-up ${shouldShake ? 'shake-it' : ''}`}
    >
      {/* Header */}
      <div className="border-b-4 border-current pb-4 mb-6">
        <h2 className="font-syne text-2xl md:text-3xl font-extrabold uppercase tracking-tight">
          Future Regerts Report
        </h2>
        <p className="text-muted-foreground text-sm mt-1 font-mono">
          Transmission received from tomorrow
        </p>
      </div>

      {/* Decision reviewed */}
      <div className="mb-6">
        <p className="text-sm uppercase tracking-widest text-muted-foreground mb-2">Decision Reviewed</p>
        <p className="text-lg md:text-xl font-bold border-l-4 border-primary pl-4" data-testid="result-decision">
          "{result.decision}"
        </p>
      </div>

      {/* Regret Score */}
      <div className="mb-6">
        <RegretMeter score={result.regret_score} animate={!isSharedView} />
      </div>

      {/* Severity */}
      <div className="mb-6 flex justify-center">
        <SeverityBadge severity={result.severity} score={result.regret_score} />
      </div>

      {/* Future Message */}
      <div className="bg-muted border-4 border-current p-4 md:p-6 mb-6">
        <p className="text-sm uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          Message from Future You
        </p>
        <p className="text-base md:text-lg font-mono leading-relaxed" data-testid="future-message">
          "{result.future_message}"
        </p>
      </div>

      {/* Share link */}
      <div className="bg-muted/50 border-2 border-dashed border-current p-3 mb-6 flex items-center justify-between gap-2">
        <span className="text-xs md:text-sm font-mono truncate flex-1">{shareUrl}</span>
        <button
          onClick={() => {
            navigator.clipboard.writeText(shareUrl);
            toast.success("Link copied!");
          }}
          className="text-sm font-bold uppercase hover:underline flex items-center gap-1"
          data-testid="copy-link-btn"
        >
          <ExternalLink className="w-4 h-4" />
          Copy
        </button>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 justify-center">
        <button 
          onClick={handleCopy}
          data-testid="copy-btn"
          className="share-btn flex items-center gap-2"
        >
          {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied!" : "Copy"}
        </button>
        <button 
          onClick={handleWebShare}
          data-testid="share-btn"
          className="share-btn flex items-center gap-2"
        >
          <Share2 className="w-4 h-4" />
          Share
        </button>
        <button 
          onClick={handleChallengeAFriend}
          data-testid="challenge-btn"
          className="share-btn flex items-center gap-2 !bg-secondary !text-secondary-foreground"
        >
          {challengeCopied ? <CheckCircle className="w-4 h-4" /> : <Users className="w-4 h-4" />}
          {challengeCopied ? "Copied!" : "Challenge a Friend"}
        </button>
      </div>

      {/* Try another - only show if not shared view */}
      {!isSharedView && (
        <div className="mt-6 flex justify-center">
          <button 
            onClick={onNewDecision}
            data-testid="new-decision-btn"
            className="btn-brutal flex items-center gap-2"
          >
            <Shuffle className="w-4 h-4" />
            Try Another
          </button>
        </div>
      )}

      {/* CTA for shared view */}
      {isSharedView && (
        <div className="mt-6 flex justify-center">
          <a 
            href="/"
            data-testid="try-yours-btn"
            className="btn-brutal flex items-center gap-2 no-underline"
          >
            <Send className="w-4 h-4" />
            Test YOUR Decision
          </a>
        </div>
      )}
    </div>
  );
};

// Recent Regerts Feed Component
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
    // Refresh every 30 seconds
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
    return decision.length > 40 ? decision.slice(0, 40) + "..." : decision;
  };

  if (loading || recentRegrets.length === 0) return null;

  return (
    <div className="mt-12 card-brutal p-6" data-testid="recent-feed">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5" />
        <h3 className="font-syne text-xl font-bold uppercase">Recent Regerts Feed</h3>
      </div>
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {recentRegrets.map((regret, index) => (
          <a 
            key={regret.id || index}
            href={`/r/${regret.id}`}
            className="block border-2 border-current p-3 hover:bg-muted transition-colors no-underline"
            data-testid={`feed-item-${index}`}
          >
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-sm flex-1 truncate">
                "{truncateDecision(regret.decision)}"
              </p>
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className={`w-3 h-3 ${getMeterColor(regret.regret_score)}`} />
                <span className="font-bold text-sm">{regret.regret_score}</span>
              </div>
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
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(true);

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
      
      <button 
        onClick={() => setDarkMode(!darkMode)}
        data-testid="theme-toggle"
        className="theme-toggle fixed top-4 right-4 z-50"
        aria-label="Toggle theme"
      >
        {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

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

      <main className="max-w-2xl mx-auto px-4 py-12 md:py-20 min-h-screen flex flex-col justify-center">
        <header className="text-center mb-8 md:mb-12">
          <a href="/" className="no-underline">
            <h1 
              data-testid="app-title"
              className="font-syne text-5xl md:text-7xl font-extrabold uppercase tracking-tighter mb-4 glitch"
              data-text="Future Regerts"
            >
              Future Regerts
            </h1>
          </a>
          <p className="text-lg md:text-xl text-muted-foreground font-mono">
            Someone shared their regret with you
          </p>
        </header>

        {loading ? (
          <div className="card-brutal p-8 flex items-center justify-center">
            <div className="loader" />
            <span className="ml-4 font-bold">Loading regret...</span>
          </div>
        ) : error ? (
          <div className="card-brutal p-8 text-center">
            <p className="text-xl font-bold mb-4">{error}</p>
            <a href="/" className="btn-brutal inline-flex items-center gap-2 no-underline">
              <Send className="w-4 h-4" />
              Test Your Own Decision
            </a>
          </div>
        ) : result ? (
          <ResultCard result={result} isSharedView={true} />
        ) : null}

        <footer className="mt-8 text-center text-sm text-muted-foreground">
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

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const fetchExample = async () => {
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
    setResult(null);
    setDecision("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <div className="noise-overlay" />

      <button 
        onClick={() => setDarkMode(!darkMode)}
        data-testid="theme-toggle"
        className="theme-toggle fixed top-4 right-4 z-50"
        aria-label="Toggle theme"
      >
        {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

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

      <main className="max-w-2xl mx-auto px-4 py-12 md:py-20">
        <header className="text-center mb-8 md:mb-12">
          <h1 
            data-testid="app-title"
            className="font-syne text-5xl md:text-7xl font-extrabold uppercase tracking-tighter mb-4 glitch"
            data-text="Future Regerts"
          >
            Future Regerts
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground font-mono">
            Find out how much you'll regret this decision
          </p>
        </header>

        {result ? (
          <ResultCard result={result} onNewDecision={handleNewDecision} />
        ) : (
          <div className="card-brutal p-6 md:p-8">
            <form onSubmit={handleSubmit}>
              <div className="mb-6">
                <label 
                  htmlFor="decision-input" 
                  className="block text-sm uppercase tracking-widest mb-3 font-bold"
                >
                  What are you thinking about doing?
                </label>
                <textarea
                  id="decision-input"
                  data-testid="decision-input"
                  value={decision}
                  onChange={(e) => setDecision(e.target.value)}
                  placeholder="e.g., Texting my ex at 2am..."
                  className="w-full h-32 bg-transparent border-4 border-current text-lg md:text-xl p-4 font-bold focus:ring-0 focus:outline-none focus:bg-primary/10 placeholder:text-muted-foreground/50 transition-all resize-none input-brutal"
                  maxLength={500}
                  disabled={loading}
                />
                <p className="text-sm text-muted-foreground mt-2 text-right">
                  {decision.length}/500
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  type="button"
                  onClick={fetchExample}
                  data-testid="random-bad-idea-btn"
                  className="share-btn flex items-center justify-center gap-2 flex-1"
                  disabled={loading}
                >
                  <Shuffle className="w-4 h-4" />
                  Random Bad Idea
                </button>
                <button
                  type="submit"
                  data-testid="submit-btn"
                  className="btn-brutal flex items-center justify-center gap-2 flex-1"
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
        {!result && <RecentRegertsFeed />}

        <footer className="mt-8 text-center text-sm text-muted-foreground">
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
