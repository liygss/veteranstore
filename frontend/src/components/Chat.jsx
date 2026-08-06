import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const Chat = () => {
  const { currentUser, showToast } = useApp();
  const [messages, setMessages] = useState([
    { id: 1, sender: 'Veteran Store', text: 'Halo! Selamat datang di Veteran Store. Ada yang bisa kami bantu?', time: '09:00', isMine: false }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { id: Date.now(), sender: currentUser?.name || 'Saya', text: input.trim(), time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), isMine: true }]);
    setInput('');
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages(prev => [...prev, { id: Date.now(), sender: 'Veteran Store', text: 'Terima kasih pesannya! Kami akan segera membalas. 😊', time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), isMine: false }]);
    }, 1500);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-bg-custom flex items-center justify-center px-6 pt-20 pb-16 font-sans">
        <div className="text-center max-w-md animate-fade-up">
          <div className="w-20 h-20 bg-white rounded-2xl border border-gray-100/80 flex items-center justify-center mx-auto mb-6 shadow-soft animate-float">
            <i className="fa-solid fa-comment-dots text-2xl text-gray-300"></i>
          </div>
          <h2 className="text-2xl font-extrabold text-ink mb-2">Login Diperlukan</h2>
          <p className="text-gray-500 mb-8">Masuk untuk menggunakan chat.</p>
          <Link to="/login" className="btn-primary">
            <i className="fa-solid fa-arrow-right-to-bracket"></i>
            Masuk
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-custom pt-20 md:pt-[140px] pb-24 font-sans">
      <div className="max-w-3xl mx-auto px-5 md:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-ink tracking-tight">Chat</h1>
          <p className="text-gray-400 text-sm mt-1 font-medium">Hubungi penjual atau tim Veteran Store</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100/80 shadow-soft overflow-hidden">
          <div className="flex items-center gap-3 p-4 border-b border-gray-100/80 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, rgba(72,108,38,0.05), rgba(201,164,76,0.05))' }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-sm flex-shrink-0 shadow-sm relative"
              style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)' }}>
              VS
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white" style={{ background: 'linear-gradient(135deg, #22C55E, #16A34A)', boxShadow: '0 0 8px rgba(34,197,94,0.5)' }}></div>
            </div>
            <div>
              <p className="font-bold text-sm text-ink">Veteran Store</p>
              <p className="text-[10px] font-medium flex items-center gap-1" style={{ color: '#22C55E' }}>
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#22C55E', boxShadow: '0 0 6px rgba(34,197,94,0.5)' }}></span>
                Online
              </p>
            </div>
          </div>

          <div className="h-[400px] overflow-y-auto p-4 md:p-6 space-y-4" style={{ background: 'linear-gradient(180deg, rgba(250,251,250,0.5), rgba(255,255,255,0))' }}>
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.isMine ? 'justify-end' : 'justify-start'} animate-fade-up`}>
                <div className={`max-w-[80%] md:max-w-[60%] p-3.5 ${msg.isMine ? 'chat-bubble-mine' : 'chat-bubble-other'}`}>
                  <p className="text-sm leading-relaxed">{msg.text}</p>
                  <p className={`text-[10px] mt-1.5 font-medium ${msg.isMine ? 'text-white/45' : 'text-gray-400'}`}>{msg.time}</p>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start animate-fade-up">
                <div className="chat-bubble-other px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-gray-100/80">
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Ketik pesan..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                className="flex-1 bg-gray-50/80 border border-gray-200/60 rounded-2xl px-5 py-3 text-sm outline-none focus:bg-white focus:border-primary transition-all"
                style={{ boxShadow: 'none' }}
                onFocus={e => e.currentTarget.style.boxShadow = '0 0 0 4px rgba(72,108,38,0.08)'}
                onBlur={e => e.currentTarget.style.boxShadow = 'none'}
              />
              <button
                onClick={handleSend}
                className="w-11 h-11 text-white rounded-2xl hover:opacity-90 transition-all flex items-center justify-center flex-shrink-0 active:scale-95"
                style={{ background: 'linear-gradient(135deg, #16210F, #2D4A1A)', boxShadow: '0 4px 15px -3px rgba(22,33,15,0.4)' }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = '0 6px 20px -3px rgba(72,108,38,0.4), 0 0 15px rgba(201,164,76,0.15)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = '0 4px 15px -3px rgba(22,33,15,0.4)'}>
                <i className="fa-solid fa-paper-plane"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
