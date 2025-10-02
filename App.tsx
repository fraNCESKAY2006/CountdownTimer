import React, { useState, useEffect, useCallback, useMemo } from 'react';

// --- Types ---
type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

// --- Placeholder components ---
const TimeUnit = ({ value, label }: { value: number; label: string }) => (
  <div className="flex flex-col items-center bg-gray-800/50 rounded-lg p-4 shadow">
    <span className="text-3xl font-bold">{value}</span>
    <span className="text-sm text-gray-400">{label}</span>
  </div>
);

const ClipboardIcon = () => <span role="img" aria-label="clipboard">📋</span>;
const CheckIcon = () => <span role="img" aria-label="check">✅</span>;

const App: React.FC = () => {
  const [targetDate, setTargetDate] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  // --- Audio ---
  const tickSfx = useMemo(() => {
    if (typeof Audio !== "undefined") {
      const audio = new Audio("https://upload.wikimedia.org/wikipedia/commons/5/56/Clock_ticking.ogg"); // shorter tick
      audio.volume = 1.0;
      return audio;
    }
    return null;
  }, []);

  const finishSfx = useMemo(() => {
    if (typeof Audio !== "undefined") {
      const audio = new Audio("https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3");
      audio.volume = 0.7;
      audio.loop = false;
      return audio;
    }
    return null;
  }, []);

  // Unlock audio on first interaction
  const enableSound = useCallback(() => {
    if (soundEnabled) return;
    setSoundEnabled(true);

    [tickSfx, finishSfx].forEach((audio) => {
      if (audio) {
        audio.play().catch(() => {});
        audio.pause();
        audio.currentTime = 0;
      }
    });
  }, [soundEnabled, tickSfx, finishSfx]);

  // --- Timer logic ---
  const calculateTimeLeft = useCallback((end: Date): TimeLeft | null => {
    const difference = end.getTime() - new Date().getTime();
    if (difference > 0) {
      setIsFinished(false);
      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    } else {
      setIsFinished(true);
      return null;
    }
  }, []);

  // Load from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const dateFromUrl = urlParams.get("date");
    const reasonFromUrl = urlParams.get("reason");

    if (reasonFromUrl) setReason(decodeURIComponent(reasonFromUrl));

    if (dateFromUrl) {
      const decodedDate = decodeURIComponent(dateFromUrl);
      const validDate = new Date(decodedDate);
      if (!isNaN(validDate.getTime())) {
        const year = validDate.getFullYear();
        const month = String(validDate.getMonth() + 1).padStart(2, "0");
        const day = String(validDate.getDate()).padStart(2, "0");
        const hours = String(validDate.getHours()).padStart(2, "0");
        const minutes = String(validDate.getMinutes()).padStart(2, "0");
        setTargetDate(`${year}-${month}-${day}T${hours}:${minutes}`);
      }
    }
  }, []);

  // Main countdown effect
  useEffect(() => {
    if (!targetDate) {
      setTimeLeft(null);
      setIsFinished(false);
      return;
    }

    const endDate = new Date(targetDate);
    if (isNaN(endDate.getTime())) return;

    const timer = setInterval(() => {
      const newTimeLeft = calculateTimeLeft(endDate);
      if (newTimeLeft) {
        setTimeLeft(newTimeLeft);
        if (soundEnabled) {
          tickSfx!.currentTime = 0;
          tickSfx?.play().catch(() => {});
        }
      } else {
        clearInterval(timer);
        setTimeLeft(null);
      }
    }, 1000);

    setTimeLeft(calculateTimeLeft(endDate));
    return () => clearInterval(timer);
  }, [targetDate, calculateTimeLeft, tickSfx, soundEnabled]);

  // Play finish sound for 10s, then reset app
  useEffect(() => {
    if (isFinished && targetDate && soundEnabled) {
      // Stop ticking immediately
      tickSfx?.pause();
      if (tickSfx) tickSfx.currentTime = 0;

      // Play finish music
      finishSfx?.play().catch(() => {});

      // After 10s → stop music & reset state
      const timeout = setTimeout(() => {
        finishSfx?.pause();
        if (finishSfx) finishSfx.currentTime = 0;

        // Reset app state so user can enter a new countdown
        setTargetDate("");
        setReason("");
        setTimeLeft(null);
        setIsFinished(false);
      }, 10000);

      return () => clearTimeout(timeout);
    }
  }, [isFinished, targetDate, soundEnabled, tickSfx, finishSfx]);

  // Handlers
  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setTargetDate(event.target.value);
    enableSound();
  };

  const handleShare = () => {
    enableSound();
    if (!targetDate) return;
    const params = new URLSearchParams();
    params.set("date", targetDate);
    if (reason.trim()) params.set("reason", reason.trim());
    const shareableLink = `${window.location.origin}${window.location.pathname}?${params.toString()}`;

    navigator.clipboard.writeText(shareableLink).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  };

  const minDateTime = useMemo(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4 font-sans bg-gradient-to-br from-gray-800 via-gray-900 to-black">
      <main className="w-full max-w-2xl mx-auto bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl shadow-2xl p-6 md:p-10 text-center">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 mb-4">
          Tiny Countdown Timer
        </h1>
        <p className="text-gray-300 mb-8 max-w-md mx-auto">
          Set a future date, time, and a reason for your countdown. Then share it!
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
          <input
            type="datetime-local"
            value={targetDate}
            onChange={handleDateChange}
            min={minDateTime}
            aria-label="Target date and time"
            className="w-full sm:w-auto bg-gray-800 text-white border-2 border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
          />
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., New Year's Eve"
            aria-label="Reason for countdown"
            className="w-full sm:w-auto bg-gray-800 text-white border-2 border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
          />
        </div>

        {reason && (timeLeft || isFinished) && (
          <h2 className="text-2xl md:text-3xl font-semibold text-gray-200 mb-6 animate-pop-in">
            {reason}
          </h2>
        )}

        {timeLeft && !isFinished && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 md:gap-6 mb-8">
            <TimeUnit value={timeLeft.days} label="Days" />
            <TimeUnit value={timeLeft.hours} label="Hours" />
            <TimeUnit value={timeLeft.minutes} label="Minutes" />
            <TimeUnit value={timeLeft.seconds} label="Seconds" />
          </div>
        )}

        {isFinished && targetDate && (
          <div className="my-8 p-8 bg-green-500/10 border border-green-500/30 rounded-xl">
            <p className="text-4xl font-bold text-green-300 animate-pop-in">🎉 Countdown Finished! 🎉</p>
          </div>
        )}

        {!timeLeft && !isFinished && targetDate && (
          <div className="my-8 p-8 bg-gray-800 rounded-xl">
            <p className="text-2xl font-medium text-gray-400">Waiting for a valid future date...</p>
          </div>
        )}

        <button
          onClick={handleShare}
          disabled={!targetDate || isFinished}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg shadow-lg hover:scale-105 transform transition-transform duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
        >
          {linkCopied ? (
            <>
              <CheckIcon /> Copied!
            </>
          ) : (
            <>
              <ClipboardIcon /> Generate Share Link
            </>
          )}
        </button>
      </main>
      <footer className="mt-8 text-gray-500 text-sm">
        <p>Created with passion by a world-class React engineer.</p>
      </footer>
    </div>
  );
};

export default App;