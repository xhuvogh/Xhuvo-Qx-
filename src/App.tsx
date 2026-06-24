import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Send, 
  TrendingUp, 
  ShieldAlert, 
  ExternalLink, 
  Trash2, 
  User, 
  Bot, 
  Sparkles, 
  CheckCircle, 
  HelpCircle,
  Clock,
  TrendingDown,
  Info,
  Award,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Share2,
  Copy,
  Check,
  ArrowRight,
  Zap,
  X,
  Menu,
  MessageSquare,
  Globe
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  animate?: boolean;
}

const correctTradingPhonetics = (text: string): string => {
  if (!text) return "";
  let corrected = text;
  
  // Convert "এয়ার ম্যানেজমেন্ট" or similar to "মানি ম্যানেজমেন্ট"
  corrected = corrected.replace(/(এয়ার|এয়ার|আর|এর|আয়ার|আয়ার)\s*(ম্যানেজমেন্ট|মেনেজমেন্ট)/gi, "মানি ম্যানেজমেন্ট");
  
  // Common typo "মেনেজমেন্ট" to "ম্যানেজমেন্ট"
  corrected = corrected.replace(/মেনেজমেন্ট/g, "ম্যানেজমেন্ট");
  
  // "শুনবো" / "শোভা" -> "শুভ" if followed by certain words
  corrected = corrected.replace(/শুনবো\s*(ভাইয়া|ভাই|ট্রেডার|ব্রো|ব্রাদার)/gi, "শুভ $1");
  corrected = corrected.replace(/শোভা\s*(ভাইয়া|ভাই|ট্রেডার|ব্রো|ব্রাদার)/gi, "শুভ $1");
  
  // "কোটেক্স" -> "কটেক্স"
  corrected = corrected.replace(/কোটেক্স/g, "কটেক্স");
  
  return corrected;
};

interface Ticker {
  symbol: string;
  price: number;
  change: number;
  type: "crypto" | "forex" | "commodity";
}

// Global browser SpeechRecognition helper
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

