import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, Upload, RefreshCw, Clock, Sparkles, ChevronRight, History, ArrowLeft, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeTimeTraveler, generateHistoricalPhoto } from './services/geminiService';
import { cn } from './utils';

type AppState = 'capture' | 'select-era' | 'processing' | 'result';

interface Era {
  id: string;
  name: string;
  description: string;
  imagePrompt: string;
  color: string;
}

const ERAS: Era[] = [
  { id: 'egypt', name: 'Ancient Egypt', description: 'Pharaohs, pyramids, and papyrus.', imagePrompt: 'Ancient Egypt, wearing pharaoh or noble Egyptian clothing, desert background with pyramids', color: 'bg-amber-600' },
  { id: 'medieval', name: 'Medieval Europe', description: 'Knights, castles, and chivalry.', imagePrompt: 'Medieval Europe, wearing knight armor or royal medieval clothing, castle background', color: 'bg-stone-600' },
  { id: 'renaissance', name: 'Renaissance', description: 'Art, science, and enlightenment.', imagePrompt: 'Italian Renaissance, wearing elegant 15th century clothing, painted in the style of a Renaissance master', color: 'bg-rose-700' },
  { id: 'victorian', name: 'Victorian London', description: 'Fog, top hats, and mystery.', imagePrompt: 'Victorian London, wearing 19th century formal wear, foggy cobblestone street background', color: 'bg-slate-800' },
  { id: 'roaring20s', name: 'Roaring 20s', description: 'Jazz, flappers, and speakeasies.', imagePrompt: '1920s New York, wearing flapper dress or sharp gangster suit, vintage sepia tone, speakeasy background', color: 'bg-yellow-700' },
  { id: 'cyberpunk', name: 'Cyberpunk 2077', description: 'Neon, chrome, and high tech.', imagePrompt: 'Cyberpunk futuristic city, wearing neon glowing high-tech streetwear, rainy neon-lit street background', color: 'bg-fuchsia-600' },
];

