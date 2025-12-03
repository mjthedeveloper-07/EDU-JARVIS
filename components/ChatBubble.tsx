import React from 'react';
import { Message } from '../types';
import MarkdownRenderer from './MarkdownRenderer';
import { User, Bot, AlertCircle, ExternalLink, Sparkles } from 'lucide-react';

interface ChatBubbleProps {
  message: Message;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const isError = message.isError;
  const isThinking = message.isThinking; // Placeholder if we want to show thinking state specifically in future

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}>
      <div className={`flex max-w-[90%] md:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-3`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border border-white/10 shadow-lg backdrop-blur-sm
          ${isUser 
            ? 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white' 
            : isError 
              ? 'bg-red-500/80 text-white' 
              : 'bg-white/10 text-cyan-300'}`}>
          {isUser ? <User size={16} /> : isError ? <AlertCircle size={16} /> : <Bot size={16} />}
        </div>

        {/* Message Content */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div 
            className={`px-5 py-4 rounded-2xl shadow-lg backdrop-blur-md border text-sm overflow-hidden relative
              ${isUser 
                ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-50 rounded-tr-sm' 
                : isError 
                  ? 'bg-red-500/10 border-red-500/30 text-red-200 rounded-tl-sm' 
                  : 'bg-white/5 border-white/10 text-slate-200 rounded-tl-sm'
              }`}
          >
            {/* Glow effect for bot messages */}
            {!isUser && !isError && (
               <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none"></div>
            )}

            {/* Display Image */}
            {message.image && (
              <div className="mb-4 relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-lg opacity-30 group-hover:opacity-75 transition duration-500 blur"></div>
                <img 
                  src={message.image} 
                  alt="Content" 
                  className="relative max-h-72 rounded-lg border border-white/10 object-contain bg-black/20"
                />
              </div>
            )}
            
            {isUser ? (
              <p className="whitespace-pre-wrap leading-relaxed font-medium">{message.text}</p>
            ) : (
              <div className="space-y-2 relative z-10">
                <MarkdownRenderer content={message.text} />
                
                {/* Search Sources */}
                {message.sources && message.sources.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-white/10">
                    <p className="text-xs font-semibold text-cyan-400 mb-2 flex items-center gap-1">
                      <Sparkles size={10} /> Sources detected
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {message.sources.map((source, idx) => (
                        <a 
                          key={idx}
                          href={source.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-xs bg-white/5 hover:bg-white/10 text-cyan-300 border border-white/10 px-2 py-1.5 rounded-lg transition-colors"
                        >
                          <ExternalLink size={10} />
                          <span className="max-w-[150px] truncate opacity-90">{source.title || new URL(source.uri).hostname}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 px-1 font-medium">
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ChatBubble;