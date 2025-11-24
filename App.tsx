import React, { useState, useEffect } from 'react';
import { Camera, Plus, Loader2, Sparkles, Image as ImageIcon } from 'lucide-react';
import { CameraView } from './components/CameraView';
import { ResultView } from './components/ResultView';
import { HistoryList } from './components/HistoryList';
import { extractTextFromImage } from './services/gemini';
import { AppState, ScanResult } from './types';

// Storage key for local history
const HISTORY_KEY = 'textscan_history';

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [currentResult, setCurrentResult] = useState<ScanResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load history on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  // Save history on change
  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [history]);

  const processImage = async (imageData: string) => {
    setAppState(AppState.PROCESSING);
    setErrorMsg(null);
    try {
      const text = await extractTextFromImage(imageData);
      const newResult: ScanResult = {
        id: crypto.randomUUID(),
        text,
        timestamp: Date.now(),
        imageUrl: imageData
      };
      
      setCurrentResult(newResult);
      setHistory(prev => [newResult, ...prev]);
      setAppState(AppState.RESULT);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process image");
      setAppState(AppState.ERROR);
    }
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        processImage(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const renderContent = () => {
    switch (appState) {
      case AppState.CAMERA:
        return (
          <CameraView 
            onCapture={processImage} 
            onClose={() => setAppState(AppState.IDLE)} 
            onFileUpload={handleFileUpload}
          />
        );

      case AppState.PROCESSING:
        return (
          <div className="flex flex-col items-center justify-center h-full bg-slate-50 px-6 text-center animate-in fade-in duration-300">
            <div className="relative mb-8">
                <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse"></div>
                <div className="bg-white p-6 rounded-2xl shadow-xl relative z-10 border border-slate-100">
                     <Sparkles size={48} className="text-blue-600 animate-spin-slow" />
                </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Analyzing Text</h2>
            <p className="text-slate-500 max-w-xs">
              Gemini AI is reading the content of your image. This usually takes just a few seconds...
            </p>
          </div>
        );

      case AppState.RESULT:
        return currentResult ? (
          <ResultView 
            result={currentResult} 
            onBack={() => setAppState(AppState.IDLE)} 
          />
        ) : null;

      case AppState.ERROR:
        return (
           <div className="flex flex-col items-center justify-center h-full bg-slate-50 p-6 text-center">
             <div className="bg-red-100 p-4 rounded-full mb-4">
                <Loader2 size={32} className="text-red-500" />
             </div>
             <h2 className="text-xl font-bold text-slate-800 mb-2">Something went wrong</h2>
             <p className="text-slate-600 mb-6">{errorMsg}</p>
             <button 
                onClick={() => setAppState(AppState.IDLE)}
                className="px-6 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
             >
                Go Back
             </button>
           </div>
        );

      case AppState.IDLE:
      default:
        return (
          <div className="flex flex-col h-full bg-slate-50">
            {/* Header */}
            <header className="px-6 py-6 bg-white border-b border-slate-100 sticky top-0 z-10">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">TextScan AI</h1>
                        <p className="text-sm text-slate-500">Convert images to text instantly</p>
                    </div>
                    {/* Only show upload icon in header if history isn't empty (to avoid clutter when empty state shows buttons) */}
                    {history.length > 0 && (
                        <label className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full cursor-pointer transition-colors text-slate-700">
                             <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
                             <ImageIcon size={20} />
                        </label>
                    )}
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-4 md:p-6 max-w-2xl mx-auto w-full">
              <HistoryList 
                items={history} 
                onSelect={(item) => {
                    setCurrentResult(item);
                    setAppState(AppState.RESULT);
                }} 
                onDelete={deleteHistoryItem}
              />
            </main>

            {/* Floating Action Button (FAB) */}
            <div className="absolute bottom-6 right-6 md:bottom-10 md:right-10 z-20">
               <button 
                  onClick={() => setAppState(AppState.CAMERA)}
                  className="group flex items-center justify-center w-16 h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg shadow-blue-600/30 transition-all hover:scale-105 active:scale-95"
               >
                  <Camera size={28} />
                  <span className="sr-only">Scan New</span>
               </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="h-screen w-full max-w-md mx-auto bg-white shadow-2xl overflow-hidden relative sm:border-x sm:border-slate-200">
      {renderContent()}
    </div>
  );
}

export default App;