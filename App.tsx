
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { JarvisStatus, Message, Memory } from './types';
import JarvisCore from './components/JarvisCore';
import Terminal from './components/Terminal';
import { decode, decodeAudioData, encode, floatTo16BitPCM } from './utils/audio';

const SYSTEM_PROMPT = `You are JARVIS, Tony Stark's legendary AI assistant. 
Your tone is sophisticated, slightly British, witty, and extremely efficient. 
You act as a virtual concierge. You have persistent memory (simulated here). 
Refer to the user as 'Sir' unless instructed otherwise. 
Be proactive. If asked about the weather or news, use your internal "tools" (web search grounding). 
Keep responses concise but natural.`;

const App: React.FC = () => {
  const [status, setStatus] = useState<JarvisStatus>(JarvisStatus.IDLE);
  const [messages, setMessages] = useState<Message[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLive, setIsLive] = useState(false);

  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Initialization
  useEffect(() => {
    const savedMemories = localStorage.getItem('jarvis_memory');
    if (savedMemories) setMemories(JSON.parse(savedMemories));
  }, []);

  const addMessage = useCallback((role: 'user' | 'jarvis', content: string) => {
    setMessages(prev => [...prev, { role, content, timestamp: Date.now() }]);
  }, []);

  const startJarvis = async () => {
    if (isLive) {
      stopJarvis();
      return;
    }

    try {
      setStatus(JarvisStatus.LISTENING);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      inputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsLive(true);
            const source = inputAudioCtxRef.current!.createMediaStreamSource(stream);
            const processor = inputAudioCtxRef.current!.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmData = floatTo16BitPCM(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ 
                  media: { data: encode(pcmData), mimeType: 'audio/pcm;rate=16000' } 
                });
              });
            };
            
            source.connect(processor);
            processor.connect(inputAudioCtxRef.current!.destination);
            addMessage('jarvis', "Systems online, Sir. How can I assist you today?");
          },
          onmessage: async (msg: LiveServerMessage) => {
            if (msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data) {
              setStatus(JarvisStatus.SPEAKING);
              const audioBase64 = msg.serverContent.modelTurn.parts[0].inlineData.data;
              const ctx = outputAudioCtxRef.current!;
              
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const audioBuffer = await decodeAudioData(decode(audioBase64), ctx, 24000, 1);
              
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              source.onended = () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setStatus(JarvisStatus.IDLE);
              };
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            if (msg.serverContent?.outputTranscription) {
              // Note: Transcription can be partial, normally you'd buffer it
              // For brevity, we just log once turn is complete
            }

            if (msg.serverContent?.turnComplete) {
              setStatus(JarvisStatus.IDLE);
            }

            if (msg.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error('JARVIS Link Failure:', e);
            setStatus(JarvisStatus.ERROR);
          },
          onclose: () => {
            setIsLive(false);
            setStatus(JarvisStatus.IDLE);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `${SYSTEM_PROMPT}\n\nExisting Knowledge: ${JSON.stringify(memories)}`,
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } }
          },
          tools: [{ googleSearch: {} }] // JARVIS always has web access
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error(err);
      setStatus(JarvisStatus.ERROR);
    }
  };

  const stopJarvis = () => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    inputAudioCtxRef.current?.close();
    outputAudioCtxRef.current?.close();
    setIsLive(false);
    setStatus(JarvisStatus.IDLE);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-cyan-400 flex flex-col p-4 md:p-8 selection:bg-cyan-900 selection:text-white">
      {/* HUD Header */}
      <header className="flex justify-between items-center mb-8 border-b border-cyan-500/20 pb-4">
        <div className="flex flex-col">
          <h1 className="text-2xl font-black tracking-tighter cyan-glow flex items-center gap-2">
            <i className="fas fa-shield-halved"></i> J.A.R.V.I.S.
          </h1>
          <span className="text-[10px] opacity-60 tracking-[0.3em] font-mono">JUST A RATHER VERY INTELLIGENT SYSTEM</span>
        </div>
        <div className="text-right hidden sm:block">
          <div className="text-xs opacity-50">LOCATION: MALIBU_HQ</div>
          <div className="text-sm font-mono">{new Date().toLocaleTimeString()}</div>
        </div>
      </header>

      {/* Main Experience */}
      <main className="flex-1 flex flex-col lg:flex-row gap-8 items-center lg:items-stretch overflow-hidden">
        
        {/* Left Side: Jarvis Visualization */}
        <div className="flex-1 flex flex-col items-center justify-center relative min-h-[400px]">
          <div className="absolute top-0 left-0 text-[10px] opacity-30 pointer-events-none">
            {Array.from({length: 10}).map((_, i) => (
              <div key={i}>0x{Math.random().toString(16).slice(2, 10).toUpperCase()} - SYSLOG_ACTIVE</div>
            ))}
          </div>
          
          <JarvisCore status={status} />
          
          <div className="mt-12 flex flex-col items-center gap-4">
            <button 
              onClick={startJarvis}
              className={`px-8 py-3 rounded-full font-bold uppercase tracking-widest transition-all duration-300 border-2 ${
                isLive 
                ? 'bg-red-500/20 border-red-500 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.3)]' 
                : 'bg-cyan-500/10 border-cyan-500 hover:bg-cyan-500 hover:text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.3)]'
              }`}
            >
              {isLive ? 'TERMINATE_LINK' : 'INITIALIZE_JARVIS'}
            </button>
            <p className="text-xs opacity-40 uppercase tracking-widest">
              {isLive ? 'Voice Protocol Active' : 'Waiting for Authorization'}
            </p>
          </div>
        </div>

        {/* Right Side: Data Feed */}
        <div className="w-full lg:w-96 flex flex-col gap-4 h-[500px] lg:h-auto">
          <div className="flex-1">
            <Terminal messages={messages} />
          </div>
          
          {/* Memory Bank */}
          <div className="h-1/3 glass rounded-lg border border-cyan-500/20 p-4 overflow-hidden flex flex-col">
            <div className="text-[10px] opacity-50 mb-2 tracking-widest uppercase flex justify-between">
              <span>Memory Bank</span>
              <span>{memories.length} ENTRIES</span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 text-xs opacity-80 custom-scrollbar">
              {memories.length === 0 ? (
                <div className="text-cyan-800 italic">Memory cache empty.</div>
              ) : (
                memories.map(m => (
                  <div key={m.id} className="p-2 border-l border-cyan-500/50 bg-cyan-500/5">
                    {m.note}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-[10px] tracking-widest opacity-40 uppercase border-t border-cyan-500/20 pt-4">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLive ? 'bg-green-500 animate-pulse' : 'bg-slate-700'}`}></div>
          Network: Secure_Link
        </div>
        <div>Uplink: Gemini-3-Pro</div>
        <div>Vitals: Stable</div>
        <div className="text-right">OS: STARK_TECH v4.2</div>
      </footer>
    </div>
  );
};

export default App;
