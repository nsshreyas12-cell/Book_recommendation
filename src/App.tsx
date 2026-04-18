/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Book as BookIcon, 
  Library, 
  Sparkles, 
  Trophy, 
  Search, 
  Plus, 
  X, 
  CheckCircle2, 
  Clock, 
  Star,
  ChevronRight,
  Settings,
  Heart,
  MessageSquare,
  Send
} from 'lucide-react';
import { Book, UserPreferences, Tab, ChatMessage } from './types.ts';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('discover');
  const [library, setLibrary] = useState<Book[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [mood, setMood] = useState('');
  const [showPreferenceModal, setShowPreferenceModal] = useState(false);
  const [challenge, setChallenge] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('lumina_messages');
    return saved ? JSON.parse(saved) : [];
  });
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load state from localStorage
  useEffect(() => {
    const savedLibrary = localStorage.getItem('lumina_library');
    const savedPrefs = localStorage.getItem('lumina_preferences');
    const savedChallenge = localStorage.getItem('lumina_challenge');

    if (savedLibrary) setLibrary(JSON.parse(savedLibrary));
    if (savedPrefs) setPreferences(JSON.parse(savedPrefs));
    else setShowPreferenceModal(true); // Show modal for new users
    
    if (savedChallenge) setChallenge(JSON.parse(savedChallenge));
  }, []);

  // Save state to localStorage
  useEffect(() => {
    localStorage.setItem('lumina_library', JSON.stringify(library));
  }, [library]);

  useEffect(() => {
    if (preferences) {
      localStorage.setItem('lumina_preferences', JSON.stringify(preferences));
    }
  }, [preferences]);

  useEffect(() => {
    if (challenge) {
      localStorage.setItem('lumina_challenge', JSON.stringify(challenge));
    }
  }, [challenge]);

  const handleGetRecommendations = async () => {
    if (!mood.trim()) return;
    setLoading(true);
    try {
      const response = await fetch('/api/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood,
          preferences,
          history: library.map(b => ({ title: b.title, author: b.author, status: b.status })),
          threadId: 'user-default'
        })
      });
      
      const data = await response.json();
      if (data.books) {
        setRecommendations(data.books);
      } else if (data.content) {
        console.warn("Agent returned text:", data.content);
        // Maybe try to display text if JSON fails?
      }
    } catch (err) {
      console.error("Discovery Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const addToLibrary = (rec: any, status: 'to-read' | 'reading' | 'completed' = 'to-read') => {
    const newBook: Book = {
      id: Math.random().toString(36).substr(2, 9),
      title: rec.title,
      author: rec.author,
      summary: rec.summary,
      genre: rec.genre,
      status,
      addedAt: new Date().toISOString(),
      mood: mood
    };
    setLibrary(prev => [...prev, newBook]);
    setRecommendations(prev => prev.filter(r => r.title !== rec.title));
  };

  const updateBookStatus = (id: string, status: Book['status']) => {
    setLibrary(prev => prev.map(b => b.id === id ? { ...b, status } : b));
  };

  const removeBook = (id: string) => {
    setLibrary(prev => prev.filter(b => b.id !== id));
  };

  const handleGenerateChallenge = async () => {
    if (!preferences) {
      setShowPreferenceModal(true);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('/api/challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preferences,
          threadId: 'challenge-default'
        })
      });
      const data = await response.json();
      setChallenge(data);
    } catch (err) {
      console.error("Challenge Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || loading) return;

    const text = chatInput;
    
    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => {
      const updated = [...prev, userMsg];
      localStorage.setItem('lumina_messages', JSON.stringify(updated));
      return updated;
    });
    setChatInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          threadId: 'chat-default',
          preferences,
          history: library.map(b => ({ title: b.title, status: b.status }))
        })
      });
      
      const data = await response.json();
      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: data.content,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => {
        const updated = [...prev, assistantMsg];
        localStorage.setItem('lumina_messages', JSON.stringify(updated));
        return updated;
      });
    } catch (err) {
      console.error("Chat error:", err);
    } finally {
      setLoading(false);
    }
  };

  const booksReadThisYear = library.filter(b => b.status === 'completed').length;
  const currentMonth = new Date().toLocaleString('default', { month: 'long' });

  return (
    <div className="flex h-screen w-full bg-prof-bg text-prof-text-main overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[280px] bg-prof-sidebar text-white p-8 flex flex-col flex-shrink-0 z-40">
        <div className="flex items-center gap-3 text-2xl font-serif font-bold tracking-wider mb-12">
          <span className="text-prof-gold text-3xl">L</span> LUMINA
        </div>

        <nav className="flex-grow space-y-1">
          {(['discover', 'library', 'challenge', 'chat', 'settings'] as const).map((tab) => (
            <div
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`prof-sidebar-item ${activeTab === tab ? 'active' : ''}`}
            >
              {tab === 'discover' && <Search className="w-4 h-4" />}
              {tab === 'library' && <Library className="w-4 h-4" />}
              {tab === 'challenge' && <Trophy className="w-4 h-4" />}
              {tab === 'chat' && <MessageSquare className="w-4 h-4" />}
              {tab === 'settings' && <Settings className="w-4 h-4" />}
              <span className="capitalize">{tab}</span>
            </div>
          ))}
        </nav>

        <div className="mt-auto bg-white/5 p-5 rounded-2xl space-y-4">
          <div className="text-[10px] uppercase tracking-[0.2em] opacity-50 font-bold">Yearly Tracker</div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-2xl font-bold">{booksReadThisYear}</div>
              <div className="text-[10px] opacity-60">Books Read</div>
            </div>
            <div>
              <div className="text-2xl font-bold">4.8</div>
              <div className="text-[10px] opacity-60">Avg. Rating</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow overflow-y-auto p-12 space-y-10 custom-scrollbar">
        <header className="flex justify-between items-end">
          <div>
            <p className="text-xs font-bold text-prof-text-muted mb-1 uppercase tracking-widest">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </p>
            <h2 className="text-4xl">Hello, wanderer.</h2>
          </div>
          <div className="flex gap-2">
            {['Reflective', 'Adventurous', 'Curious'].map(tag => (
              <button 
                key={tag}
                onClick={() => setMood(tag)}
                className={`px-4 py-1.5 rounded-full border border-prof-border text-xs transition-all ${mood === tag ? 'bg-prof-accent text-white border-prof-accent' : 'bg-white text-prof-text-muted hover:border-prof-accent'}`}
              >
                {tag}
              </button>
            ))}
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'discover' && (
            <motion.div
              key="discover"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-10"
            >
              <div className="relative">
                <input 
                  type="text"
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  placeholder="Set your current reading intention or mood..."
                  className="prof-input w-full pr-16 text-lg"
                  onKeyDown={(e) => e.key === 'Enter' && handleGetRecommendations()}
                />
                <button 
                  onClick={handleGetRecommendations}
                  disabled={loading || !mood.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-prof-accent text-white p-2.5 rounded-xl hover:brightness-110 disabled:opacity-50 transition-all font-bold text-xs flex items-center gap-2"
                >
                  {loading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                      <Sparkles className="w-4 h-4" />
                    </motion.div>
                  ) : (
                    <>Find Books <ChevronRight className="w-4 h-4" /></>
                  )}
                </button>
              </div>

              {recommendations.length > 0 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-prof-border pb-3">
                    <h3 className="text-xl">Curated Recommendations</h3>
                    <button 
                      onClick={handleGetRecommendations}
                      className="text-xs text-prof-accent hover:underline font-medium"
                    >
                      Refresh recommendations
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {recommendations.map((rec, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                        className="prof-card p-6 flex flex-col gap-4 group hover:border-prof-accent transition-colors relative"
                      >
                        <div className="flex gap-4">
                          <div className="w-[80px] h-[120px] bg-gray-200 rounded flex-shrink-0 flex items-center justify-center p-2 text-center text-[10px] text-gray-500 font-bold uppercase tracking-tighter leading-tight border border-gray-300">
                            {rec.title}
                          </div>
                          <div className="flex-grow space-y-1 overflow-hidden">
                            <h4 className="text-lg leading-tight truncate">{rec.title}</h4>
                            <p className="text-xs text-prof-text-muted italic">By {rec.author}</p>
                            <div className="flex gap-1 text-prof-gold mt-2">
                              <Star className="w-3 h-3 fill-current" />
                              <Star className="w-3 h-3 fill-current" />
                              <Star className="w-3 h-3 fill-current" />
                              <Star className="w-3 h-3 fill-current" />
                              <Star className="w-3 h-3 fill-current" />
                            </div>
                          </div>
                        </div>
                        <p className="text-[11px] leading-relaxed text-prof-text-muted line-clamp-3">
                          {rec.summary}
                        </p>
                        <div className="mt-auto pt-4 flex gap-2">
                          <button 
                            onClick={() => addToLibrary(rec)}
                            className="text-[10px] uppercase font-bold tracking-widest text-prof-accent hover:bg-prof-accent hover:text-white px-3 py-1.5 rounded-lg border border-prof-accent transition-all w-full"
                          >
                            Add to queue
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'library' && (
            <motion.div
              key="library"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between border-b border-prof-border pb-4">
                <h2 className="text-3xl">Personal Archive</h2>
                <div className="text-xs font-bold text-prof-text-muted">{library.length} Total Volumes</div>
              </div>

              {library.length === 0 ? (
                <div className="prof-card p-20 text-center space-y-4">
                  <Library className="w-12 h-12 mx-auto opacity-10" />
                  <p className="text-prof-text-muted">Your archive is currently empty.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {library.map((book) => (
                    <div key={book.id} className="prof-card p-6 space-y-4 group">
                      <div className="flex justify-between items-start">
                        <div className="flex gap-4">
                           <div className="w-[60px] h-[90px] bg-gray-100 rounded border border-gray-200 flex-shrink-0 flex items-center justify-center p-2 text-[8px] text-gray-400 font-bold uppercase text-center">
                            {book.title}
                           </div>
                           <div className="space-y-1">
                             <h4 className="text-base leading-tight font-medium">{book.title}</h4>
                             <p className="text-[11px] italic opacity-60">By {book.author}</p>
                             <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider mt-2 ${
                               book.status === 'reading' ? 'bg-blue-50 text-prof-accent' : 
                               book.status === 'completed' ? 'bg-green-50 text-green-600' : 
                               'bg-gray-50 text-gray-500'
                             }`}>
                               {book.status.replace('-', ' ')}
                             </span>
                           </div>
                        </div>
                        <button 
                          onClick={() => removeBook(book.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex gap-2 pt-2">
                        {book.status !== 'reading' && (
                           <button 
                             onClick={() => updateBookStatus(book.id, 'reading')}
                             className="text-[9px] font-bold uppercase tracking-widest flex-grow border border-prof-border py-1.5 rounded hover:bg-prof-bg transition-colors"
                           >
                             Log Read
                           </button>
                        )}
                        {book.status !== 'completed' && (
                           <button 
                             onClick={() => updateBookStatus(book.id, 'completed')}
                             className="text-[9px] font-bold uppercase tracking-widest flex-grow border border-prof-border py-1.5 rounded hover:bg-prof-bg transition-colors"
                           >
                             Finalize
                           </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'challenge' && (
            <motion.div
              key="challenge"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-10"
            >
              <div className="flex items-center justify-between border-b border-prof-border pb-4">
                <h2 className="text-3xl">Strategic Milestones</h2>
                <Trophy className="w-6 h-6 text-prof-gold" />
              </div>

              {!challenge ? (
                <div className="prof-card p-16 text-center space-y-6">
                  <div className="w-16 h-16 bg-prof-bg rounded-full flex items-center justify-center mx-auto">
                    <Sparkles className="w-8 h-8 text-prof-accent" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl">Engage in Discovery</h3>
                    <p className="text-prof-text-muted text-sm max-w-sm mx-auto">
                      Let Lumina architect a performance-based reading challenge tailored to your data.
                    </p>
                  </div>
                  <button 
                    onClick={handleGenerateChallenge}
                    disabled={loading}
                    className="prof-btn-primary px-8 py-3"
                  >
                    {loading ? 'Processing...' : 'Initiate Challenge'}
                  </button>
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="prof-card p-10 flex flex-col md:flex-row justify-between items-center gap-8 bg-gradient-to-br from-white to-gray-50">
                    <div className="space-y-2 text-center md:text-left">
                      <div className="text-[10px] font-bold text-prof-accent uppercase tracking-[0.2em]">{currentMonth.toUpperCase()} CHALLENGE</div>
                      <h3 className="text-3xl">{challenge.title}</h3>
                      <p className="text-prof-text-muted text-sm">{challenge.description}</p>
                    </div>
                    <div className="w-full md:w-[300px] space-y-3">
                      <div className="flex justify-between text-xs font-bold uppercase">
                        <span>Status</span>
                        <span className="text-prof-gold">75%</span>
                      </div>
                      <div className="prof-progress-bar">
                         <div className="prof-progress-fill w-3/4" />
                      </div>
                      <div className="text-[10px] opacity-60 text-right">3 / 4 Benchmarks Achieved</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {challenge.milestones.map((m: any) => (
                      <div key={m.week} className="prof-card p-8 space-y-4">
                        <div className="flex items-center justify-between">
                           <span className="text-[10px] font-bold text-prof-accent uppercase tracking-widest">Phase {m.week}</span>
                           <CheckCircle2 className="w-5 h-5 opacity-20" />
                        </div>
                        <h4 className="text-xl font-medium leading-tight">{m.task}</h4>
                        <p className="text-xs text-prof-text-muted italic leading-relaxed">“{m.encouragement}”</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="h-full flex flex-col space-y-6"
            >
              <div className="flex items-center justify-between border-b border-prof-border pb-4">
                <h2 className="text-3xl">Literary Concierge</h2>
                <div className="flex items-center gap-4">
                  {messages.length > 0 && (
                    <button
                      onClick={() => {
                        setMessages([]);
                        localStorage.removeItem('lumina_messages');
                        fetch('/api/chat/chat-default', { method: 'DELETE' });
                      }}
                      className="text-[10px] font-bold uppercase tracking-widest text-red-400 hover:text-red-600"
                    >
                      Clear Chat
                    </button>
                  )}
                  <div className="flex items-center gap-2 text-prof-accent animate-pulse">
                    <div className="w-2 h-2 bg-current rounded-full" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Real-time Intelligence Active</span>
                  </div>
                </div>
              </div>

              <div className="flex-grow overflow-y-auto space-y-4 pr-4">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                    <MessageSquare className="w-12 h-12" />
                    <p className="text-sm max-w-xs">Greetings. How may I assist you in your literary pursuits today?</p>
                  </div>
                ) : (
                  messages.map((m, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: m.role === 'user' ? 10 : -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${
                        m.role === 'user' 
                          ? 'bg-prof-accent text-white rounded-tr-none shadow-md' 
                          : 'bg-white border border-prof-border text-prof-text-main rounded-tl-none shadow-sm'
                      }`}>
                        {m.content}
                      </div>
                    </motion.div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="pt-4 border-t border-prof-border">
                <div className="relative">
                  <input 
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Inquire about a genre, author, or specific book..."
                    className="prof-input w-full pr-14 text-sm"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={loading || !chatInput.trim()}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-prof-accent hover:bg-prof-bg rounded-xl transition-all disabled:opacity-30"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
               key="settings"
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               className="space-y-10"
             >
               <h2 className="text-3xl border-b border-prof-border pb-4">Account Configuration</h2>
               <div className="prof-card overflow-hidden">
                  <div className="p-10 space-y-10">
                    <div className="space-y-6">
                       <h3 className="text-lg font-bold flex items-center gap-2">
                         <Heart className="w-5 h-5 text-prof-accent" /> Profiling Data
                       </h3>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                         <div className="space-y-3">
                           <label className="text-[10px] uppercase font-bold text-prof-text-muted tracking-widest">Target Genres</label>
                           <div className="flex flex-wrap gap-2">
                             {preferences?.favoriteGenres.map(g => (
                               <span key={g} className="px-3 py-1 bg-prof-bg rounded text-[10px] font-semibold text-prof-accent uppercase tracking-wider">{g}</span>
                             ))}
                           </div>
                         </div>
                         <div className="space-y-3">
                           <label className="text-[10px] uppercase font-bold text-prof-text-muted tracking-widest">Key Authors</label>
                           <div className="flex flex-wrap gap-2">
                             {preferences?.favoriteAuthors.map(a => (
                               <span key={a} className="px-3 py-1 bg-prof-bg rounded text-[10px] font-semibold text-prof-accent uppercase tracking-wider">{a}</span>
                             ))}
                           </div>
                         </div>
                       </div>
                       <button 
                         onClick={() => setShowPreferenceModal(true)}
                         className="text-prof-accent text-xs font-bold hover:underline"
                       >
                         Edit data profile
                       </button>
                    </div>

                    <div className="pt-10 border-t border-prof-border space-y-4">
                       <h3 className="text-lg font-bold">Data Management</h3>
                       <div className="space-y-4">
                         <p className="text-xs text-prof-text-muted bg-gray-50 p-4 rounded-xl">
                            All localized data can be purged. This action is irreversible and will reset the sanctuary to its initial state.
                         </p>
                         <button 
                           onClick={() => {
                             localStorage.clear();
                             window.location.reload();
                           }}
                           className="text-red-600 bg-red-50 px-4 py-2 rounded-lg text-xs font-bold hover:bg-red-600 hover:text-white transition-all"
                         >
                           Purge Archive Data
                         </button>
                       </div>
                    </div>
                  </div>
               </div>
             </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modal Backdrop and Content */}
      <AnimatePresence>
        {showPreferenceModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setShowPreferenceModal(false)}
               className="absolute inset-0 bg-prof-sidebar/60 backdrop-blur-sm"
             />
             <motion.div 
               initial={{ opacity: 0, scale: 0.9, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.9, y: 20 }}
               className="relative bg-white w-full max-w-lg rounded-3xl p-10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)] space-y-8"
             >
               <div className="flex items-center justify-between border-b pb-4">
                 <h3 className="text-3xl">Architect your Profile</h3>
                 <button onClick={() => setShowPreferenceModal(false)} className="text-gray-300 hover:text-prof-text-main"><X className="w-6 h-6" /></button>
               </div>

               <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase font-bold opacity-60 tracking-widest">Genres of Interest</label>
                    <input 
                      type="text"
                      placeholder="Input a genre and press Enter..."
                      className="prof-input w-full"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const val = (e.target as HTMLInputElement).value;
                          if (!val) return;
                          setPreferences(prev => ({
                            ...prev || { favoriteAuthors: [], dislikedGenres: [], readingGoal: 10, favoriteGenres: [] },
                            favoriteGenres: [...(prev?.favoriteGenres || []), val]
                          }));
                          (e.target as HTMLInputElement).value = '';
                        }
                      }}
                    />
                    <div className="flex flex-wrap gap-2 pt-1">
                      {preferences?.favoriteGenres.map(g => (
                        <span key={g} className="group flex items-center gap-1.5 px-3 py-1 bg-prof-bg rounded text-[10px] font-bold text-prof-accent">
                          {g}
                          <button onClick={() => setPreferences(prev => ({ ...prev!, favoriteGenres: prev!.favoriteGenres.filter(x => x !== g) }))}><X className="w-3 h-3 hover:text-red-500" /></button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] uppercase font-bold opacity-60 tracking-widest">Key Literary Authors</label>
                    <input 
                      type="text"
                      placeholder="Input an author and press Enter..."
                      className="prof-input w-full"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const val = (e.target as HTMLInputElement).value;
                          if (!val) return;
                          setPreferences(prev => ({
                            ...prev || { favoriteAuthors: [], dislikedGenres: [], readingGoal: 10, favoriteGenres: [] },
                            favoriteAuthors: [...(prev?.favoriteAuthors || []), val]
                          }));
                          (e.target as HTMLInputElement).value = '';
                        }
                      }}
                    />
                    <div className="flex flex-wrap gap-2 pt-1">
                      {preferences?.favoriteAuthors.map(a => (
                        <span key={a} className="group flex items-center gap-1.5 px-3 py-1 bg-prof-bg rounded text-[10px] font-bold text-prof-accent">
                          {a}
                          <button onClick={() => setPreferences(prev => ({ ...prev!, favoriteAuthors: prev!.favoriteAuthors.filter(x => x !== a) }))}><X className="w-3 h-3 hover:text-red-500" /></button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] uppercase font-bold opacity-60 tracking-widest">Reading Velocity (Books/Year)</label>
                    <input 
                      type="number"
                      value={preferences?.readingGoal || 12}
                      onChange={(e) => setPreferences(prev => ({ ...prev!, readingGoal: parseInt(e.target.value) }))}
                      className="prof-input w-full"
                    />
                  </div>
               </div>

               <button 
                 onClick={() => setShowPreferenceModal(false)}
                 className="prof-btn-primary w-full py-4 text-sm tracking-widest uppercase shadow-xl"
               >
                 Confirm Configuration
               </button>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
