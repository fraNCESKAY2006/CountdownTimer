
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { TimeLeft } from './types';
import TimeUnit from './components/TimeUnit';
import ClipboardIcon from './components/icons/ClipboardIcon';
import CheckIcon from './components/icons/CheckIcon';

const App: React.FC = () => {
  const [targetDate, setTargetDate] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);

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

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const dateFromUrl = urlParams.get('date');
    if (dateFromUrl) {
      const decodedDate = decodeURIComponent(dateFromUrl);
      const validDate = new Date(decodedDate);
      if (!isNaN(validDate.getTime())) {
        // Format to YYYY-MM-DDTHH:mm which is what datetime-local input expects
        const year = validDate.getFullYear();
        const month = String(validDate.getMonth() + 1).padStart(2, '0');
        const day = String(validDate.getDate()).padStart(2, '0');
        const hours = String(validDate.getHours()).padStart(2, '0');
        const minutes = String(validDate.getMinutes()).padStart(2, '0');
        setTargetDate(`${year}-${month}-${day}T${hours}:${minutes}`);
      }
    }
  }, []);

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
      } else {
        clearInterval(timer);
        setTimeLeft(null);
      }
    }, 1000);

    // Initial calculation
    const initialTimeLeft = calculateTimeLeft(endDate);
    if (initialTimeLeft) {
        setTimeLeft(initialTimeLeft);
    }

    return () => clearInterval(timer);
  }, [targetDate, calculateTimeLeft]);

  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setTargetDate(event.target.value);
  };

  const handleShare = () => {
    if (!targetDate) return;
    const shareableLink = `${window.location.origin}${window.location.pathname}?date=${encodeURIComponent(targetDate)}`;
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
          Set a future date and time to start the countdown. Then share it with your friends!
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
          <input
            type="datetime-local"
            value={targetDate}
            onChange={handleDateChange}
            min={minDateTime}
            className="w-full sm:w-auto bg-gray-800 text-white border-2 border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
          />
        </div>
        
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
