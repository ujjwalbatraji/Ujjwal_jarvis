
import React, { useEffect, useRef } from 'react';
import { Message } from '../types';

interface Props {
  messages: Message[];
}

const Terminal: React.FC<Props> = ({ messages }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="w-full h-full glass rounded-lg overflow-hidden flex flex-col border border-cyan-500/20">
      <div className="bg-cyan-900/40 px-4 py-2 border-b border-cyan-500/20 flex justify-between items-center text-xs">
        <span><i className="fas fa-terminal mr-2"></i>SESSION_LOG</span>
        <div className="flex gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500/50"></div>
          <div className="w-2 h-2 rounded-full bg-yellow-500/50"></div>
          <div className="w-2 h-2 rounded-full bg-green-500/50"></div>
        </div>
      </div>
      <div className="p-4 flex-1 overflow-y-auto font-mono text-sm space-y-3 custom-scrollbar">
        {messages.length === 0 && (
          <div className="text-cyan-800 animate-pulse italic">Awaiting voice prompt...</div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === 'jarvis' ? 'text-cyan-400' : 'text-slate-400'}`}>
            <span className="opacity-50 shrink-0">[{new Date(msg.timestamp).toLocaleTimeString([], { hour12: false })}]</span>
            <span className="shrink-0 font-bold">{msg.role === 'jarvis' ? 'JARVIS:' : 'USER:'}</span>
            <span className="leading-relaxed">{msg.content}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default Terminal;