function renderTextWithLinks(content: string) {
  // 1. First, split the content by markdown links [label](url)
  const markdownRegex = /(\[([^\]]+)\]\((https?:\/\/[^\s\)]+)\))/g;
  const parts = [];
  let lastIdx = 0;
  let match;

  while ((match = markdownRegex.exec(content)) !== null) {
    const textBefore = content.substring(lastIdx, match.index);
    if (textBefore) {
      parts.push({ type: 'text', value: textBefore });
    }
    parts.push({ type: 'link', label: match[2], url: match[3] });
    lastIdx = markdownRegex.lastIndex;
  }
  const textAfter = content.substring(lastIdx);
  if (textAfter) {
    parts.push({ type: 'text', value: textAfter });
  }

  // 2. For each part, convert markdown links and telegram handles elegantly
  const finalElements: React.ReactNode[] = [];
  let elementKey = 0;

  parts.forEach((part) => {
    if (part.type === 'link') {
      finalElements.push(
        <a
          key={`md-link-${elementKey++}`}
          href={part.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[#38bdf8] hover:text-[#7dd3fc] font-bold underline decoration-[#38bdf8]/40 hover:decoration-[#7dd3fc] transition-all underline-offset-2 mx-1 cursor-pointer bg-sky-500/5 px-2 py-0.5 rounded-md hover:scale-[1.02] active:scale-[0.98]"
        >
          {part.label}
          <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#38bdf8]" />
        </a>
      );
    } else if (part.type === 'text' && part.value) {
      const subText = part.value;
      const tgRegex = /@([a-zA-Z0-9_]{5,32})/g;
      let subLastIdx = 0;
      let tgMatch;

      while ((tgMatch = tgRegex.exec(subText)) !== null) {
        const textBeforeTg = subText.substring(subLastIdx, tgMatch.index);
        if (textBeforeTg) {
          finalElements.push(<span key={`text-${elementKey++}`}>{textBeforeTg}</span>);
        }

        const username = tgMatch[1];
        finalElements.push(
          <a
            key={`tg-link-${elementKey++}`}
            href={`https://t.me/${username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[#38bdf8] hover:text-[#7dd3fc] font-bold underline decoration-[#38bdf8]/40 hover:decoration-[#7dd3fc] transition-all underline-offset-2 mx-1 cursor-pointer bg-sky-500/5 px-2 py-0.5 rounded-md hover:scale-[1.02] active:scale-[0.98]"
          >
            @{username}
            <ExternalLink className="w-3 h-3 shrink-0 text-[#38bdf8]" />
          </a>
        );
        subLastIdx = tgRegex.lastIndex;
      }

      const textAfterTg = subText.substring(subLastIdx);
      if (textAfterTg) {
        finalElements.push(<span key={`text-${elementKey++}`}>{textAfterTg}</span>);
      }
    }
  });

  return finalElements;
}

function TypewriterText({ text }: { text: string }) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let index = 0;
    setDisplayedText("");
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText((prev) => prev + text.charAt(index));
        index++;
      } else {
        clearInterval(interval);
      }
    }, 6);
    return () => clearInterval(interval);
  }, [text]);

  return <>{renderTextWithLinks(displayedText)}</>;
}

interface ParsedTable {
  headers: string[];
  rows: string[][];
  hasMenezmentHeader: boolean;
}

function parseMarkdownTable(text: string): ParsedTable | null {
  const lines = text.split('\n');
  const tableLines = lines.filter(line => line.trim().startsWith('|') && line.trim().endsWith('|'));
  if (tableLines.length < 3) return null; // Header, separator, and at least 1 row
  
  const headers = tableLines[0]
    .split('|')
    .map(cell => cell.trim())
    .filter((cell, idx, arr) => idx > 0 && idx < arr.length - 1);
    
  const rows: string[][] = [];
  for (let i = 2; i < tableLines.length; i++) {
    const cells = tableLines[i]
      .split('|')
      .map(cell => cell.trim())
      .filter((cell, idx, arr) => idx > 0 && idx < arr.length - 1);
    if (cells.length > 0) {
      rows.push(cells);
    }
  }

  const hasMenezmentHeader = text.includes("XHUVO QUOTEX MENEZMENT") || text.includes("XHUVO QUOTEX MANAGEMENT") || text.includes("XHUVO QUOTEX MENEZMENT");

  return { headers, rows, hasMenezmentHeader };
}

function MessageContentRenderer({ text, animate }: { text: string; animate?: boolean }) {
  const [copied, setCopied] = useState(false);
  const parsedTable = parseMarkdownTable(text);
  
  if (parsedTable) {
    const lines = text.split('\n');
    const introLines = [];
    const outroLines = [];
    let foundTable = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const isTableLine = line.trim().startsWith('|') && line.trim().endsWith('|');
      const isHeaderLine = line.includes("=== XHUVO QUOTEX");
      
      if (isHeaderLine || isTableLine) {
        foundTable = true;
        continue;
      }
      
      if (!foundTable) {
        introLines.push(line);
      } else {
        outroLines.push(line);
      }
    }
    
    const introText = introLines.join('\n').trim();
    const outroText = outroLines.join('\n').trim();

    const handleCopyTableOnly = () => {
      let tableTxt = `=== XHUVO QUOTEX MENEZMENT ===\n\n`;
      tableTxt += `| ${parsedTable.headers.join(' | ')} |\n`;
      tableTxt += `| ${parsedTable.headers.map(() => '---').join(' | ')} |\n`;
      parsedTable.rows.forEach(row => {
        tableTxt += `| ${row.join(' | ')} |\n`;
      });
      navigator.clipboard.writeText(tableTxt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="space-y-4 w-full text-slate-200">
        {introText && (
          <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
            {animate ? <TypewriterText text={introText} /> : introText}
          </p>
        )}
        
        <div className="my-4 bg-gradient-to-b from-[#18191c] to-[#0f1012] border border-amber-500/15 rounded-2xl shadow-xl overflow-hidden w-full max-w-full">
          <div className="px-4 py-3 bg-gradient-to-r from-amber-500/5 to-transparent border-b border-[#2a2b2f] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
              <span className="text-[10px] sm:text-xs font-bold tracking-wider text-amber-400 uppercase font-mono">
                XHUVO QUOTEX MENEZMENT
              </span>
            </div>
            
            <button
              onClick={handleCopyTableOnly}
              className="px-3 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer w-fit"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">COPIED!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>COPY SHEET</span>
                </>
              )}
            </button>
          </div>
          
          <div className="overflow-x-auto overflow-y-auto max-h-[380px] w-full max-w-full touch-pan-x scrollbar-thin scrollbar-track-transparent scrollbar-thumb-purple-500/30 select-text pr-1">
            <table className="w-full text-left text-xs border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-[#1e1f22] text-slate-400 uppercase font-bold tracking-wider border-b border-[#2a2b2f]">
                  {parsedTable.headers.map((h, idx) => (
                    <th key={idx} className="p-3 font-semibold text-center whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2a2b2f]/40 font-mono">
                {parsedTable.rows.map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-amber-500/[0.01] transition-colors odd:bg-[#131416]/50 even:bg-[#18191c]/30">
                    {row.map((cell, cellIdx) => {
                      let textClass = "text-slate-300 text-center p-3";
                      if (cell.includes("দিন") || cell.toLowerCase().includes("day")) {
                        textClass = "text-amber-400 font-extrabold text-center p-3";
                      } else if (cell.includes("$") || cell.match(/\d/)) {
                        if (cellIdx === 2) {
                          textClass = "text-emerald-400 font-bold text-center p-3";
                        } else if (cellIdx === 3) {
                          textClass = "text-rose-400/90 text-center p-3";
                        } else {
                          textClass = "text-slate-100 font-bold text-center p-3";
                        }
                      }
                      return (
                        <td key={cellIdx} className={textClass}>
                          {cell}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
        {outroText && (
          <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans mt-3">
            {animate ? <TypewriterText text={outroText} /> : renderTextWithLinks(outroText)}
          </p>
        )}
      </div>
    );
  }

  return (
    <span className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
      {animate ? <TypewriterText text={text} /> : renderTextWithLinks(text)}
    </span>
  );
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "স্বাগতম প্রিয় ভাইয়া! আমি এক্সহুভো কটেক্স এআই (XHUVO QUOTEX AI)। আমাদের শ্রদ্ধেয় মেন্টর শুভ ভাইয়ের কাছ থেকে আপনি যেটা জানতে চান আমাকে বলুন, আমি আপনাকে সবকিছু জানিয়ে দেবো প্রিয় ট্রেডার! আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // States and refs to track reading full message on request
  const [lastAssistantFullText, setLastAssistantFullText] = useState<string>("");
  const [lastAssistantMessageId, setLastAssistantMessageId] = useState<string>("");
  const [awaitingReadFullResponse, setAwaitingReadFullResponse] = useState<boolean>(false);

  const lastAssistantFullTextRef = useRef("");
  const lastAssistantMessageIdRef = useRef("");
  const awaitingReadFullResponseRef = useRef(false);

  const setAwaitingReadFull = (awaiting: boolean, id: string = "", text: string = "") => {
    setAwaitingReadFullResponse(awaiting);
    awaitingReadFullResponseRef.current = awaiting;
    
    setLastAssistantMessageId(id);
    lastAssistantMessageIdRef.current = id;
    
    setLastAssistantFullText(text);
    lastAssistantFullTextRef.current = text;
  };
  
  // Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Voice Input (Speech to Text) State
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const isListeningRef = useRef(false);

  // Supported Multilingual Speech Configuration
  const [voiceLanguage, setVoiceLanguage] = useState<string>("bn-BD");
  const voiceLanguageRef = useRef("bn-BD");

  const LANGUAGES = [
    { code: "bn-BD", name: "বাংলা (Bengali)", flag: "🇧🇩" },
    { code: "en-US", name: "English (ইংরেজি)", flag: "🇺🇸" },
    { code: "hi-IN", name: "हिंदी (Hindi)", flag: "🇮🇳" }
  ];

  useEffect(() => {
    voiceLanguageRef.current = voiceLanguage;
    if (recognition) {
      recognition.lang = voiceLanguage;
    }
  }, [voiceLanguage, recognition]);

  // Voice output (Text to Speech) State
  const [isSpeaking, setIsSpeaking] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  // Modal State for off-topic redirects
  const [showMentorModal, setShowMentorModal] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [input]);

  // Live Voice Call Mode States
  const [isLiveCallActive, setIsLiveCallActive] = useState(false);
  const [liveCallState, setLiveCallState] = useState<"listening" | "processing" | "speaking">("listening");
  const [liveCallTranscript, setLiveCallTranscript] = useState("");
  const [liveCallAiText, setLiveCallAiText] = useState("");
  const [liveCallMuted, setLiveCallMuted] = useState(false);
  const [showLiveCallTranscript, setShowLiveCallTranscript] = useState(false);
  const liveCallRecognitionRef = useRef<any>(null);
  const liveCallSilenceTimeoutRef = useRef<any>(null);

  // Synchronized refs to prevent stale closure bugs in browser speech callbacks
  const isLiveCallActiveRef = useRef(isLiveCallActive);
  const liveCallMutedRef = useRef(liveCallMuted);
  const liveCallStateRef = useRef(liveCallState);
  const liveCallTranscriptRef = useRef(liveCallTranscript);
  const messagesRef = useRef<Message[]>([]);
  const liveCallRequestIdRef = useRef<number>(0);

  const updateLiveCallState = (state: "listening" | "processing" | "speaking") => {
    setLiveCallState(state);
    liveCallStateRef.current = state;
  };

  useEffect(() => {
    isLiveCallActiveRef.current = isLiveCallActive;
  }, [isLiveCallActive]);

  useEffect(() => {
    liveCallMutedRef.current = liveCallMuted;
  }, [liveCallMuted]);

  useEffect(() => {
    liveCallStateRef.current = liveCallState;
  }, [liveCallState]);

  useEffect(() => {
    liveCallTranscriptRef.current = liveCallTranscript;
  }, [liveCallTranscript]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const [callSessionTranscripts, setCallSessionTranscripts] = useState<{ sender: "user" | "ai"; text: string }[]>([]);
  const callMessagesEndRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Initialize speech recognition
  useEffect(() => {
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = voiceLanguageRef.current;

      rec.onstart = () => {
        setIsListening(true);
        isListeningRef.current = true;
      };

      rec.onresult = (event: any) => {
        const textResult = event.results[0][0].transcript;
        if (textResult) {
          setInput(textResult);
        }
      };

      rec.onerror = (err: any) => {
        console.error("Speech Recognition Error:", err);
        setIsListening(false);
        isListeningRef.current = false;
      };

      rec.onend = () => {
        setIsListening(false);
        isListeningRef.current = false;
      };

      setRecognition(rec);
      setSpeechSupported(true);
    }
  }, []);

  // Auto-scroll the live call transcripts to bottom
  useEffect(() => {
    if (callMessagesEndRef.current) {
      callMessagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [callSessionTranscripts, liveCallTranscript]);

  // Keep voices loaded and refreshed in the browser asynchronously
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const loadVoices = () => {
      window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Auto-scroll chat window to bottom
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  // Audio tone generator
  const playCallTone = (type: "beep" | "end") => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (type === "beep") {
        osc.frequency.setValueAtTime(650, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === "end") {
        osc.frequency.setValueAtTime(320, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      }
    } catch (e) {
      console.warn("AudioContext tone blocked or not supported:", e);
    }
  };

  // Human-friendly text sanitizer for Speech Synthesis
  const cleanTextForSpeech = (rawText: string, forceFull: boolean = false, speakRemainingOnly: boolean = false): string => {
    const lowercaseText = rawText.toLowerCase();
    
    const isManagementText = lowercaseText.includes("management") || 
                             lowercaseText.includes("menezment") || 
                             lowercaseText.includes("ম্যানেজমেন্ট") || 
                             lowercaseText.includes("মেনেজমেন্ট") || 
                             lowercaseText.includes("এয়ার ম্যানেজমেন্ট") || 
                             lowercaseText.includes("এয়ার ম্যানেজমেন্ট");

    // 1. Redirect trigger spoken response
    if (isManagementText) {
      if (rawText.includes("|") || rawText.includes("day") || rawText.includes("দিন") || rawText.includes("sheet") || rawText.includes("শিট")) {
        return "আপনার জন্য শুভ কটেক্স ম্যানেজমেন্ট শিট তৈরি করা হয়েছে। চ্যাট স্ক্রিনে সম্পূর্ণ ৩০ দিনের হিসাব দেখতে পাচ্ছেন, যা আপনি সহজেই কপি করে নিতে পারবেন।";
      }
    }

    // 2. Filter out table rows and markdown layouts to avoid speaking noisy rows
    const lines = rawText.split('\n');
    const speakableLines: string[] = [];
    let hasTable = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        hasTable = true;
        continue;
      }
      if (trimmed.startsWith('---') || trimmed.startsWith('===') || trimmed.startsWith('___') || trimmed.startsWith('***')) {
        continue;
      }
      speakableLines.push(line);
    }

    let clean = speakableLines.join('\n');

    // 3. strip markdown links [text](url) => text
    clean = clean.replace(/\[([^\]]+)\]\((https?:\/\/[^\s\)]+)\)/g, "$1");
    clean = clean.replace(/(https?:\/\/[^\s]+)/g, ""); // strip raw URLs
    clean = clean.replace(/t\.me\/[a-zA-Z0-9_]+/gi, ""); // strip Telegram handles

    // 4. Remove parenthesised/bracketed English translations when Bengali text is present.
    // This stops double pronouncing terms like "ট্রেডিং সাইকোলজি (Trading Psychology)" or "শুভ কোটেক্স এআই (XHUVO QUOTEX AI)"
    const isBengali = /[\u0980-\u09FF]/.test(clean);
    if (isBengali) {
      clean = clean.replace(/\(\s*[A-Za-z0-9\s\-\.,_':&!?%/]+\s*\)/g, "");
      clean = clean.replace(/\[\s*[A-Za-z0-9\s\-\.,_':&!?%/]+\s*\]/g, "");
    }
    
    // 5. Convert common technical English words to Bengali phonetic speech for warm Bengali rendering
    if (isBengali) {
      clean = clean.replace(/XHUVO\s*(QUOTEX|QX)\s*(V5|PRO\s*V5|V-5)/gi, "শুভ কটেক্স ভার্সন ফাইভ");
      clean = clean.replace(/XHUVO\s*(QUOTEX|QX)\s*(INFINITY)/gi, "শুভ কটেক্স ইনফিনিটি");
      clean = clean.replace(/(QUOTEX|QX)\s*(V5|PRO\s*V5|V-5)/gi, "শুভ কটেক্স ভার্সন ফাইভ");
      clean = clean.replace(/(QUOTEX|QX)\s*(INFINITY)/gi, "শুভ কটেক্স ইনফিনিটি");
      clean = clean.replace(/XHUVO\s*(QUOTEX|QX)/gi, "শুভ কটেক্স");
      clean = clean.replace(/XHUVO/gi, "শুভ");
      clean = clean.replace(/(QUOTEX|QX)/gi, "কটেক্স");
      clean = clean.replace(/INFINITY/gi, "ইনফিনিটি");
      clean = clean.replace(/V5/gi, "ভার্সন ফাইভ");
      clean = clean.replace(/v5/gi, "ভার্সন ফাইভ");
      clean = clean.replace(/INDICATOR/gi, "ইন্ডিকেটর");
      clean = clean.replace(/Indicators/gi, "ইন্ডিকেটর");
      clean = clean.replace(/Indicator/gi, "ইন্ডিকেটর");
      clean = clean.replace(/TradingView/gi, "ট্রেডিং ভিউ");
      clean = clean.replace(/Pine Script/gi, "পাইন স্ক্রিপ্ট");
      clean = clean.replace(/Non Repaint/gi, "নন রিপেইন্ট");
      clean = clean.replace(/Pre-Alert/gi, "প্রি অ্যালার্ট");
      clean = clean.replace(/Live Market/gi, "লাইভ মার্কেট");
      clean = clean.replace(/Filters/gi, "ফিল্টার");
      clean = clean.replace(/Ai Mode/gi, "এআই মোড");
      clean = clean.replace(/Optimize/gi, "অপ্টিমাইজড");
      clean = clean.replace(/Binary/gi, "বাইনারি");
      clean = clean.replace(/Performance/gi, "পারফরম্যান্স");
      clean = clean.replace(/Accuracy/gi, "নির্ভুলতা");
      clean = clean.replace(/Dashboard/gi, "ড্যাশবোর্ড");
      clean = clean.replace(/Telegram/gi, "টেলিগ্রাম");
      clean = clean.replace(/Trading/gi, "ট্রেডিং");
      clean = clean.replace(/Profit/gi, "প্রফিট");
      clean = clean.replace(/Partner/gi, "পার্টনার");
      clean = clean.replace(/Broker/gi, "ব্রোকার");
      clean = clean.replace(/News/gi, "নিউজ");
      clean = clean.replace(/Leaderboard/gi, "লিডারবোর্ড");
      clean = clean.replace(/Bangladesh/gi, "বাংলাদেশ");
      clean = clean.replace(/Bangladeshi/gi, "বাংলাদেশী");
      clean = clean.replace(/Top/gi, "টপ");
      clean = clean.replace(/Chart/gi, "চার্ট");
      clean = clean.replace(/Signal/gi, "সিগন্যাল");
      clean = clean.replace(/Signals/gi, "সিগন্যাল");
      clean = clean.replace(/Support/gi, "সাপোর্ট");
      clean = clean.replace(/Resistance/gi, "রেজিস্ট্যান্স");
      clean = clean.replace(/Trend/gi, "ট্রেন্ড");
      clean = clean.replace(/Market/gi, "মার্কেট");
      clean = clean.replace(/Deposit/gi, "ডিপোজিট");
      clean = clean.replace(/Withdraw/gi, "উইথড্র");
      clean = clean.replace(/Tournament/gi, "টুর্নামেন্ট");
      clean = clean.replace(/VIP/gi, "ভিআইপি");
      clean = clean.replace(/Group/gi, "গ্রুপ");
      clean = clean.replace(/Owner/gi, "ওনার");
      clean = clean.replace(/Admin/gi, "এডমিন");
      clean = clean.replace(/Official/gi, "অফিসিয়াল");
      clean = clean.replace(/Account/gi, "একাউন্ট");
    }
    
    // 6. Remove formatting noise to avoid speaking symbols
    clean = clean.replace(/[\*#_~`\[\]\(\)\{\}<>=\-+|\/\\:]/g, " "); // strip brackets, asterisks, hashtags
    clean = clean.replace(/[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD00-\uDFFF]/g, " "); // strip emojis
    clean = clean.replace(/•|✅|🔴|🟢|📈|📉|🔥|💎|🎯|⚠️|🚀|💡|✨|⭐|✔|➕|👉/g, " "); // strip icons
    
    // 7. Deduplicate adjacent repeated words (e.g. consecutive duplicates)
    const words = clean.split(/\s+/);
    const uniqueWords: string[] = [];
    for (let i = 0; i < words.length; i++) {
      if (words[i] && words[i] !== words[i - 1]) {
        uniqueWords.push(words[i]);
      }
    }
    clean = uniqueWords.join(' ');
  
    // 8. Add polite notice if there was a table
    if (hasTable && !isManagementText) {
      clean += "। আমি স্ক্রিনে সম্পূর্ণ তালিকাটি সাজিয়ে দিয়েছি।";
    }
  
    // 9. Intelligent Sentence Summarizer (only say what's key and direct!)
    // Split into sentences using Bengali "।" or English sentence boundaries
    const sentences = clean.split(/[।\.!\?]+/).map(s => s.trim()).filter(s => s.length > 0);
    if (speakRemainingOnly && sentences.length > 3) {
      // Speak remaining text where it left off, starting from sentence index 2!
      clean = "অবশ্যই প্রিয় ট্রেডার! শুনুন তাহলে, " + sentences.slice(2).join('। ') + '।';
    } else if (!forceFull && sentences.length > 3) {
      // Speak only the first 2 key sentences and the concluding sentence to keep it brief!
      clean = sentences.slice(0, 2).join('। ') + '। ' + sentences[sentences.length - 1] + '।';
      clean += "। আমি কি আপনার জন্য সম্পূর্ণ উত্তরটি পড়ে শোনাবো? অনুগ্রহ করে হ্যাঁ অথবা না লিখে উত্তর দিন।";
    } else if (sentences.length > 0) {
      clean = sentences.join('। ') + '।';
    }
  
    clean = clean.replace(/\s+/g, " "); // collapse spacing
    
    return clean.trim();
  };
  
  // Find high fidelity human-sounding voices (preferring online neural voices)
  const findBestVoice = (
    voices: SpeechSynthesisVoice[],
    langPrefix: string
  ): SpeechSynthesisVoice | null => {
    const targetPrefix = langPrefix.toLowerCase().split("-")[0];
    const langVoices = voices.filter(v => v.lang.toLowerCase().startsWith(targetPrefix));
    if (langVoices.length === 0) return null;
  
    // Premium high-fidelity / neural cloud keywords
    const premiumKeywords = ["google", "natural", "neural", "online", "premium", "microsoft", "wave", "edge", "neural2", "nabaneeta", "hemant", "pradeep"];
    const femaleKeywords = ["female", "samantha", "kalpana", "zira", "hazel", "ananya", "nabaneeta"];
  
    // Sort matching voices prioritizing non-local (online) neural voices to avoid muffled/robotic synthesizers
    const sorted = [...langVoices].sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      
      let aScore = 0;
      let bScore = 0;

      // Prioritize neural/natural/online voices
      if (aName.includes("natural") || aName.includes("online") || aName.includes("neural")) aScore += 15;
      if (bName.includes("natural") || bName.includes("online") || bName.includes("neural")) bScore += 15;

      // Prioritize premium cloud providers (Google/Microsoft)
      if (aName.includes("google") || aName.includes("microsoft")) aScore += 10;
      if (bName.includes("google") || bName.includes("microsoft")) bScore += 10;

      // Prefer warm female/friendly voices
      if (femaleKeywords.some(kw => aName.includes(kw))) aScore += 5;
      if (femaleKeywords.some(kw => bName.includes(kw))) bScore += 5;

      // Prefer non-local service if available (browser online high quality voice)
      if (!a.localService) aScore += 8;
      if (!b.localService) bScore += 8;

      return bScore - aScore;
    });
  
    return sorted[0];
  };
  
  // Configure speech utterance parameters beautifully
  const configureUtterance = (utterance: SpeechSynthesisUtterance, text: string, forceFull: boolean = false, speakRemainingOnly: boolean = false) => {
    if (!("speechSynthesis" in window)) return;
    
    const voices = window.speechSynthesis.getVoices();
    const cleanText = cleanTextForSpeech(text, forceFull, speakRemainingOnly);
    
    const isBengali = /[\u0980-\u09FF]/.test(text) || /[\u0980-\u09FF]/.test(cleanText);
    const targetLang = isBengali ? "bn-BD" : (voiceLanguageRef.current || "en-US");
    utterance.lang = targetLang;
  
    const langPrefix = targetLang.split("-")[0].toLowerCase();
    const matchedVoice = findBestVoice(voices, langPrefix);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
  
    // Set clear, natural pitch and speed rate for precise and unmuffled vocal delivery
    utterance.rate = isBengali ? 0.92 : 0.95; // 0.92 is optimal for warm, natural, human-like Bengali phrasing
    utterance.pitch = 1.02; // Soft friendly pitch modulation to sound more human and engaging
  };

  // Speak Chat Message synthesis
  const speakMessage = (messageId: string, text: string, forceFull: boolean = false, speakRemainingOnly: boolean = false) => {
    if ("speechSynthesis" in window) {
      if (isSpeaking === messageId) {
        window.speechSynthesis.cancel();
        setIsSpeaking(null);
        return;
      }

      window.speechSynthesis.cancel(); 

      const cleanText = cleanTextForSpeech(text, forceFull, speakRemainingOnly);
      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      configureUtterance(utterance, text, forceFull, speakRemainingOnly);

      // Detect if we just spoke a summarized version with the full read invitation at the end
      const lowercaseText = text.toLowerCase();
      const isManagement = lowercaseText.includes("management") || 
                           lowercaseText.includes("menezment") || 
                           lowercaseText.includes("ম্যানেজমেন্ট") || 
                           lowercaseText.includes("মেনেজমেন্ট") || 
                           lowercaseText.includes("এয়ার ম্যানেজমেন্ট") || 
                           lowercaseText.includes("এয়ার ম্যানেজমেন্ট");
      const isSummarized = !forceFull && !speakRemainingOnly && !isManagement && cleanText.includes("সম্পূর্ণ উত্তরটি পড়ে শোনাবো");

      utterance.onend = () => {
        setIsSpeaking(null);
        if (isSummarized) {
          // Put the app in a state waiting for the user to type yes/no
          setAwaitingReadFull(true, messageId, text);
        }
      };

      utterance.onerror = () => {
        setIsSpeaking(null);
      };

      setIsSpeaking(messageId);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Main input mic toggle (Speech-to-Text)
  const toggleListening = () => {
    if (!speechSupported || !recognition) return;

    if (isListeningRef.current) {
      try {
        recognition.stop();
      } catch (e) {}
      setIsListening(false);
      isListeningRef.current = false;
    } else {
      window.speechSynthesis.cancel();
      setIsSpeaking(null);
      
      try {
        recognition.lang = voiceLanguageRef.current;
        isListeningRef.current = true;
        setIsListening(true);
        recognition.start();
      } catch (e: any) {
        console.error(e);
        setIsListening(false);
        isListeningRef.current = false;
      }
    }
  };

  // Clipboard copy helper
  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // --- GEMINI LIVE VOICE ENGINE LOGIC ---

  const startLiveCallListening = () => {
    if (liveCallMutedRef.current) {
      updateLiveCallState("listening");
      return;
    }

    if (!SpeechRecognition) {
      updateLiveCallState("listening");
      return;
    }

    // Prevent starting speech recognition if AI is speaking or processing
    if (liveCallStateRef.current === "speaking" || liveCallStateRef.current === "processing") {
      console.log("Speech recognition start skipped: AI is busy speaking or processing.");
      return;
    }

    if (liveCallRecognitionRef.current) {
      try {
        liveCallRecognitionRef.current.onstart = null;
        liveCallRecognitionRef.current.onresult = null;
        liveCallRecognitionRef.current.onerror = null;
        liveCallRecognitionRef.current.onend = null;
        liveCallRecognitionRef.current.stop();
      } catch (e) {}
      liveCallRecognitionRef.current = null;
    }

    if (liveCallSilenceTimeoutRef.current) {
      clearTimeout(liveCallSilenceTimeoutRef.current);
      liveCallSilenceTimeoutRef.current = null;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = voiceLanguageRef.current;

    rec.onstart = () => {
      if (isLiveCallActiveRef.current) {
        if (liveCallStateRef.current !== "processing" && liveCallStateRef.current !== "speaking") {
          updateLiveCallState("listening");
          setLiveCallTranscript("");
          liveCallTranscriptRef.current = "";
        }
      }
    };

    rec.onresult = (event: any) => {
      if (!isLiveCallActiveRef.current || liveCallMutedRef.current) return;

      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = 0; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const currentText = finalTranscript || interimTranscript;
      if (currentText.trim()) {
        const textLength = currentText.trim().length;

        // Interrupt immediately if user speaks while system is processing or speaking
        if ((liveCallStateRef.current === "speaking" || liveCallStateRef.current === "processing") && textLength > 2) {
          console.log("Speech interruption detected:", currentText);
          
          // Invalidate pending requests
          liveCallRequestIdRef.current++;
          
          // Stop speaking instantly
          window.speechSynthesis.cancel();
          
          // Set state back to listening
          updateLiveCallState("listening");
        }

        setLiveCallTranscript(currentText);
        liveCallTranscriptRef.current = currentText;

        if (liveCallSilenceTimeoutRef.current) {
          clearTimeout(liveCallSilenceTimeoutRef.current);
        }

        // Submits speech after 1.5 seconds of silence
        liveCallSilenceTimeoutRef.current = setTimeout(() => {
          if (isLiveCallActiveRef.current && liveCallStateRef.current === "listening") {
            const capturedText = liveCallTranscriptRef.current;
            if (capturedText.trim()) {
              try {
                rec.onend = null;
                rec.stop();
              } catch (e) {}
              liveCallRecognitionRef.current = null; // Clear manually to allow restarting
              handleSendLiveCallMessage(capturedText);
            }
          }
        }, 1500);
      }
    };

    rec.onerror = (err: any) => {
      console.error("Gemini Live STT error:", err.error || err);
      if (isLiveCallActiveRef.current && !liveCallMutedRef.current) {
        if (liveCallSilenceTimeoutRef.current) {
          clearTimeout(liveCallSilenceTimeoutRef.current);
          liveCallSilenceTimeoutRef.current = null;
        }
        try {
          rec.stop();
        } catch (e) {}
      }
    };

    rec.onend = () => {
      if (liveCallSilenceTimeoutRef.current) {
        clearTimeout(liveCallSilenceTimeoutRef.current);
        liveCallSilenceTimeoutRef.current = null;
      }

      // Keep listening continuous by automatically looping back if state is still listening
      setTimeout(() => {
        if (isLiveCallActiveRef.current && !liveCallMutedRef.current && liveCallStateRef.current === "listening") {
          startLiveCallListening();
        }
      }, 400);
    };

    liveCallRecognitionRef.current = rec;
    try {
      rec.start();
    } catch (e) {
      console.error("Speech Recognition start failed:", e);
    }
  };

  const speakLiveCallResponse = (text: string) => {
    if (!("speechSynthesis" in window)) {
      updateLiveCallState("listening");
      startLiveCallListening();
      return;
    }

    window.speechSynthesis.cancel();
    updateLiveCallState("speaking");

    const cleanText = cleanTextForSpeech(text, true);
    if (!cleanText) {
      updateLiveCallState("listening");
      startLiveCallListening();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    configureUtterance(utterance, text, true);

    let isFinished = false;
    const forceFinish = () => {
      if (!isFinished) {
        isFinished = true;
        if (isLiveCallActiveRef.current) {
          updateLiveCallState("listening");
          setTimeout(() => {
            if (isLiveCallActiveRef.current && liveCallStateRef.current === "listening") {
              startLiveCallListening();
            }
          }, 300);
        }
      }
    };

    const safetyTimeout = setTimeout(() => {
      window.speechSynthesis.cancel();
      forceFinish();
    }, 18000); // safety cap

    utterance.onend = () => {
      clearTimeout(safetyTimeout);
      forceFinish();
    };

    utterance.onerror = (e) => {
      console.error("Live Speech error:", e);
      clearTimeout(safetyTimeout);
      forceFinish();
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleSendLiveCallMessage = async (userSpeech: string) => {
    let messageText = userSpeech.trim();
    if (!messageText) {
      startLiveCallListening();
      return;
    }

    // Apply phonetic corrections to fix voice-to-text mistakes (e.g. এয়ার ম্যানেজমেন্ট -> মানি ম্যানেজমেন্ট)
    messageText = correctTradingPhonetics(messageText);

    const requestId = ++liveCallRequestIdRef.current;

    updateLiveCallState("processing");
    playCallTone("beep");
    
    setCallSessionTranscripts(prev => [...prev, { sender: "user", text: messageText }]);

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      const chatHistory = messages.map(m => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          history: chatHistory,
          emotion: "normal",
        }),
      });

      if (!res.ok) throw new Error("API failed");
      
      if (requestId !== liveCallRequestIdRef.current) {
        console.log("Interrupted during API fetch. Discarding response.");
        return;
      }

      const data = await res.json();
      
      if (requestId !== liveCallRequestIdRef.current) {
        console.log("Interrupted during API completion. Discarding response.");
        return;
      }

      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.reply,
        timestamp: new Date(),
        animate: true,
      };
      setMessages(prev => [...prev, botMsg]);
      setLiveCallAiText(data.reply);
      setCallSessionTranscripts(prev => [...prev, { sender: "ai", text: data.reply }]);

      speakLiveCallResponse(data.reply);

      if (data.reply.includes("মেন্টরের সাথে কন্টাক্ট করো")) {
        setShowMentorModal(true);
      }

    } catch (error) {
      console.error("Live call API error:", error);
      if (requestId !== liveCallRequestIdRef.current) return;
      const errorText = "দুঃখিত, কানেকশনে সমস্যা হয়েছে। দয়া করে আবার বলুন।";
      setLiveCallAiText(errorText);
      setCallSessionTranscripts(prev => [...prev, { sender: "ai", text: errorText }]);
      speakLiveCallResponse(errorText);
    }
  };

  // Reset conversation helper
  const clearChat = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(null);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: "স্বাগতম প্রিয় ভাইয়া! আমি এক্সহুভো কটেক্স এআই (XHUVO QUOTEX AI)। আমাদের শ্রদ্ধেয় মেন্টর শুভ ভাইয়ের কাছ থেকে আপনি যেটা জানতে চান আমাকে বলুন, আমি আপনাকে সবকিছু জানিয়ে দেবো প্রিয় ট্রেডার! আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?",
        timestamp: new Date(),
      }
    ]);
  };

  // Keyboard Submission
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Toggle Live Mode Mute
  const toggleLiveCallMute = () => {
    const nextMute = !liveCallMuted;
    setLiveCallMuted(nextMute);
    liveCallMutedRef.current = nextMute;
    if (nextMute) {
      window.speechSynthesis.cancel();
      if (liveCallRecognitionRef.current) {
        try {
          liveCallRecognitionRef.current.stop();
        } catch (e) {}
      }
    } else {
      if (liveCallState === "listening" || liveCallStateRef.current === "listening") {
        startLiveCallListening();
      }
    }
  };

  // Close Live Voice conversation Mode
  const endLiveCall = () => {
    setIsLiveCallActive(false);
    isLiveCallActiveRef.current = false;
    window.speechSynthesis.cancel();
    playCallTone("end");
    if (liveCallRecognitionRef.current) {
      try {
        liveCallRecognitionRef.current.stop();
      } catch (e) {}
    }
    clearTimeout(liveCallSilenceTimeoutRef.current);
  };

  // Launch Live Voice conversation instantly (Gemini Live style)
  const initiateLiveCall = () => {
    setIsLiveCallActive(true);
    updateLiveCallState("speaking");
    setLiveCallTranscript("");
    setLiveCallMuted(false);
    setCallSessionTranscripts([]); 
    
    // Sync refs instantly
    isLiveCallActiveRef.current = true;
    liveCallMutedRef.current = false;
    liveCallTranscriptRef.current = "";

    // Unlock speech synthesis context instantly on user interaction gesture
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const unlockUtterance = new SpeechSynthesisUtterance(" ");
        unlockUtterance.volume = 0;
        window.speechSynthesis.speak(unlockUtterance);
      } catch (e) {
        console.warn("Speech synthesis unlock skipped:", e);
      }
    }

    // Prompt mic permission
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then((stream) => {
          stream.getTracks().forEach(track => track.stop());
        })
        .catch((err) => {
          console.error("Microphone approval failed:", err);
        });
    }

    if (isListeningRef.current && recognition) {
      try {
        recognition.stop();
      } catch (e) {}
    }
    setIsListening(false);
    isListeningRef.current = false;

    // Welcome vocal intro
    const introPhrase = "হ্যালো! আমি আপনার ইন্টেলিজেন্ট ট্রেডিং অ্যাসিস্ট্যান্ট। বলুন, আজ আপনাকে ক্যান্ডেলস্টিক, মানি ম্যানেজমেন্ট নাকি মার্কেট সাইকোলজি নিয়ে সাহায্য করবো?";
    speakLiveCallResponse(introPhrase);
  };

  // Normal Chat Send trigger
  const handleSend = async (textToSend?: string) => {
    let messageText = (textToSend || input).trim();
    if (!messageText) return;

    // Apply phonetic corrections to fix voice-to-text mistakes (e.g. এয়ার ম্যানেজমেন্ট -> মানি ম্যানেজমেন্ট)
    messageText = correctTradingPhonetics(messageText);

    if (!textToSend) {
      setInput("");
    }

    window.speechSynthesis.cancel();
    setIsSpeaking(null);

    // INTERCEPT YES/NO FOR FULL SPEECH READBACK
    if (awaitingReadFullResponseRef.current) {
      const normalized = messageText.toLowerCase().trim();
      
      const yesKeywords = [
        "হ্যাঁ", "হ্যা", "হ্যা বলুন", "হ্যাঁ বলুন", "শোনাও", "শোনান", "শোনাও", "শোনাও", "শোনা", "শুনবো", 
        "yes", "ha", "hae", "read", "y", "ok", "ওকে", "অবশ্যই", "sure", "shunbo", "shonao", "bolun", "bpro"
      ];
      const noKeywords = [
        "না", "লাগবে না", "না বলুন", "no", "na", "nop", "nope", "not", "lagbe na"
      ];

      const isYes = yesKeywords.some(kw => normalized.includes(kw));
      const isNo = noKeywords.some(kw => normalized.includes(kw));

      if (isYes) {
        const fullText = lastAssistantFullTextRef.current;
        const msgId = lastAssistantMessageIdRef.current;
        
        setAwaitingReadFull(false);

        const userMsg: Message = {
          id: Date.now().toString(),
          role: "user",
          content: messageText,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, userMsg]);

        setTimeout(() => {
          speakMessage(msgId, fullText, false, true);
        }, 300);
        return;
      } else if (isNo) {
        setAwaitingReadFull(false);

        const userMsg: Message = {
          id: Date.now().toString(),
          role: "user",
          content: messageText,
          timestamp: new Date(),
        };
        const politeNoReply: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "ঠিক আছে, কোনো সমস্যা নেই! আপনার আর কোনো জিজ্ঞাসা থাকলে বা সাহায্য লাগলে আমাকে জানান। আমি আপনার পাশেই আছি।",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, userMsg, politeNoReply]);

        setTimeout(() => {
          speakMessage(politeNoReply.id, politeNoReply.content);
        }, 300);
        return;
      } else {
        // User asked a completely different query, clear the waiting state and proceed with normal generation
        setAwaitingReadFull(false);
      }
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const chatHistory = messages.map(m => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          history: chatHistory,
          emotion: "normal",
        }),
      });

      if (!res.ok) throw new Error("API Error");

      const data = await res.json();
      
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.reply,
        timestamp: new Date(),
        animate: true,
      };

      setMessages(prev => [...prev, botMsg]);

      // Speak automatically if voice output unmuted
      if (!isMuted) {
        setTimeout(() => {
          speakMessage(botMsg.id, botMsg.content);
        }, 300);
      }

      if (data.reply.includes("মেন্টরের সাথে কন্টাক্ট করো")) {
        setShowMentorModal(true);
      }
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "দুঃখিত, সার্ভারের সাথে সংযোগে ত্রুটি ঘটেছে। দয়া করে আবার চেষ্টা করুন।",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen flex bg-[#0c0d0f] text-slate-100 font-sans overflow-hidden relative">
      
      {/* 1. COMPACT COLLAPSIBLE SIDEBAR DRAWER (GEMINI STYLE) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            {/* Dark blur overlay backdrop for mobile */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
            />
            
            {/* Sidebar element itself */}
            <motion.aside
              initial={{ x: -280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="fixed md:static top-0 bottom-0 left-0 z-40 w-70 bg-[#1e1f20] border-r border-[#2d2f31] p-4 flex flex-col justify-between shrink-0 h-full"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#2d2f31] pb-3">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    SYSTEM CONTROLS
                  </span>
                  <button 
                    onClick={() => setIsSidebarOpen(false)}
                    className="p-1.5 hover:bg-[#2d2f31] rounded-lg transition-colors text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  <button
                    onClick={clearChat}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#2a2b2f]/50 hover:bg-[#2a2b2f] border border-[#2d2f31] text-slate-200 hover:text-white text-xs font-extrabold uppercase tracking-wide transition-all"
                  >
                    <Trash2 className="w-4 h-4 text-rose-400" />
                    <span>RESET CHAT / রিসেট</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsMuted(!isMuted);
                      if (!isMuted) {
                        window.speechSynthesis.cancel();
                        setIsSpeaking(null);
                      }
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wide transition-all ${
                      isMuted 
                        ? "bg-rose-950/20 border-rose-500/20 text-rose-400 hover:bg-rose-950/30"
                        : "bg-purple-950/20 border-purple-500/20 text-purple-400 hover:bg-purple-950/30"
                    }`}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 animate-pulse" />}
                    <span>{isMuted ? "CHAT MUTED" : "CHAT SPEAKING"}</span>
                  </button>

                  <a
                    href="https://t.me/+wHzCZkIP2mI1Zjk9"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#229ED9]/10 hover:bg-[#229ED9]/20 border border-[#229ED9]/30 text-[#229ED9] hover:text-[#50b5e9] text-xs font-extrabold uppercase tracking-wide transition-all cursor-pointer"
                  >
                    <Globe className="w-4 h-4 text-[#229ED9]" />
                    <span>TELEGRAM CHANNEL / চ্যানেল</span>
                  </a>
                </div>

                <div className="bg-[#131314]/80 border border-[#2d2f31] rounded-2xl p-3 space-y-2.5">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    LANGUAGE SUPPORT
                  </h4>
                  <div className="space-y-1">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => setVoiceLanguage(lang.code)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          voiceLanguage === lang.code
                            ? "bg-purple-500/10 border border-purple-500/25 text-purple-300"
                            : "text-slate-400 hover:bg-[#2d2f31] border border-transparent"
                        }`}
                      >
                        <span>{lang.name}</span>
                        <span>{lang.flag}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#131314]/50 border border-[#2d2f31] rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-amber-500/90 text-[10px] font-black uppercase tracking-wider mb-1">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  RISK WARNING
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
                  ট্রেডিং অত্যন্ত ঝুঁকিপূর্ণ এবং ১০০% উইন রেট অসম্ভব। সর্বদা ঝুঁকি ও মানি ম্যানেজমেন্ট মেনে চলুন।
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* 2. MAIN APPLICATION CONTENT AREA (CLEAN GEMINI UI) */}
      <main className="flex-1 flex flex-col min-w-0 relative h-full">
        
        {/* NAV TOP BAR */}
        <header className="h-14 border-b border-[#2d2f31]/60 bg-[#0f1012] px-4 flex items-center justify-between shrink-0 relative z-30">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-1.5 hover:bg-[#2d2f31] rounded-lg text-slate-400 hover:text-white transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm sm:text-base tracking-wider text-white uppercase font-display bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
                XHUVO QUOTEX AI
              </span>
              <span className="hidden xs:inline-block px-2 py-0.5 rounded-full bg-[#1e1f20] border border-[#2d2f31] text-[9px] font-bold text-purple-400 uppercase tracking-widest font-mono">
                PRO INTEL
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick clean reset button always accessible in header */}
            <button
              onClick={clearChat}
              className="p-2 hover:bg-[#2d2f31] text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
              title="Clear Session"
            >
              <Trash2 className="w-4.5 h-4.5" />
            </button>
          </div>
        </header>

        {/* CHAT CHRONICLES STAGE */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 scrollbar-none space-y-6">
          <div className="max-w-3xl mx-auto">
            
            {/* GORGEOUS MINIMALIST WELCOME WINDOW LIKE GEMINI */}
            {messages.length <= 1 && (
              <div className="py-10 text-center space-y-6">
                
                {/* Visual Identity Logo representation */}
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/10 mx-auto border border-white/5">
                  <Sparkles className="w-7 h-7 text-white fill-white/10 animate-pulse" />
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-[#4b90ff] via-[#b573f7] to-[#f7759b] bg-clip-text text-transparent font-display">
                      XHUVO QUOTEX AI
                    </h1>
                    <p className="text-slate-400 text-xs sm:text-sm font-medium max-w-md mx-auto">
                      আমি আপনার রিয়েল-টাইম ট্রেডিং ও প্রফিট পার্টনার। কীভাবে সাহায্য করতে পারি?
                    </p>
                  </div>

                  {/* PREMIUM SHUVO BHAI WELCOME POPUP / INVITATION NOTE */}
                  <div className="bg-gradient-to-r from-purple-950/30 via-indigo-950/30 to-blue-950/30 border border-[#b573f7]/30 rounded-2xl p-4 max-w-md mx-auto shadow-indigo-500/5 relative overflow-hidden backdrop-blur-md">
                    <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-[#b573f7]/10 rounded-full blur-xl pointer-events-none" />
                    <div className="flex items-start gap-3 text-left">
                      <div className="p-2 bg-[#b573f7]/20 rounded-xl text-[#b573f7] shrink-0 mt-0.5">
                        <Sparkles className="w-4 h-4 animate-pulse text-[#b573f7]" />
                      </div>
                      <div>
                        <h4 className="text-[11px] font-black uppercase text-[#b573f7] tracking-widest mb-0.5">MESSAGE FROM SHUVO BHAI</h4>
                        <p className="text-xs text-slate-200 font-semibold leading-relaxed">
                          "শুভ ভাইয়ের কাছ থেকে আপনি যেটা জানতে চান আমাকে বলুন, আমি আপনাকে সবকিছু জানিয়ে দেবো প্রিয় ট্রেডার!"
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grid Suggestions to instantly trigger queries */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto pt-6">
                  {[
                    { 
                      title: "Money Management Sheet", 
                      desc: "১০০ ডলার ক্যাপিটালের একটি ৩০ দিনের প্রফিট-লস হিসাব শিট তৈরি করুন।",
                      query: "১০০ ডলার ক্যাপিটালের জন্য একটি ৩০ দিনের দৈনিক ১০% প্রফিট টার্গেট এবং ৫% স্টপ লসসহ মানি ম্যানেজমেন্ট শিট তৈরি করুন।"
                    },
                    { 
                      title: "V5 & Infinity Features", 
                      desc: "XHUVO কটেক্স V5 এবং Infinity ইন্ডিকেটরের বৈশিষ্ট্য ও সেটিংস বলুন।",
                      query: "XHUVO কটেক্স V5 এবং Infinity ইন্ডিকেটরের সেটিংস, নির্ভুলতা এবং বিশেষ বৈশিষ্ট্যসমূহ সম্পর্কে বলুন।"
                    },
                    { 
                      title: "Trading Psychology Control", 
                      desc: "ট্রেডিং এর সময় ইমোশন, লোভ এবং লস রিকভারির মানসিকতা দূর করার উপায় কি?",
                      query: "ট্রেডিং করার সময় আবেগ ও লোভ নিয়ন্ত্রণ করার এবং মানি ম্যানেজমেন্ট মেনে লাভজনক থাকার সঠিক উপায় কী?"
                    },
                    { 
                      title: "Candlestick Analysis", 
                      desc: "ক্যান্ডেলস্টিক প্যাটার্ন এবং সাপোর্ট-রেজিস্ট্যান্স এনালাইসিস কিভাবে করে?",
                      query: "ক্যান্ডেলস্টিক প্যাটার্ন কী এবং সাপোর্ট-রেজিস্ট্যান্স লাইনে কীভাবে লাভজনক ট্রেড সিগন্যাল খুঁজে পাওয়া সম্ভব?"
                    }
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(item.query)}
                      className="p-3.5 bg-[#1e1f20] hover:bg-[#2a2b2f] border border-[#2d2f31] hover:border-[#3c3e42] rounded-2xl text-left transition-all hover:-translate-y-0.5 cursor-pointer duration-300 group shadow-md"
                    >
                      <div className="text-slate-200 font-extrabold text-xs group-hover:text-purple-400 transition-colors flex items-center justify-between">
                        {item.title}
                        <ArrowRight className="w-3 h-3 text-slate-500 group-hover:translate-x-1 transition-transform" />
                      </div>
                      <div className="text-slate-400 font-medium text-[10px] mt-1 line-clamp-2 leading-relaxed">
                        {item.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Conversation Flow list */}
            <div className="space-y-6">
              {messages.map((msg, idx) => {
                const isBot = msg.role === "assistant";
                if (idx === 0 && messages.length > 1) return null; // hide welcome message if chat starts

                return (
                  <div key={msg.id} className={`flex gap-3.5 ${isBot ? "justify-start" : "justify-end"}`}>
                    
                    {/* Bot Avatar */}
                    {isBot && (
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md border border-white/5">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    )}

                    <div className={`flex flex-col max-w-[85%] ${isBot ? "items-start" : "items-end"}`}>
                      
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                          {isBot ? "XHUVO AI" : "YOU"}
                        </span>
                        <span className="text-[9px] text-slate-600 font-mono">
                          {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>

                      {/* Content Bubble */}
                      <div className={`p-4 rounded-2xl relative transition-all shadow-md group ${
                        isBot 
                          ? "bg-[#1e1f20] border border-[#2d2f31] text-slate-200 rounded-tl-none" 
                          : "bg-purple-900/15 border border-purple-500/20 text-purple-100 rounded-tr-none"
                      }`}>
                        
                        <MessageContentRenderer text={msg.content} animate={msg.animate} />

                        {/* Interactive TTS trigger & copy for Bot responses */}
                        {isBot && (
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2.5 mt-2.5 pt-2 border-t border-[#2a2b2f]/60 shrink-0">
                            <button
                              onClick={() => speakMessage(msg.id, msg.content)}
                              className={`p-1.5 hover:bg-[#2d2f31] rounded-lg transition-colors flex items-center gap-1.5 text-[10px] font-bold ${
                                isSpeaking === msg.id ? "text-purple-400" : "text-slate-400 hover:text-slate-200"
                              }`}
                              title={isSpeaking === msg.id ? "Stop Speech" : "Listen Response"}
                            >
                              {isSpeaking === msg.id ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                              <span>{isSpeaking === msg.id ? "STOP" : "LISTEN"}</span>
                            </button>

                            <button
                              onClick={() => copyToClipboard(msg.id, msg.content)}
                              className="p-1.5 hover:bg-[#2d2f31] rounded-lg transition-colors flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-slate-200"
                              title="Copy text"
                            >
                              {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedId === msg.id ? "COPIED" : "COPY"}</span>
                            </button>
                          </div>
                        )}
                      </div>

                    </div>

                    {/* User Avatar */}
                    {!isBot && (
                      <div className="w-8 h-8 rounded-xl bg-[#2d2f31] border border-slate-700/40 flex items-center justify-center text-slate-300 shrink-0 shadow-md">
                        <User className="w-4 h-4" />
                      </div>
                    )}

                  </div>
                );
              })}

              {/* Bot thinking placeholder loading */}
              {isLoading && (
                <div className="flex gap-3.5 justify-start animate-pulse">
                  <div className="w-8 h-8 rounded-xl bg-purple-900/30 border border-purple-500/10 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-purple-400/50" />
                  </div>
                  <div className="flex flex-col items-start max-w-[85%]">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase font-mono">XHUVO AI</span>
                      <span className="text-[9px] text-slate-600 font-mono">THINKING...</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#1e1f20] border border-[#2d2f31] rounded-tl-none">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 bg-purple-500/60 rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
                        <div className="w-2 h-2 bg-purple-500/60 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
                        <div className="w-2 h-2 bg-purple-500/60 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={chatBottomRef} />
            </div>

          </div>
        </div>

        {/* BOTTOM INPUT AND MIC ROW (GEMINI PILL SHAPE) */}
        <footer className="p-4 border-t border-[#2d2f31]/50 bg-[#0f1012] shrink-0 relative z-20">
          <div className="max-w-3xl mx-auto space-y-3">
            
            {/* Input bar itself */}
            <div className="relative flex items-end gap-2 bg-[#1e1f20] border border-[#2d2f31] focus-within:border-purple-500/30 rounded-3xl p-1.5 transition-all">
              
              {/* Collapsible settings toggle near typing */}
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 text-slate-400 hover:text-white hover:bg-[#2d2f31] rounded-full transition-colors cursor-pointer self-center"
                title="Open settings drawer"
              >
                <SettingsToggle className="w-5 h-5" />
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="শুভ ট্রেডারকে জিজ্ঞাসা করুন (Ask Shuvo Quotex AI)..."
                rows={1}
                className="flex-1 max-h-[180px] min-h-[36px] bg-transparent border-0 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-0 pl-2.5 pr-2 py-2 text-sm resize-none scrollbar-none font-medium leading-relaxed align-bottom"
              />

              {/* MIC BUTTON for Speech to Text inside typing row */}
              {speechSupported && (
                <button
                  onClick={toggleListening}
                  className={`p-2 rounded-full transition-colors self-center cursor-pointer ${
                    isListening 
                      ? "bg-rose-500/10 hover:bg-rose-500/20 text-rose-400" 
                      : "text-slate-400 hover:text-white hover:bg-[#2d2f31]"
                  }`}
                  title={isListening ? "Listening..." : "Voice typing"}
                >
                  <Mic className={`w-5 h-5 ${isListening ? "animate-pulse" : ""}`} />
                </button>
              )}

              {/* GEMINI LIVE VOICE CONVERSATION ENTRY MODULE */}
              <button
                onClick={initiateLiveCall}
                className="px-3 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white rounded-full flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-wider shadow-lg shadow-purple-500/10 hover:scale-105 transition-all self-center h-9 pr-4 cursor-pointer"
                title="Start Gemini Live style conversational mode"
              >
                <div className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center">
                  <Mic className="w-3.5 h-3.5 text-white fill-white/10" />
                </div>
                <span>LIVE VOICE</span>
              </button>

              {/* SEND TEXT QUERY BUTTON */}
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isLoading}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all shrink-0 self-center cursor-pointer ${
                  input.trim() && !isLoading
                    ? "bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-500/10 scale-100"
                    : "bg-[#2d2f31]/60 text-slate-600 pointer-events-none scale-95"
                }`}
              >
                <Send className="w-4 h-4 stroke-[2.5px]" />
              </button>

            </div>

            {/* Disclaimer subtitle */}
            <p className="text-[10px] text-slate-500 text-center leading-relaxed">
              * শুভ কোটেক্স এআই সর্বদা বিশুদ্ধ মানি ম্যানেজমেন্ট ও স্ট্র্যাটেজি মেনে ট্রেড করার পরামর্শ দেয়। ১০০% উইন রেট অসম্ভব।
            </p>

          </div>
        </footer>

      </main>

      {/* 3. SHUVO ELITE MENTOR CONTACT REDIRECT POPUP */}
      <AnimatePresence>
        {showMentorModal && (
          <div className="fixed inset-0 z-50 bg-[#0c0d0f]/95 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="bg-[#18191c] border border-rose-900/40 text-white rounded-3xl max-w-md w-full p-8 text-center shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 via-rose-500 to-amber-500" />
              
              <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/15 flex items-center justify-center text-rose-400 mb-5 border border-rose-500/20 shadow-md shadow-rose-500/5">
                <Award className="w-7 h-7 text-rose-400 fill-rose-500/10 animate-pulse" />
              </div>

              <h3 className="text-xl font-extrabold text-white tracking-tight leading-tight">
                মেন্টরের সাথে যোগাযোগ করুন
              </h3>
              
              <div className="my-5 p-4 bg-slate-950/70 rounded-2xl border border-rose-950/40">
                <p className="text-amber-400 text-sm font-bold leading-relaxed">
                  "নিজেকে যদি বড় ট্রেডার মনে করো তাইলে আমাদের মেন্টরের সাথে কন্টাক্ট করো।"
                </p>
              </div>

              <p className="text-slate-400 text-[11px] leading-relaxed max-w-xs mx-auto mb-6">
                এটি একটি বিশেষ এলিট ওয়ান-অন-ওয়ান সেশন। আপনার ট্রেডিং স্ট্র্যাটেজি এবং সফল কাস্টম ইন্ডিকেটর সংক্রান্ত গাইডের জন্য মেন্টরের সাথে সরাসরি যোগাযোগ করুন।
              </p>

              <div className="space-y-2.5">
                <a
                  href="https://t.me/XQ_owner"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-extrabold py-3 rounded-2xl shadow-lg shadow-rose-500/15 transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider cursor-pointer"
                  id="modal_contact_btn"
                >
                  <span>CONTACT MENTOR (TELEGRAM)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                
                <button
                  onClick={() => setShowMentorModal(false)}
                  className="w-full py-2.5 bg-[#232428] hover:bg-[#2d2f34] text-slate-400 hover:text-slate-200 font-extrabold rounded-2xl text-[10px] uppercase tracking-wide transition-colors"
                >
                  ফিরে যান (CLOSE)
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4. GORGEOUS GEMINI LIVE REAL-TIME VOICE OVERLAY */}
      <AnimatePresence>
        {isLiveCallActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0c0d0f]/98 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-6 overflow-hidden select-none"
          >
            {/* Ambient dynamic backgrounds */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-500/10 blur-[130px] pointer-events-none" />
            <div className="absolute bottom-1/4 left-1/4 w-80 h-80 rounded-full bg-purple-500/5 blur-[130px] pointer-events-none" />
            
            {/* Top Bar Header */}
            <div className="max-w-md w-full mx-auto flex items-center justify-between border-b border-[#2d2f31]/60 pb-3 sm:pb-4 z-10 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-ping" />
                <span className="text-[10px] font-extrabold tracking-wider uppercase text-slate-300 font-display">
                  GEMINI LIVE CONVERSATION
                </span>
              </div>
              
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-purple-500/10 rounded-full border border-purple-500/20 text-[9px] font-mono font-extrabold text-purple-300">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                LIVE VOICE MODE
              </div>
            </div>

            {/* Language Selection inside Live Voice Overlay */}
            <div className="max-w-md w-full mx-auto mt-2 z-10 shrink-0">
              <div className="bg-[#1e1f20]/90 border border-[#2d2f31] rounded-2xl p-2.5 flex flex-col gap-1.5">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                  CONVERSATION LANGUAGE / ভাষা:
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setVoiceLanguage(lang.code);
                        window.speechSynthesis.cancel();
                        
                        // Restart recognition dynamically
                        if (isLiveCallActive && liveCallState === "listening" && liveCallRecognitionRef.current) {
                          try {
                            liveCallRecognitionRef.current.onend = null;
                            liveCallRecognitionRef.current.stop();
                          } catch (e) {}
                          setTimeout(() => {
                            if (isLiveCallActiveRef.current && liveCallStateRef.current === "listening") {
                              startLiveCallListening();
                            }
                          }, 300);
                        }
                      }}
                      className={`py-1.5 rounded-xl text-[10px] font-bold tracking-wide flex items-center justify-center gap-1 cursor-pointer border transition-all ${
                        voiceLanguage === lang.code
                          ? "bg-purple-500/10 text-purple-300 border-purple-500/45 scale-[1.03]"
                          : "bg-[#131314] text-slate-400 border-transparent hover:text-slate-200"
                      }`}
                    >
                      <span>{lang.flag}</span>
                      <span>{lang.name.split(" ")[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Main Interactive Orbit & Glowing Visualiser */}
            <div className="max-w-md w-full mx-auto flex-1 flex flex-col items-center justify-center py-6 shrink-0 relative z-10">
              
              {/* Dynamic state label */}
              <div className="mb-8 text-center space-y-1.5">
                <span className={`px-3 py-1 rounded-full text-[9px] uppercase font-black tracking-widest border transition-all duration-300 ${
                  liveCallState === "listening"
                    ? "bg-teal-950/40 text-teal-400 border-teal-500/30 animate-pulse"
                    : liveCallState === "processing"
                      ? "bg-amber-950/40 text-amber-400 border-amber-500/30 animate-pulse"
                      : "bg-purple-950/40 text-purple-400 border-purple-500/30"
                }`}>
                  {liveCallMuted ? "MIC MUTED / মিউট করা" : ""}
                  {!liveCallMuted && liveCallState === "listening" && "Listening... Speak Now (শুনছি... বলুন)"}
                  {!liveCallMuted && liveCallState === "processing" && "Analyzing... (ভাবছি...)"}
                  {!liveCallMuted && liveCallState === "speaking" && "AI Speaking (কথা বলছি...)"}
                </span>
                <p className="text-xs text-slate-400 font-medium">
                  {liveCallState === "speaking" ? "অ্যাসিস্ট্যান্ট উত্তর দিচ্ছে..." : "আপনার প্রশ্নটি শুনতে পাচ্ছি"}
                </p>
              </div>

              {/* GORGEOUS EARTH GLOBE VISUALIZER - CHATGPT STYLE */}
              <div className="relative w-56 h-56 flex items-center justify-center mb-6 shrink-0">
                
                {/* Outer dynamic ambient blur pulsing to the voice */}
                <motion.div
                  animate={{
                    scale: liveCallMuted ? 0.95 : liveCallState === "speaking" ? [1.0, 1.25, 1.05, 1.3, 1.0] : liveCallState === "listening" ? [1.0, 1.15, 1.0] : 1.0,
                    opacity: liveCallState === "processing" ? [0.4, 0.8, 0.4] : 0.6,
                  }}
                  transition={{
                    duration: liveCallState === "speaking" ? 1.2 : liveCallState === "processing" ? 1.5 : 3,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className={`absolute inset-0 rounded-full blur-3xl transition-colors duration-700 ${
                    liveCallMuted ? "bg-rose-500/25" :
                    liveCallState === "speaking" ? "bg-purple-600/30" :
                    liveCallState === "listening" ? "bg-teal-500/20" :
                    "bg-amber-500/20"
                  }`}
                />

                {/* Orbit Ring 1 (Longitude/Swirling Latitude) */}
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                  className="absolute w-48 h-48 rounded-full border border-dashed border-teal-500/20 pointer-events-none"
                />

                {/* Orbit Ring 2 (Intersecting Latitude) */}
                <motion.div
                  animate={{ rotate: -360 }}
                  transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                  className="absolute w-52 h-32 rounded-full border border-dashed border-indigo-500/15 pointer-events-none rotate-45"
                />

                {/* Deep 3D Earth-Like Sphere */}
                <motion.div
                  animate={{
                    scale: liveCallMuted ? 0.95 : liveCallState === "speaking" ? [1.0, 1.08, 0.98, 1.05, 1.0] : [1.0, 1.02, 1.0],
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className={`relative w-40 h-40 rounded-full flex items-center justify-center overflow-hidden transition-all duration-750 border shadow-[inset_0_0_30px_rgba(255,255,255,0.1),0_0_35px_rgba(20,184,166,0.15)] ${
                    liveCallMuted 
                      ? "border-rose-500/30 bg-gradient-to-tr from-[#141517] via-[#201819] to-[#2b1014] shadow-rose-950/40" 
                      : liveCallState === "speaking"
                        ? "border-purple-500/40 bg-gradient-to-tr from-purple-950 via-indigo-900 to-teal-900 shadow-purple-500/20"
                        : liveCallState === "listening"
                          ? "border-teal-500/30 bg-gradient-to-tr from-teal-950 via-slate-900 to-indigo-950 shadow-teal-500/15"
                          : "border-amber-500/30 bg-gradient-to-tr from-slate-900 via-amber-950/40 to-indigo-950 shadow-amber-500/15"
                  }`}
                >
                  {/* Swirling land masses / abstract waves representing moving Earth clouds */}
                  <div className="absolute inset-0 opacity-25 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-teal-400 via-transparent to-transparent pointer-events-none" />
                  
                  <motion.div
                    animate={{
                      x: ["-100%", "100%"]
                    }}
                    transition={{
                      duration: liveCallState === "speaking" ? 8 : 16,
                      repeat: Infinity,
                      ease: "linear"
                    }}
                    className="absolute inset-0 flex items-center gap-12 text-teal-400/20 font-black tracking-tighter whitespace-nowrap select-none pointer-events-none"
                  >
                    <div className="w-16 h-12 rounded-full bg-teal-400/10 blur-md transform rotate-12" />
                    <div className="w-24 h-16 rounded-full bg-indigo-400/10 blur-lg transform -rotate-12" />
                    <div className="w-12 h-8 rounded-full bg-emerald-400/10 blur-sm transform rotate-45" />
                  </motion.div>

                  <motion.div
                    animate={{
                      x: ["100%", "-100%"]
                    }}
                    transition={{
                      duration: liveCallState === "speaking" ? 10 : 20,
                      repeat: Infinity,
                      ease: "linear"
                    }}
                    className="absolute inset-0 flex items-center gap-16 text-indigo-400/15 font-black tracking-tighter whitespace-nowrap select-none pointer-events-none"
                  >
                    <div className="w-20 h-14 rounded-full bg-purple-500/10 blur-lg transform -rotate-45" />
                    <div className="w-16 h-10 rounded-full bg-teal-300/10 blur-md transform rotate-12" />
                  </motion.div>

                  {/* Center Icon */}
                  <div className="relative z-10 p-5 rounded-full bg-black/30 border border-white/5 backdrop-blur-md">
                    {liveCallMuted ? (
                      <MicOff className="w-8 h-8 text-rose-400" />
                    ) : liveCallState === "speaking" ? (
                      <Volume2 className="w-8 h-8 text-purple-400 animate-pulse" />
                    ) : liveCallState === "processing" ? (
                      <Globe className="w-8 h-8 text-amber-400 animate-spin" />
                    ) : (
                      <Mic className="w-8 h-8 text-teal-400 animate-pulse" />
                    )}
                  </div>

                  {/* Glass Reflection Highlight */}
                  <div className="absolute top-1 left-2 w-16 h-8 rounded-full bg-white/5 blur-[2px] transform -rotate-12" />
                </motion.div>
              </div>

              {/* Subtitle Dialogue Transcript box - Togglable for maximum minimalism */}
              {showLiveCallTranscript && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="w-full bg-[#131314]/90 border border-[#2d2f31] rounded-3xl p-4 flex-1 flex flex-col overflow-hidden max-h-[220px]"
                >
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2.5 text-center shrink-0 border-b border-[#2d2f31] pb-1.5">
                    Speech Subtitles / কথোপকথন রেকর্ড
                  </span>
                  
                  <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 text-left scrollbar-none">
                    {callSessionTranscripts.map((item, idx) => (
                      <div 
                        key={idx} 
                        className={`flex flex-col ${item.sender === "user" ? "items-end" : "items-start"}`}
                      >
                        <span className={`text-[8px] font-bold uppercase tracking-wider ${
                          item.sender === "user" ? "text-amber-400" : "text-purple-400"
                        }`}>
                          {item.sender === "user" ? "YOU" : "XHUVO AI"}
                        </span>
                        <p className={`text-xs p-2.5 rounded-2xl mt-1 leading-relaxed ${
                          item.sender === "user" 
                            ? "bg-[#1e1f20] text-slate-200 border border-[#2d2f31] rounded-tr-none" 
                            : "bg-purple-950/15 text-purple-200 border border-purple-500/20 rounded-tl-none"
                        }`}>
                          {item.text}
                        </p>
                      </div>
                    ))}
                    
                    {/* Real-time Interim User Speech captions */}
                    {liveCallTranscript && (
                      <div className="flex flex-col items-end">
                        <span className="text-[8px] font-bold uppercase tracking-wider text-amber-400 animate-pulse">
                          YOU (Speaking...)
                        </span>
                        <p className="text-xs p-2.5 rounded-2xl rounded-tr-none bg-amber-500/10 border border-amber-500/20 text-amber-300 italic mt-1 leading-relaxed animate-pulse">
                          "{liveCallTranscript}"
                        </p>
                      </div>
                    )}

                    {callSessionTranscripts.length === 0 && !liveCallTranscript && (
                      <p className="text-xs text-slate-500 text-center font-bold italic my-auto">
                        Silent... Speak trading queries to start live voice conversation.
                      </p>
                    )}
                    <div ref={callMessagesEndRef} />
                  </div>
                </motion.div>
              )}

              {/* Helper chips inside Live Voice screen - Togglable alongside transcript */}
              {showLiveCallTranscript && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="w-full mt-4 flex justify-center flex-wrap gap-1.5 shrink-0"
                >
                  {[
                    { label: "V5 Indicator?", text: "XHUVO QUOTEX V5 ইন্ডিকেটরের দাম ও অফার কত?" },
                    { label: "Psychology?", text: "ট্রেডিং এর সময় লোভ এবং লস রিকভারির ইমোশন কিভাবে কন্ট্রোল করবো?" },
                    { label: "Money sheet?", text: "৫০ ডলার ক্যাপিটালের একটি ৩০ দিনের মানি ম্যানেজমেন্ট শিট তৈরি করো।" }
                  ].map((chip, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setLiveCallTranscript(chip.text);
                        liveCallTranscriptRef.current = chip.text;
                        
                        if (liveCallSilenceTimeoutRef.current) {
                          clearTimeout(liveCallSilenceTimeoutRef.current);
                          liveCallSilenceTimeoutRef.current = null;
                        }
                        
                        if (liveCallRecognitionRef.current) {
                          try {
                            liveCallRecognitionRef.current.onend = null;
                            liveCallRecognitionRef.current.stop();
                          } catch (e) {}
                        }
                        
                        handleSendLiveCallMessage(chip.text);
                      }}
                      className="px-2.5 py-1 text-[10px] font-extrabold bg-[#1e1f20] border border-[#2d2f31] hover:border-purple-500/40 hover:text-purple-300 rounded-xl cursor-pointer text-slate-400 transition-colors"
                    >
                      {chip.label}
                    </button>
                  ))}
                </motion.div>
              )}

            </div>

            {/* Bottom Controls panel - Sleek clean buttons */}
            <div className="max-w-md w-full mx-auto flex items-center justify-between border-t border-[#2d2f31]/60 pt-4 shrink-0 z-10">
              
              {/* Mic Mute toggle */}
              <button
                onClick={toggleLiveCallMute}
                className={`w-12 h-12 rounded-full flex flex-col items-center justify-center transition-all border shadow-lg cursor-pointer ${
                  liveCallMuted 
                    ? "bg-rose-500/10 border-rose-500/35 text-rose-400 hover:bg-rose-500/20" 
                    : "bg-[#1e1f20] hover:bg-[#2a2b2f] text-slate-300 border-[#2d2f31]"
                }`}
                title={liveCallMuted ? "Unmute Mic" : "Mute Mic"}
              >
                {liveCallMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                <span className="text-[8px] font-bold mt-0.5 uppercase tracking-wider scale-90">MUTE</span>
              </button>

              {/* Gorgeous Exit Gemini Live Mode Close (X) Button */}
              <button
                onClick={endLiveCall}
                className="w-16 h-16 rounded-full bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-700 hover:to-red-700 text-white flex flex-col items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.25)] scale-100 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-white/10"
                title="Exit Voice Conversation Mode"
              >
                <X className="w-6 h-6 stroke-[3px]" />
                <span className="text-[9px] font-black mt-0.5 tracking-wider">EXIT (X)</span>
              </button>

              {/* Toggle Subtitles / transcript text display */}
              <button
                onClick={() => setShowLiveCallTranscript(prev => !prev)}
                className={`w-12 h-12 rounded-full flex flex-col items-center justify-center transition-all border shadow-lg cursor-pointer ${
                  showLiveCallTranscript 
                    ? "bg-purple-500/15 border-purple-500/40 text-purple-300 hover:bg-purple-500/20" 
                    : "bg-[#1e1f20] hover:bg-[#2a2b2f] text-slate-300 border-[#2d2f31]"
                }`}
                title="Toggle Subtitles & Transcript"
              >
                <MessageSquare className="w-5 h-5" />
                <span className="text-[8px] font-bold mt-0.5 uppercase tracking-wider scale-90">TEXT</span>
              </button>
            </div>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Simple custom component for Settings toggle button
function SettingsToggle(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