export default function App() {
  const [appState, setAppState] = useState<AppState>('capture');
  const [userImage, setUserImage] = useState<string | null>(null);
  const [selectedEra, setSelectedEra] = useState<Era | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [profileText, setProfileText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  
  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setUserImage(imageSrc);
      setAppState('select-era');
    }
  }, [webcamRef]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUserImage(reader.result as string);
        setAppState('select-era');
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (era: Era) => {
    if (!userImage) return;
    
    setSelectedEra(era);
    setAppState('processing');
    setError(null);
    
    try {
      // Extract base64 data and mime type
      const match = userImage.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (!match) throw new Error("Invalid image format");
      
      const mimeType = match[1];
      const base64Data = match[2];

      // Run both API calls in parallel
      const [profile, generatedImage] = await Promise.all([
        analyzeTimeTraveler(base64Data, mimeType, era.name),
        generateHistoricalPhoto(base64Data, mimeType, era.imagePrompt)
      ]);

      setProfileText(profile);
      setResultImage(generatedImage);
      setAppState('result');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred");
      setAppState('select-era');
    }
  };

  const reset = () => {
    setAppState('capture');
    setUserImage(null);
    setSelectedEra(null);
    setResultImage(null);
    setProfileText('');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 font-sans selection:bg-amber-500/30">
      {/* Header */}
      <header className="p-6 border-b border-stone-800/50 bg-stone-950/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">ChronoBooth</h1>
          </div>
          
          {appState !== 'capture' && (
            <button 
              onClick={reset}
              className="text-sm font-medium text-stone-400 hover:text-white transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Start Over
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 py-12">
        <AnimatePresence mode="wait">
          
          {/* CAPTURE STATE */}
          {appState === 'capture' && (
            <motion.div 
              key="capture"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center max-w-2xl mx-auto"
            >
              <div className="text-center mb-10">
                <h2 className="text-4xl font-bold mb-4 tracking-tight">Ready for Time Travel?</h2>
                <p className="text-stone-400 text-lg">Take a photo or upload one to see yourself in a different era.</p>
              </div>

              <div className="w-full aspect-square md:aspect-video bg-stone-900 rounded-3xl overflow-hidden relative shadow-2xl ring-1 ring-stone-800">
                {/* @ts-ignore - react-webcam types are overly strict in this version */}
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  videoConstraints={{ facingMode: "user" }}
                  className="w-full h-full object-cover"
                />
                
                {/* Camera Overlay */}
                <div className="absolute inset-0 pointer-events-none border-[12px] border-stone-950/20 rounded-3xl"></div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-64 h-80 border-2 border-dashed border-white/30 rounded-full opacity-50"></div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 mt-8 w-full justify-center">
                <button 
                  onClick={capture}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white text-black px-8 py-4 rounded-full font-semibold text-lg hover:bg-stone-200 transition-transform active:scale-95"
                >
                  <Camera className="w-5 h-5" />
                  Take Photo
                </button>
                
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-stone-800 text-white px-8 py-4 rounded-full font-semibold text-lg hover:bg-stone-700 transition-transform active:scale-95 ring-1 ring-stone-700"
                >
                  <Upload className="w-5 h-5" />
                  Upload
                </button>
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  className="hidden" 
                />
              </div>
            </motion.div>
          )}

          {/* SELECT ERA STATE */}
          {appState === 'select-era' && (
            <motion.div 
              key="select-era"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="flex flex-col md:flex-row gap-12">
                {/* Left: User Photo */}
                <div className="w-full md:w-1/3 flex flex-col gap-4">
                  <button 
                    onClick={() => setAppState('capture')}
                    className="flex items-center gap-2 text-stone-400 hover:text-white transition-colors self-start mb-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Retake Photo
                  </button>
                  
                  <div className="relative rounded-2xl overflow-hidden shadow-xl ring-1 ring-stone-800 bg-stone-900 aspect-square">
                    {userImage && (
                      <img src={userImage} alt="Your photo" className="w-full h-full object-cover" />
                    )}
                  </div>
                  
                  {error && (
                    <div className="p-4 bg-red-900/30 border border-red-500/50 rounded-xl text-red-200 text-sm">
                      {error}
                    </div>
                  )}
                </div>

                {/* Right: Eras Grid */}
                <div className="w-full md:w-2/3">
                  <h2 className="text-3xl font-bold mb-2">Select Destination</h2>
                  <p className="text-stone-400 mb-8">Choose a historical era to travel to.</p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {ERAS.map((era) => (
                      <button
                        key={era.id}
                        onClick={() => processImage(era)}
                        className="group relative overflow-hidden rounded-2xl bg-stone-900 border border-stone-800 p-6 text-left hover:border-stone-600 transition-all hover:shadow-xl hover:-translate-y-1"
                      >
                        <div className={cn("absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-20 -mr-10 -mt-10 transition-opacity group-hover:opacity-40", era.color)} />
                        
                        <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                          {era.name}
                          <ChevronRight className="w-4 h-4 text-stone-500 group-hover:text-white transition-colors" />
                        </h3>
                        <p className="text-stone-400 text-sm">{era.description}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* PROCESSING STATE */}
          {appState === 'processing' && selectedEra && (
            <motion.div 
              key="processing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="flex flex-col items-center justify-center min-h-[60vh]"
            >
              <div className="relative w-32 h-32 mb-8">
                <div className="absolute inset-0 rounded-full border-4 border-stone-800"></div>
                <div className="absolute inset-0 rounded-full border-4 border-amber-500 border-t-transparent animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <History className="w-10 h-10 text-amber-500 animate-pulse" />
                </div>
              </div>
              
              <h2 className="text-3xl font-bold mb-4 text-center">Traveling to {selectedEra.name}...</h2>
              <p className="text-stone-400 text-center max-w-md">
                Our AI is analyzing your features and weaving them into the fabric of history. This might take a few moments.
              </p>
            </motion.div>
          )}

          {/* RESULT STATE */}
          {appState === 'result' && selectedEra && resultImage && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col md:flex-row gap-10"
            >
              {/* Left: Result Image */}
              <div className="w-full md:w-1/2 flex flex-col gap-6">
                <div className="relative rounded-3xl overflow-hidden shadow-2xl ring-1 ring-stone-700 bg-stone-900">
                  <img src={resultImage} alt={`You in ${selectedEra.name}`} className="w-full h-auto object-cover" />
                  
                  <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-xs font-medium text-white/90">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      {selectedEra.name}
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <a 
                    href={resultImage} 
                    download={`chronobooth-${selectedEra.id}.jpg`}
                    className="flex-1 flex items-center justify-center gap-2 bg-white text-black px-6 py-3 rounded-xl font-semibold hover:bg-stone-200 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Save Photo
                  </a>
                  <button 
                    onClick={() => setAppState('select-era')}
                    className="flex-1 flex items-center justify-center gap-2 bg-stone-800 text-white px-6 py-3 rounded-xl font-semibold hover:bg-stone-700 transition-colors ring-1 ring-stone-700"
                  >
                    <History className="w-4 h-4" />
                    Try Another Era
                  </button>
                </div>
              </div>

              {/* Right: Profile Text */}
              <div className="w-full md:w-1/2 flex flex-col justify-center">
                <div className="bg-stone-900/50 border border-stone-800 rounded-3xl p-8 md:p-10 relative overflow-hidden">
                  <div className={cn("absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl opacity-10 -mr-20 -mt-20", selectedEra.color)} />
                  
                  <h3 className="text-sm font-bold tracking-widest text-amber-500 uppercase mb-6 flex items-center gap-2">
                    <span className="w-8 h-[1px] bg-amber-500/50"></span>
                    Time Traveler Profile
                  </h3>
                  
                  <div className="prose prose-invert prose-stone max-w-none">
                    <p className="text-xl md:text-2xl leading-relaxed text-stone-200 font-medium">
                      {profileText}
                    </p>
                  </div>
                  
                  <div className="mt-10 pt-6 border-t border-stone-800/50 flex items-center justify-between text-sm text-stone-500">
                    <span>Analyzed by Gemini 3.1 Pro</span>
                    <span>Generated by Gemini 2.5 Flash</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
          
        </AnimatePresence>
      </main>
    </div>
  );
}
