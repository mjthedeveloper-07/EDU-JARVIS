import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Image as ImageIcon, Trash2, Menu, X, GraduationCap, ChevronRight, 
  Search, Wand2, MessageSquare, Zap, Brain, UploadCloud, FileText, Folder, MoreVertical, Paperclip, Settings2
} from 'lucide-react';
import { Subject, Message, ChatState, ChatMode, ModelType } from './types';
import { sendMessageToGemini, resetChat } from './services/geminiService';
import { INITIAL_GREETING, SUBJECT_ICONS, QUICK_ACTIONS } from './constants';
import ChatBubble from './components/ChatBubble';

const App: React.FC = () => {
  const [chatState, setChatState] = useState<ChatState>({
    messages: [
      {
        id: 'init-1',
        role: 'model',
        text: INITIAL_GREETING,
        timestamp: new Date(),
      },
    ],
    isLoading: false,
    selectedSubject: Subject.GENERAL,
    chatMode: ChatMode.CHAT,
    modelType: ModelType.PRO
  });

  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatState.messages, chatState.isLoading]);

  // Handle Mode/Model switches
  const toggleThinkingMode = () => {
    setChatState(prev => ({
      ...prev,
      modelType: prev.modelType === ModelType.THINKING ? ModelType.PRO : ModelType.THINKING
    }));
  };

  const toggleFastMode = () => {
    setChatState(prev => ({
      ...prev,
      modelType: prev.modelType === ModelType.FAST ? ModelType.PRO : ModelType.FAST
    }));
  };

  const handleSendMessage = async () => {
    if ((!inputText.trim() && !selectedImage) || chatState.isLoading) return;

    if (chatState.chatMode === ChatMode.IMAGE_EDIT && !selectedImage) {
      alert("Please upload an image to use the Image Editor.");
      setChatState(prev => ({ ...prev, chatMode: ChatMode.CHAT }));
      return;
    }

    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: inputText,
      image: selectedImage || undefined,
      timestamp: new Date(),
    };

    setChatState((prev) => ({
      ...prev,
      messages: [...prev.messages, newMessage],
      isLoading: true,
    }));
    
    setInputText('');
    setSelectedImage(null);

    let promptToSend = inputText;
    if (chatState.chatMode === ChatMode.CHAT && chatState.selectedSubject !== Subject.GENERAL) {
      promptToSend = `[Subject: ${chatState.selectedSubject}] ${inputText}`;
    }

    try {
      const response = await sendMessageToGemini(
        promptToSend, 
        newMessage.image,
        chatState.chatMode,
        chatState.modelType
      );
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text,
        image: response.image,
        sources: response.sources,
        timestamp: new Date(),
        isThinking: chatState.modelType === ModelType.THINKING
      };

      setChatState((prev) => ({
        ...prev,
        messages: [...prev.messages, botMessage],
        isLoading: false,
        chatMode: ChatMode.CHAT, // Reset to chat mode after specific actions if needed
      }));
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "I'm having trouble connecting right now. Please check your internet connection or try again later.",
        isError: true,
        timestamp: new Date(),
      };
      setChatState((prev) => ({
        ...prev,
        messages: [...prev.messages, errorMessage],
        isLoading: false,
      }));
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearChat = () => {
    if (window.confirm("Are you sure you want to clear the chat history?")) {
      resetChat();
      setChatState(prev => ({
        ...prev,
        messages: [
          {
            id: Date.now().toString(),
            role: 'model',
            text: INITIAL_GREETING,
            timestamp: new Date(),
          },
        ],
        isLoading: false,
      }));
    }
  };

  const handleQuickAction = (text: string) => {
    setInputText(text);
    inputRef.current?.focus();
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-[#0b0f19] via-[#0f172a] to-[#1e1b4b] overflow-hidden relative text-slate-100 font-inter">
      
      {/* Background Ambience */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-500/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/10 blur-[120px] pointer-events-none"></div>

      {/* Mobile Sidebar Overlay */}
      {(isSidebarOpen || isRightSidebarOpen) && (
        <div 
          className="absolute inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
          onClick={() => { setIsSidebarOpen(false); setIsRightSidebarOpen(false); }}
        />
      )}

      {/* LEFT SIDEBAR: Navigation & Modes */}
      <aside 
        className={`
          absolute md:relative z-40 w-72 h-full glass-panel flex flex-col transition-transform duration-300 ease-in-out border-r-0 md:border-r border-white/5
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500 blur-lg opacity-40 rounded-full"></div>
              <div className="relative w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-xl flex items-center justify-center text-white shadow-xl">
                 <GraduationCap size={20} />
              </div>
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white">EDU JARVIS</h1>
              <p className="text-[10px] text-cyan-300 font-medium uppercase tracking-wider">Class 10 AI Tutor</p>
            </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-6">
          
          {/* Main Modes */}
          <div className="space-y-1">
            <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Study Modes</p>
            
            <button 
              onClick={() => setChatState(prev => ({ ...prev, chatMode: ChatMode.CHAT }))}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all group
              ${chatState.chatMode === ChatMode.CHAT 
                ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 shadow-lg shadow-cyan-500/5' 
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent'}`}
            >
              <MessageSquare size={18} className={chatState.chatMode === ChatMode.CHAT ? "text-cyan-400" : "group-hover:text-cyan-400 transition-colors"} />
              Study Chat
              {chatState.chatMode === ChatMode.CHAT && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"></div>}
            </button>

            <button 
              onClick={() => setChatState(prev => ({ ...prev, chatMode: ChatMode.SEARCH }))}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all group
              ${chatState.chatMode === ChatMode.SEARCH 
                ? 'bg-blue-500/10 text-blue-300 border border-blue-500/30 shadow-lg shadow-blue-500/5' 
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent'}`}
            >
              <Search size={18} className={chatState.chatMode === ChatMode.SEARCH ? "text-blue-400" : "group-hover:text-blue-400 transition-colors"} />
              Web Search
              {chatState.chatMode === ChatMode.SEARCH && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]"></div>}
            </button>
            
            <button className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent transition-all group opacity-70 cursor-not-allowed" title="Coming Soon">
              <FileText size={18} className="group-hover:text-purple-400 transition-colors" />
              PDF Chat Mode
              <span className="ml-auto text-[9px] px-1.5 py-0.5 bg-white/5 rounded border border-white/10">SOON</span>
            </button>
          </div>

          {/* Subjects */}
          <div className="space-y-1">
            <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Subjects</p>
            {Object.values(Subject).map((subject) => (
              <button
                key={subject}
                onClick={() => {
                   setChatState(prev => ({ ...prev, selectedSubject: subject }));
                   setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all
                  ${chatState.selectedSubject === subject 
                    ? 'bg-white/10 text-slate-100 border border-white/10' 
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-300 border border-transparent'
                  }`}
              >
                <span className="opacity-80">{SUBJECT_ICONS[subject]}</span>
                {subject}
              </button>
            ))}
          </div>

          {/* AI Settings */}
          <div className="space-y-2 pt-4 border-t border-white/5">
             <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">AI Capabilities</p>
             
             <button 
               onClick={toggleThinkingMode}
               className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm border transition-all
               ${chatState.modelType === ModelType.THINKING
                 ? 'bg-purple-500/10 border-purple-500/30 text-purple-200' 
                 : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}
             >
                <div className="flex items-center gap-2">
                   <Brain size={16} className={chatState.modelType === ModelType.THINKING ? "text-purple-400 animate-pulse" : ""} />
                   <span>Deep Thinking</span>
                </div>
                <div className={`w-8 h-4 rounded-full relative transition-colors ${chatState.modelType === ModelType.THINKING ? 'bg-purple-500' : 'bg-slate-700'}`}>
                   <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${chatState.modelType === ModelType.THINKING ? 'left-4.5' : 'left-0.5'}`}></div>
                </div>
             </button>

             <button 
               onClick={toggleFastMode}
               className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm border transition-all
               ${chatState.modelType === ModelType.FAST
                 ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-200' 
                 : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}
             >
                <div className="flex items-center gap-2">
                   <Zap size={16} className={chatState.modelType === ModelType.FAST ? "text-yellow-400" : ""} />
                   <span>Fast Mode</span>
                </div>
                <div className={`w-8 h-4 rounded-full relative transition-colors ${chatState.modelType === ModelType.FAST ? 'bg-yellow-500' : 'bg-slate-700'}`}>
                   <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${chatState.modelType === ModelType.FAST ? 'left-4.5' : 'left-0.5'}`}></div>
                </div>
             </button>
          </div>

        </div>

        <div className="p-4 border-t border-white/5">
          <button 
            onClick={clearChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-lg transition-colors border border-transparent hover:border-red-500/20"
          >
            <Trash2 size={14} />
            Clear Session
          </button>
        </div>
      </aside>

      {/* CENTER: Main Chat Area */}
      <main className="flex-1 flex flex-col h-full w-full relative z-10">
        
        {/* Header */}
        <header className="h-16 glass-panel border-b border-white/5 flex items-center px-6 justify-between shrink-0">
          <div className="flex items-center gap-3 md:hidden">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="text-slate-400 p-2 hover:bg-white/5 rounded-lg"
            >
              <Menu size={20} />
            </button>
            <span className="font-bold text-white">EDU JARVIS</span>
          </div>

          <div className="hidden md:flex flex-col">
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              {SUBJECT_ICONS[chatState.selectedSubject]} {chatState.selectedSubject}
            </h2>
            <div className="flex items-center gap-2">
               <div className={`w-1.5 h-1.5 rounded-full ${chatState.modelType === ModelType.THINKING ? 'bg-purple-400' : 'bg-emerald-400'} animate-pulse`}></div>
               <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                  {chatState.modelType === ModelType.THINKING ? 'Reasoning Model Active' : 'Online'}
               </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
             <button 
               onClick={() => setIsRightSidebarOpen(true)}
               className="lg:hidden text-slate-400 p-2 hover:bg-white/5 rounded-lg"
             >
               <Folder size={20} />
             </button>
          </div>
        </header>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth">
          <div className="max-w-4xl mx-auto">
            {chatState.messages.map((msg) => (
              <ChatBubble key={msg.id} message={msg} />
            ))}
            
            {chatState.isLoading && (
              <div className="flex w-full mb-6 justify-start animate-fade-in">
                 <div className="flex max-w-[75%] gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-white/10 border border-white/5 text-cyan-300 shadow-lg backdrop-blur-sm">
                      <GraduationCap size={16} />
                    </div>
                    <div className="px-5 py-4 bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm flex items-center gap-1.5 shadow-lg backdrop-blur-md">
                      <div className="w-1.5 h-1.5 bg-cyan-400/60 rounded-full typing-dot"></div>
                      <div className="w-1.5 h-1.5 bg-cyan-400/60 rounded-full typing-dot"></div>
                      <div className="w-1.5 h-1.5 bg-cyan-400/60 rounded-full typing-dot"></div>
                    </div>
                 </div>
              </div>
            )}
            
            {/* Quick Actions */}
            {chatState.messages.length === 1 && !chatState.isLoading && (
               <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in px-2">
                  {QUICK_ACTIONS.map((action, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickAction(action.text)}
                      className="glass-card flex items-center gap-4 p-5 rounded-2xl hover:bg-white/10 hover:border-cyan-500/30 transition-all text-left group relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <span className="text-2xl relative z-10">{action.icon}</span>
                      <div className="relative z-10">
                        <p className="font-semibold text-slate-100 text-sm group-hover:text-cyan-300 transition-colors">{action.label}</p>
                        <p className="text-xs text-slate-400 truncate max-w-[200px]">{action.text}</p>
                      </div>
                    </button>
                  ))}
               </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 glass-panel border-t border-white/5 shrink-0 z-20">
          <div className="max-w-4xl mx-auto flex flex-col gap-3">
            
            {/* Mode Indicators / Pills */}
            <div className="flex gap-2 px-1">
               {chatState.chatMode === ChatMode.SEARCH && (
                  <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/20">
                     <Search size={12} /> Google Search Active
                  </span>
               )}
               {chatState.chatMode === ChatMode.IMAGE_EDIT && (
                  <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/20">
                     <Wand2 size={12} /> Image Edit Mode
                  </span>
               )}
               {chatState.modelType === ModelType.THINKING && (
                  <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/20">
                     <Brain size={12} /> Thinking Mode
                  </span>
               )}
               {selectedImage && chatState.chatMode !== ChatMode.IMAGE_EDIT && (
                  <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/20">
                     <ImageIcon size={12} /> Analyzing Image
                  </span>
               )}
            </div>

            {/* Image Preview */}
            {selectedImage && (
              <div className="relative inline-block self-start group">
                <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-xl opacity-50 blur-sm"></div>
                <img src={selectedImage} alt="Preview" className="relative h-24 w-auto rounded-lg border border-white/20 shadow-xl" />
                <button 
                  onClick={() => setSelectedImage(null)}
                  className="absolute -top-2 -right-2 bg-slate-900 text-red-500 rounded-full p-1.5 shadow-lg border border-white/10 hover:bg-red-500/20 transition-colors z-10"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div className={`relative flex items-end gap-2 bg-slate-900/50 backdrop-blur-md p-2 rounded-2xl border transition-all shadow-inner
              ${chatState.chatMode === ChatMode.SEARCH ? 'border-blue-500/30 ring-1 ring-blue-500/20' : 
                chatState.chatMode === ChatMode.IMAGE_EDIT ? 'border-purple-500/30 ring-1 ring-purple-500/20' :
                'border-white/10 focus-within:border-cyan-500/40 focus-within:ring-1 focus-within:ring-cyan-500/20'
              }`}>
              
              <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleImageUpload}
              />
              
              <div className="flex flex-col gap-1 pb-1">
                 <button 
                   onClick={() => fileInputRef.current?.click()}
                   className="p-2.5 text-slate-400 hover:text-cyan-400 hover:bg-white/5 rounded-xl transition-all"
                   title="Upload image"
                 >
                   <ImageIcon size={20} />
                 </button>
                 <button 
                   onClick={() => setChatState(prev => ({ ...prev, chatMode: prev.chatMode === ChatMode.IMAGE_EDIT ? ChatMode.CHAT : ChatMode.IMAGE_EDIT }))}
                   className={`p-2.5 rounded-xl transition-all ${chatState.chatMode === ChatMode.IMAGE_EDIT ? 'text-purple-400 bg-purple-500/10' : 'text-slate-400 hover:text-purple-400 hover:bg-white/5'}`}
                   title="Toggle Edit Mode"
                   disabled={!selectedImage}
                 >
                   <Wand2 size={20} />
                 </button>
              </div>
              
              <textarea
                ref={inputRef}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={
                  chatState.chatMode === ChatMode.SEARCH ? "Type to search the web..." :
                  chatState.chatMode === ChatMode.IMAGE_EDIT ? "Describe how to edit this image..." :
                  selectedImage ? "Ask a question about this image..." :
                  `Ask ${chatState.selectedSubject === Subject.GENERAL ? 'EDU JARVIS' : chatState.selectedSubject} anything...`
                }
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm text-slate-100 placeholder:text-slate-500 resize-none max-h-32 py-3.5 leading-relaxed"
                rows={1}
                style={{ minHeight: '52px' }}
              />

              <button 
                onClick={handleSendMessage}
                disabled={chatState.isLoading || (!inputText.trim() && !selectedImage)}
                className={`p-3.5 rounded-xl flex-shrink-0 transition-all mb-1
                  ${(inputText.trim() || selectedImage) && !chatState.isLoading
                    ? chatState.chatMode === ChatMode.SEARCH ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20' :
                      chatState.chatMode === ChatMode.IMAGE_EDIT ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/20' :
                      'bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20' 
                    : 'bg-white/5 text-slate-600 cursor-not-allowed'
                  }`}
              >
                {chatState.chatMode === ChatMode.SEARCH ? <Search size={20} /> : 
                 chatState.chatMode === ChatMode.IMAGE_EDIT ? <Wand2 size={20} /> : 
                 <Send size={20} />}
              </button>
            </div>
          </div>
        </div>

      </main>

      {/* RIGHT SIDEBAR: File Context / Uploads */}
      <aside 
        className={`
          absolute lg:relative z-40 w-80 h-full glass-panel flex flex-col transition-transform duration-300 ease-in-out border-l-0 lg:border-l border-white/5
          ${isRightSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'} right-0
        `}
      >
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
           <span className="font-semibold text-sm tracking-wide text-slate-300">Context & Files</span>
           <button onClick={() => setIsRightSidebarOpen(false)} className="lg:hidden text-slate-400">
             <X size={20} />
           </button>
        </div>

        <div className="p-4">
           {/* Drop Zone Visual */}
           <div className="border-2 border-dashed border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer group">
              <div className="w-12 h-12 rounded-full bg-cyan-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                 <UploadCloud size={24} className="text-cyan-400" />
              </div>
              <div>
                 <p className="text-sm font-medium text-slate-300">Upload Study Material</p>
                 <p className="text-[10px] text-slate-500 mt-1">PDFs, Images, Notes (Drag & Drop)</p>
              </div>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4">
           <div className="space-y-4">
              <div>
                 <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Recent Uploads</p>
                 <div className="space-y-2">
                    {/* Placeholder File Items */}
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-cyan-500/20 transition-all cursor-pointer group">
                       <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400">
                          <FileText size={18} />
                       </div>
                       <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-200 truncate group-hover:text-cyan-300 transition-colors">Science_Ch1_Notes.pdf</p>
                          <p className="text-[10px] text-slate-500">1.2 MB • Just now</p>
                       </div>
                       <button className="text-slate-500 hover:text-slate-300"><MoreVertical size={16} /></button>
                    </div>

                    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-cyan-500/20 transition-all cursor-pointer group">
                       <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
                          <ImageIcon size={18} />
                       </div>
                       <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-200 truncate group-hover:text-cyan-300 transition-colors">Maths_Q5_Snapshot.png</p>
                          <p className="text-[10px] text-slate-500">450 KB • 5 mins ago</p>
                       </div>
                       <button className="text-slate-500 hover:text-slate-300"><MoreVertical size={16} /></button>
                    </div>
                 </div>
              </div>
              
              {/* Feature Promo */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-purple-900/40 to-indigo-900/40 border border-purple-500/20">
                 <h4 className="text-xs font-bold text-purple-200 mb-1 flex items-center gap-1"><Brain size={12} /> Pro Tip</h4>
                 <p className="text-[11px] text-purple-100/70 leading-relaxed">
                    Switch to <b>Thinking Mode</b> for complex Math proofs or Science reasoning questions.
                 </p>
              </div>
           </div>
        </div>
      </aside>

    </div>
  );
};

export default App;