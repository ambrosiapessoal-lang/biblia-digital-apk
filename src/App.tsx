import React, { useState, useEffect, createContext, useContext } from "react";
import {
  BookOpen,
  Settings,
  Home,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  ListMusic,
  Heart,
  X,
  Download,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { BIBLE_BOOKS, BibleBook } from "./data/bible";

type Screen =
  | "loading"
  | "home"
  | "bible"
  | "book"
  | "chapter"
  | "hebrew"
  | "teachings"
  | "prayers"
  | "playlists";

// --- Audio Context ---
interface AudioContextType {
  isPlaying: boolean;
  title: string;
  subtitle: string;
  progress: number;
  play: (title: string, subtitle: string, texts: string[]) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  skipForward: () => void;
  skipBackward: () => void;
  speed: number;
  setSpeed: (speed: number) => void;
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  setSelectedVoice: (voice: SpeechSynthesisVoice | null) => void;
  isAudioVisible: boolean;
  currentIndex: number;
  texts: string[];
}

const AudioContext = createContext<AudioContextType | null>(null);

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) throw new Error('useAudio must be used within AudioProvider');
  return context;
};

export const AudioProvider = ({ children }: { children: React.ReactNode }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [texts, setTexts] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [isAudioVisible, setAudioVisible] = useState(false);

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      let ptVoices = availableVoices.filter(v => v.lang.startsWith('pt'));
      if (ptVoices.length === 0) {
        ptVoices = availableVoices;
      }
      setVoices(ptVoices);
      if (ptVoices.length > 0 && !selectedVoice) {
        const defaultVoice = ptVoices.find(v => v.name.toLowerCase().includes('maria') || v.name.toLowerCase().includes('female')) || ptVoices[0];
        setSelectedVoice(defaultVoice);
      }
    };
    
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = (index: number, textArray: string[], currentSpeed: number, currentVoice: SpeechSynthesisVoice | null) => {
    window.speechSynthesis.cancel();
    if (index >= textArray.length) {
      setIsPlaying(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(textArray[index]);
    if (currentVoice) utterance.voice = currentVoice;
    utterance.rate = currentSpeed;
    
    utterance.onend = () => {
      setCurrentIndex(prev => {
        const next = prev + 1;
        if (next < textArray.length) {
          setTimeout(() => speak(next, textArray, currentSpeed, currentVoice), 50);
          return next;
        }
        setIsPlaying(false);
        return prev;
      });
    };

    utterance.onerror = (e) => {
      console.error('Speech synthesis error', e);
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  };

  const play = (newTitle: string, newSubtitle: string, newTexts: string[]) => {
    setTitle(newTitle);
    setSubtitle(newSubtitle);
    setTexts(newTexts);
    setCurrentIndex(0);
    setAudioVisible(true);
    speak(0, newTexts, speed, selectedVoice);
  };

  const pause = () => {
    window.speechSynthesis.pause();
    setIsPlaying(false);
  };

  const resume = () => {
    window.speechSynthesis.resume();
    setIsPlaying(true);
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setAudioVisible(false);
  };

  const skipForward = () => {
    if (currentIndex < texts.length - 1) {
      const next = currentIndex + 1;
      setCurrentIndex(next);
      speak(next, texts, speed, selectedVoice);
    }
  };

  const skipBackward = () => {
    if (currentIndex > 0) {
      const prev = currentIndex - 1;
      setCurrentIndex(prev);
      speak(prev, texts, speed, selectedVoice);
    } else {
      speak(0, texts, speed, selectedVoice);
    }
  };

  useEffect(() => {
    if (isPlaying && texts.length > 0) {
      speak(currentIndex, texts, speed, selectedVoice);
    }
  }, [speed, selectedVoice]);

  const progress = texts.length > 0 ? currentIndex / texts.length : 0;

  return (
    <AudioContext.Provider value={{
      isPlaying, title, subtitle, progress, play, pause, resume, stop, skipForward, skipBackward,
      speed, setSpeed, voices, selectedVoice, setSelectedVoice, isAudioVisible, currentIndex, texts
    }}>
      {children}
    </AudioContext.Provider>
  );
};

const CrossIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 2v20M7 7h10" />
  </svg>
);

const ScrollIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M4 6V4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2" />
    <path d="M4 6h16" />
    <path d="M4 20h16" />
  </svg>
);

const LoadingScreen = ({
  onComplete,
}: {
  onComplete: () => void;
  key?: string;
}) => {
  useEffect(() => {
    const timer = setTimeout(onComplete, 3000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-gradient-bible flex flex-col items-center justify-center z-50"
    >
      <h1 className="text-5xl font-bold text-bible-gold text-glow mb-12">
        Bíblia Digital
      </h1>
      <div className="relative w-48 h-48 mb-12 animate-pulse">
        <div className="absolute inset-0 bg-bible-surface rounded-xl shadow-2xl border border-bible-gold/20 flex items-center justify-center overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-bible-glow/40 to-transparent blur-xl"></div>
          <CrossIcon className="w-16 h-16 text-bible-gold opacity-80" />
        </div>
      </div>
      <p className="text-2xl text-bible-gold mb-4">Carregando...</p>
      <p className="text-sm text-bible-gold/70 text-center max-w-xs">
        caminhando com deus até os últimos dias
      </p>
    </motion.div>
  );
};

const HomeScreen = ({
  navigate,
}: {
  navigate: (screen: Screen) => void;
  key?: string;
}) => {
  const { play } = useAudio();

  const handleVerseOfTheDay = () => {
    play("Versículo do Dia", "João 3:16", ["Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna."]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="min-h-screen bg-gradient-bible flex flex-col items-center pt-16 px-6 pb-32"
    >
      <h1 className="text-4xl font-bold text-bible-gold text-glow mb-10">
        Bíblia Digital
      </h1>

      <div className="relative w-40 h-48 mb-12">
        <div className="absolute inset-0 bg-bible-surface rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-bible-gold/10 flex items-center justify-center overflow-hidden transform perspective-1000 rotate-y-12">
          <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-bible-glow/30 to-transparent blur-md"></div>
          <CrossIcon className="w-12 h-12 text-black/50" />
        </div>
      </div>

      <div className="w-full max-w-md space-y-4">
        <button
          onClick={() => navigate("bible")}
          className="w-full glass-panel rounded-2xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors"
        >
          <div className="flex items-center gap-4">
            <CrossIcon className="w-6 h-6" />
            <span className="text-lg">A Sagrada Bíblia</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>

        <button
          onClick={() => navigate("teachings")}
          className="w-full glass-panel rounded-2xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors"
        >
          <div className="flex items-center gap-4">
            <ScrollIcon className="w-6 h-6" />
            <span className="text-lg">Ensinamentos e Teologias</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>

        <button
          onClick={() => navigate("hebrew")}
          className="w-full glass-panel rounded-2xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors"
        >
          <div className="flex items-center gap-4">
            <span className="text-2xl font-bold leading-none">ש</span>
            <span className="text-lg">Bíblia em Hebraico</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>

        <button
          onClick={() => navigate("prayers")}
          className="w-full glass-panel rounded-2xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors"
        >
          <div className="flex items-center gap-4">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-6 h-6"
            >
              <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
              <path d="M12 17v-6" />
              <path d="M9 14l3-3 3 3" />
            </svg>
            <span className="text-lg">Orações Diárias</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
      </div>

      <p className="mt-12 text-sm text-bible-gold/70 text-center max-w-xs">
        caminhando com deus até os últimos dias
      </p>

      <button onClick={handleVerseOfTheDay} className="fixed bottom-24 right-6 w-14 h-14 bg-bible-surface border border-bible-gold/30 rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(255,215,0,0.3)] hover:scale-105 transition-transform z-40">
        <Volume2 className="w-6 h-6 text-bible-gold" />
      </button>

      <button
        onClick={() => navigate("playlists")}
        className="mt-6 flex items-center gap-2 text-bible-gold/80 hover:text-bible-gold transition-colors"
      >
        <ListMusic className="w-5 h-5" />
        <span>Minhas Playlists</span>
      </button>
    </motion.div>
  );
};

const BibleScreen = ({
  navigate,
  onSelectBook,
}: {
  navigate: (screen: Screen) => void;
  onSelectBook: (book: BibleBook) => void;
  key?: string;
}) => {
  const [tab, setTab] = useState<'OT' | 'NT'>('OT');
  const filteredBooks = BIBLE_BOOKS.filter(b => b.testament === tab);

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="min-h-screen bg-gradient-bible flex flex-col pt-12 px-6 pb-32"
    >
      <div className="flex items-center justify-center mb-8 relative">
        <button
          onClick={() => navigate("home")}
          className="absolute left-0 text-bible-gold/70 hover:text-bible-gold"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <h1 className="text-3xl font-bold text-bible-gold text-glow text-center">
          A Sagrada Bíblia
        </h1>
      </div>

      <div className="flex bg-bible-surface rounded-lg p-1 mb-6">
        <button
          onClick={() => setTab('OT')}
          className={`flex-1 py-2 text-sm font-bold rounded-md transition-colors ${tab === 'OT' ? 'bg-bible-gold text-bible-bg' : 'text-bible-gold/70'}`}
        >
          Antigo Testamento
        </button>
        <button
          onClick={() => setTab('NT')}
          className={`flex-1 py-2 text-sm font-bold rounded-md transition-colors ${tab === 'NT' ? 'bg-bible-gold text-bible-bg' : 'text-bible-gold/70'}`}
        >
          Novo Testamento
        </button>
      </div>

      <div className="space-y-3 overflow-y-auto pb-20">
        {filteredBooks.map((book, idx) => (
          <div
            key={idx}
            className="glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors cursor-pointer"
            onClick={() => onSelectBook(book)}
          >
            <div className="flex items-center gap-4">
              <span className="text-2xl">{book.icon}</span>
              <span className="text-lg">{book.name}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs text-bible-gold/50 mr-2">{book.chapters} cap.</span>
              <ChevronRight className="w-5 h-5 opacity-50" />
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

const BookScreen = ({
  navigate,
  book,
  onSelectChapter,
}: {
  navigate: (screen: Screen) => void;
  book: BibleBook;
  onSelectChapter: (chapter: number) => void;
  key?: string;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="min-h-screen bg-gradient-bible flex flex-col pt-12 px-6 pb-32"
    >
      <div className="flex items-center justify-center mb-8 relative">
        <button
          onClick={() => navigate("bible")}
          className="absolute left-0 text-bible-gold/70 hover:text-bible-gold"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <h1 className="text-2xl font-bold text-bible-gold text-glow text-center">
          {book.name}
        </h1>
      </div>

      <div className="flex flex-col items-center mb-8">
        <span className="text-5xl mb-4">{book.icon}</span>
        <h2 className="text-lg text-bible-gold/70">Selecione o Capítulo</h2>
      </div>

      <div className="grid grid-cols-5 gap-3 pb-20">
        {Array.from({ length: book.chapters }).map((_, i) => (
          <button
            key={i}
            onClick={() => onSelectChapter(i + 1)}
            className="aspect-square glass-panel rounded-lg flex items-center justify-center text-bible-gold hover:bg-bible-gold hover:text-bible-bg transition-colors font-bold text-lg"
          >
            {i + 1}
          </button>
        ))}
      </div>
    </motion.div>
  );
};

const ChapterScreen = ({
  navigate,
  book,
  chapter,
  onSelectChapter,
}: {
  navigate: (screen: Screen) => void;
  book: BibleBook;
  chapter: number;
  onSelectChapter: (chapter: number) => void;
  key?: string;
}) => {
  const { play, isAudioVisible, title, currentIndex } = useAudio();
  const [verses, setVerses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChapter = async () => {
      setLoading(true);
      try {
        const res = await fetch(`https://bible-api.com/${book.apiName}+${chapter}?translation=almeida`);
        const data = await res.json();
        if (data.verses) {
          setVerses(data.verses.map((v: any) => v.text.trim()));
        } else {
          setVerses(["Capítulo não encontrado."]);
        }
      } catch (e) {
        console.error(e);
        setVerses(["Erro ao carregar o capítulo. Verifique sua conexão."]);
      } finally {
        setLoading(false);
      }
    };
    fetchChapter();
  }, [book, chapter]);

  const handlePlayChapter = () => {
    if (verses.length > 0) {
      play(`${book.name} ${chapter}`, `Capítulo ${chapter}`, verses);
    }
  };

  const isCurrentChapterPlaying = isAudioVisible && title === `${book.name} ${chapter}`;

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="min-h-screen bg-gradient-bible flex flex-col pt-12 px-6 pb-48"
    >
      <div className="flex items-center justify-center mb-6 relative">
        <button
          onClick={() => navigate("book")}
          className="absolute left-0 text-bible-gold/70 hover:text-bible-gold"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <h1 className="text-2xl font-bold text-bible-gold text-glow text-center">
          {book.name} {chapter}
        </h1>
      </div>

      <div className="flex flex-col items-center mb-8">
        <button onClick={handlePlayChapter} disabled={loading} className="mt-4 flex items-center gap-2 px-4 py-2 bg-bible-surface border border-bible-gold/30 rounded-full text-sm text-bible-gold hover:bg-bible-gold/10 transition-colors disabled:opacity-50">
          <Volume2 className="w-4 h-4" /> Ouvir Capítulo
        </button>
      </div>

      <div className="space-y-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-bible-gold/50">
            <Loader2 className="w-8 h-8 animate-spin mb-4" />
            <p>Carregando versículos...</p>
          </div>
        ) : (
          verses.map((verse, idx) => (
            <div key={idx} className="flex gap-4">
              <span className="text-bible-gold/50 font-bold mt-1">{idx + 1}</span>
              <p
                className={`text-lg leading-relaxed transition-colors duration-300 ${isCurrentChapterPlaying && currentIndex === idx ? "text-bible-gold text-glow font-semibold" : "text-bible-gold/90"}`}
              >
                {verse}
              </p>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center justify-between mt-12 text-bible-gold/70 border-t border-bible-gold/10 pt-6">
        <button 
          onClick={() => chapter > 1 && onSelectChapter(chapter - 1)}
          className={`flex items-center gap-2 hover:text-bible-gold ${chapter === 1 ? 'opacity-30 cursor-not-allowed' : ''}`}
          disabled={chapter === 1}
        >
          <ChevronLeft className="w-5 h-5" /> Anterior
        </button>
        <span>{chapter} de {book.chapters}</span>
        <button 
          onClick={() => chapter < book.chapters && onSelectChapter(chapter + 1)}
          className={`flex items-center gap-2 hover:text-bible-gold ${chapter === book.chapters ? 'opacity-30 cursor-not-allowed' : ''}`}
          disabled={chapter === book.chapters}
        >
          Próximo <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </motion.div>
  );
};

const HebrewScreen = ({
  navigate,
}: {
  navigate: (screen: Screen) => void;
  key?: string;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="min-h-screen bg-gradient-bible flex flex-col pt-12 px-6 pb-32"
    >
      <div className="flex items-center justify-center mb-8 relative">
        <button
          onClick={() => navigate("home")}
          className="absolute left-0 text-bible-gold/70 hover:text-bible-gold"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <h1 className="text-3xl font-bold text-bible-gold text-glow text-center">
          Bíblia em Hebraico
        </h1>
      </div>

      <div className="flex flex-col items-center mb-12">
        <div className="w-32 h-40 bg-bible-surface rounded-md relative flex items-center justify-center shadow-2xl border border-bible-gold/20">
          <div className="absolute -left-2 top-0 bottom-0 w-4 bg-gradient-to-r from-yellow-700 to-yellow-500 rounded-l-md"></div>
          <div className="absolute -right-2 top-0 bottom-0 w-4 bg-gradient-to-l from-yellow-700 to-yellow-500 rounded-r-md"></div>
          <div className="text-bible-gold text-center">
            <p className="text-xs opacity-50">בְּרֵאשִׁית</p>
            <p className="text-xs opacity-50">שְׁמוֹת</p>
            <p className="text-xs opacity-50">וַיִּקְרָא</p>
            <div className="my-2 text-glow font-bold text-lg">הישטויוה</div>
            <p className="text-xs opacity-50">בְּמִדְבַּר</p>
            <p className="text-xs opacity-50">דְּבָרִים</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 border border-bible-gold/30 rounded flex items-center justify-center">
              <span className="text-xs">✡️</span>
            </div>
            <span className="text-xl">(Torah) תורה</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 border border-bible-gold/30 rounded flex items-center justify-center">
              <span className="text-xs">📜</span>
            </div>
            <span className="text-xl">(Nevi'im) נביאים</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 border border-bible-gold/30 rounded flex items-center justify-center">
              <span className="text-xs">📖</span>
            </div>
            <span className="text-xl">(Ketuvim) כתובים</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
      </div>

      <p className="mt-16 text-center text-bible-gold text-xl font-bold">
        "בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ"
      </p>
    </motion.div>
  );
};

const TeachingsScreen = ({
  navigate,
}: {
  navigate: (screen: Screen) => void;
  key?: string;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="min-h-screen bg-gradient-bible flex flex-col pt-12 px-6 pb-32"
    >
      <div className="flex items-center justify-center mb-8 relative">
        <button
          onClick={() => navigate("home")}
          className="absolute left-0 text-bible-gold/70 hover:text-bible-gold"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <h1 className="text-3xl font-bold text-bible-gold text-glow text-center leading-tight">
          Ensinamentos e<br />
          Teologias
        </h1>
      </div>

      <div className="flex flex-col items-center mb-8">
        <div className="relative w-24 h-24 mb-4">
          <ScrollIcon className="w-full h-full text-bible-gold icon-glow" />
          <div className="absolute bottom-0 right-0 text-orange-500">
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-10 h-10 icon-glow"
            >
              <path d="M12 2c0 0-5 4-5 10a5 5 0 0 0 10 0c0-6-5-10-5-10zm0 14a3 3 0 0 1-3-3c0-2 3-5 3-5s3 3 3 5a3 3 0 0 1-3 3z" />
            </svg>
          </div>
        </div>
        <p className="text-bible-gold/80">Estudos por Livro</p>
      </div>

      <div className="space-y-3">
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <div className="flex items-center gap-4">
            <span className="text-2xl">✝️</span>
            <span className="text-lg">Gênesis - A Criação</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <div className="flex items-center gap-4">
            <span className="text-2xl">🦯</span>
            <span className="text-lg">Salmos - Louvor e Fé</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <div className="flex items-center gap-4">
            <span className="text-2xl">👁️</span>
            <span className="text-lg">Mateus - O Evangelho</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors border-bible-gold/30 bg-bible-surface-light">
          <div className="flex items-center gap-4">
            <span className="text-2xl">🕊️</span>
            <span className="text-lg">Apocalipse - Profecias</span>
          </div>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
      </div>

      <p className="mt-8 text-center text-sm text-bible-gold/70 max-w-xs mx-auto">
        Estudos para educação cristã e melhor interpretação da palavra
      </p>
    </motion.div>
  );
};

const PlaylistsScreen = ({
  navigate,
}: {
  navigate: (screen: Screen) => void;
  key?: string;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="min-h-screen bg-gradient-bible flex flex-col pt-12 px-6 pb-48"
    >
      <div className="flex items-center justify-center mb-8 relative">
        <button
          onClick={() => navigate("home")}
          className="absolute left-0 text-bible-gold/70 hover:text-bible-gold"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <h1 className="text-3xl font-bold text-bible-gold text-glow text-center">
          Minhas Playlists
        </h1>
      </div>

      <button className="w-full border border-dashed border-bible-gold/50 rounded-xl p-4 flex items-center justify-center gap-2 text-bible-gold hover:bg-bible-gold/10 transition-colors mb-6">
        <span className="text-2xl">+</span>
        <span>Criar Nova Playlist</span>
      </button>

      <div className="space-y-4">
        <div className="glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-bible-surface rounded-lg flex items-center justify-center border border-bible-gold/20">
              <ListMusic className="w-6 h-6 text-bible-gold" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Devocional Matinal</h3>
              <p className="text-xs text-bible-gold/60">12 itens • 45 min</p>
            </div>
          </div>
          <button className="w-10 h-10 bg-bible-gold text-bible-bg rounded-full flex items-center justify-center">
            <Play className="w-5 h-5 ml-1" />
          </button>
        </div>

        <div className="glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-bible-surface rounded-lg flex items-center justify-center border border-bible-gold/20">
              <ListMusic className="w-6 h-6 text-bible-gold" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Estudo de Gênesis</h3>
              <p className="text-xs text-bible-gold/60">50 itens • 3h 20m</p>
            </div>
          </div>
          <button className="w-10 h-10 bg-bible-gold text-bible-bg rounded-full flex items-center justify-center">
            <Play className="w-5 h-5 ml-1" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const PrayersScreen = ({
  navigate,
}: {
  navigate: (screen: Screen) => void;
  key?: string;
}) => {
  const { play } = useAudio();
  const prayerText = "Senhor, agradeço por mais este dia de vida. Que a Tua paz, que excede todo o entendimento, guarde o meu coração e a minha mente em Cristo Jesus. Guia os meus passos e ilumina o meu caminho. Amém.";

  const handlePlayPrayer = () => {
    play("Oração do Dia", "10 de Março - Gratidão e Paz", [prayerText]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="min-h-screen bg-gradient-bible flex flex-col pt-12 px-6 pb-48"
    >
      <div className="flex items-center justify-center mb-8 relative">
        <button
          onClick={() => navigate("home")}
          className="absolute left-0 text-bible-gold/70 hover:text-bible-gold"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
        <h1 className="text-3xl font-bold text-bible-gold text-glow text-center">
          Orações Diárias
        </h1>
      </div>

      <div className="glass-panel rounded-2xl p-6 mb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-bible-glow/10 rounded-full blur-2xl"></div>
        <h2 className="text-xl font-bold text-bible-gold mb-2">
          Oração do Dia
        </h2>
        <p className="text-sm text-bible-gold/70 mb-4">
          10 de Março - Gratidão e Paz
        </p>
        <p className="text-bible-gold/90 italic mb-6">
          "{prayerText}"
        </p>
        <div className="flex items-center justify-between">
          <button onClick={handlePlayPrayer} className="flex items-center gap-2 text-sm text-bible-gold hover:text-white transition-colors">
            <Volume2 className="w-4 h-4" /> Ouvir Oração
          </button>
          <button className="flex items-center gap-2 text-sm text-bible-gold hover:text-white transition-colors">
            <Heart className="w-4 h-4" /> Favoritar
          </button>
        </div>
      </div>

      <h3 className="text-lg font-bold text-bible-gold mb-4">
        Orações Recentes
      </h3>
      <div className="space-y-3">
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <span className="text-md">Oração por Proteção</span>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <span className="text-md">Oração pela Família</span>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
        <button className="w-full glass-panel rounded-xl p-4 flex items-center justify-between text-bible-gold hover:bg-bible-surface-light transition-colors">
          <span className="text-md">Oração de Arrependimento</span>
          <ChevronRight className="w-5 h-5 opacity-50" />
        </button>
      </div>
    </motion.div>
  );
};

const GlobalAudioPlayer = () => {
  const { isPlaying, title, subtitle, progress, pause, resume, skipForward, skipBackward, speed, setSpeed, voices, selectedVoice, setSelectedVoice, stop } = useAudio();
  const [showSettings, setShowSettings] = useState(false);

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className="fixed bottom-20 left-4 right-4 glass-panel rounded-2xl p-4 flex flex-col gap-2 z-40 shadow-2xl border border-bible-gold/20"
    >
      <div className="flex items-center justify-between text-bible-gold">
        <div className="flex flex-col flex-1 overflow-hidden">
          <span className="font-bold text-sm truncate">{title}</span>
          <span className="text-xs text-bible-gold/70 truncate">{subtitle}</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowSettings(!showSettings)} className="p-2 hover:bg-white/10 rounded-full">
            <Settings className="w-4 h-4" />
          </button>
          <button onClick={skipBackward}>
            <SkipBack className="w-5 h-5" />
          </button>
          <button onClick={isPlaying ? pause : resume} className="w-10 h-10 bg-bible-gold text-bible-bg rounded-full flex items-center justify-center">
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
          </button>
          <button onClick={skipForward}>
            <SkipForward className="w-5 h-5" />
          </button>
          <button onClick={stop} className="p-2 hover:bg-white/10 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <div className="w-full bg-bible-surface-light h-1 rounded-full mt-2 overflow-hidden">
        <div className="bg-bible-gold h-1 rounded-full transition-all duration-300" style={{ width: `${progress * 100}%` }}></div>
      </div>

      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 pt-4 border-t border-bible-gold/20 flex flex-col gap-4 overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-bible-gold/80">Velocidade</span>
              <div className="flex gap-2">
                {[0.5, 1, 1.5, 2].map(s => (
                  <button 
                    key={s} 
                    onClick={() => setSpeed(s)}
                    className={`px-2 py-1 text-xs rounded ${speed === s ? 'bg-bible-gold text-bible-bg font-bold' : 'bg-bible-surface border border-bible-gold/30 text-bible-gold'}`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-bible-gold/80">Voz</span>
              <select 
                className="bg-bible-surface border border-bible-gold/30 text-bible-gold text-xs rounded p-1 max-w-[150px]"
                value={selectedVoice?.name || ''}
                onChange={(e) => {
                  const v = voices.find(voice => voice.name === e.target.value);
                  if (v) setSelectedVoice(v);
                }}
              >
                {voices.map(v => (
                  <option key={v.name} value={v.name}>{v.name}</option>
                ))}
              </select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const BottomNav = ({
  current,
  navigate,
}: {
  current: Screen;
  navigate: (screen: Screen) => void;
}) => {
  if (current === "loading") return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-16 bg-bible-surface border-t border-bible-gold/10 flex items-center justify-around px-6 z-50">
      <button
        onClick={() => navigate("home")}
        className={`p-2 ${current === "home" ? "text-bible-gold" : "text-bible-gold/50"}`}
      >
        <Home className="w-6 h-6" />
      </button>
      <button
        onClick={() => navigate("bible")}
        className={`p-2 ${current === "bible" || current === "chapter" ? "text-bible-gold" : "text-bible-gold/50"}`}
      >
        <BookOpen className="w-6 h-6" />
      </button>
      <button
        onClick={() => navigate("playlists")}
        className={`p-2 ${current === "playlists" ? "text-bible-gold" : "text-bible-gold/50"}`}
      >
        <ListMusic className="w-6 h-6" />
      </button>
      <button className="p-2 text-bible-gold/50">
        <Settings className="w-6 h-6" />
      </button>
    </div>
  );
};

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("loading");
  const [showAudioPlayer, setShowAudioPlayer] = useState(false);
  const [selectedBook, setSelectedBook] = useState<BibleBook | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<number>(1);

  useEffect(() => {
    if (["chapter", "playlists", "prayers"].includes(currentScreen)) {
      setShowAudioPlayer(true);
    } else {
      setShowAudioPlayer(false);
    }
  }, [currentScreen]);

  return (
    <AudioProvider>
      <div className="relative min-h-screen bg-bible-bg text-bible-gold font-serif overflow-hidden">
        <AnimatePresence mode="wait">
          {currentScreen === "loading" && (
            <LoadingScreen
              key="loading"
              onComplete={() => setCurrentScreen("home")}
            />
          )}
          {currentScreen === "home" && (
            <HomeScreen key="home" navigate={setCurrentScreen} />
          )}
          {currentScreen === "bible" && (
            <BibleScreen 
              key="bible" 
              navigate={setCurrentScreen} 
              onSelectBook={(b) => { setSelectedBook(b); setCurrentScreen("book"); }} 
            />
          )}
          {currentScreen === "book" && selectedBook && (
            <BookScreen 
              key="book" 
              navigate={setCurrentScreen} 
              book={selectedBook} 
              onSelectChapter={(c) => { setSelectedChapter(c); setCurrentScreen("chapter"); }} 
            />
          )}
          {currentScreen === "chapter" && selectedBook && (
            <ChapterScreen 
              key="chapter" 
              navigate={setCurrentScreen} 
              book={selectedBook} 
              chapter={selectedChapter} 
              onSelectChapter={setSelectedChapter}
            />
          )}
          {currentScreen === "hebrew" && (
            <HebrewScreen key="hebrew" navigate={setCurrentScreen} />
          )}
          {currentScreen === "teachings" && (
            <TeachingsScreen key="teachings" navigate={setCurrentScreen} />
          )}
          {currentScreen === "prayers" && (
            <PrayersScreen key="prayers" navigate={setCurrentScreen} />
          )}
          {currentScreen === "playlists" && (
            <PlaylistsScreen key="playlists" navigate={setCurrentScreen} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showAudioPlayer && <GlobalAudioPlayer />}
        </AnimatePresence>

        <BottomNav current={currentScreen} navigate={setCurrentScreen} />
      </div>
    </AudioProvider>
  );
}
