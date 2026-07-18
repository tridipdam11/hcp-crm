import React, { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  addMessage,
  setProcessing,
  triggerAIFieldUpdates,
} from '../store/interactionSlice';
import {
  Bot,
  Clock,
  Send,
  User,
  CheckCircle2,
} from 'lucide-react';
import {
  crmApi,
  extractionToFormUpdates,
  removeEmptyUpdates,
  type LogInteractionResponse,
} from '../services/api';

function formatBackendReply(result: LogInteractionResponse): string {
  const fields = removeEmptyUpdates(extractionToFormUpdates(result.extraction));

  return `*Interaction logged successfully!* The details (${Object.keys(fields).join(', ')}) have been automatically populated based on your summary. Would you like me to suggest a specific follow-up action, such as scheduling a meeting?`;
}

function applyBackendResult(
  dispatch: ReturnType<typeof useAppDispatch>,
  result: LogInteractionResponse
) {
  const updates = removeEmptyUpdates(extractionToFormUpdates(result.extraction));
  if (Object.keys(updates).length > 0) {
    dispatch(triggerAIFieldUpdates(updates));
  }
  dispatch(addMessage({ sender: 'ai', text: formatBackendReply(result), type: 'success' }));
}

export const ChatbotPanel: React.FC = () => {
  const dispatch = useAppDispatch();
  const { messages, isProcessing } = useAppSelector((state) => state.interaction);

  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const userText = inputValue.trim();
    if (!userText || isProcessing) return;

    setInputValue('');
    dispatch(addMessage({ sender: 'user', text: userText }));
    dispatch(setProcessing(true));

    try {
      const result = await crmApi.logInteraction(userText);
      applyBackendResult(dispatch, result);
    } catch (error) {
      dispatch(
        addMessage({
          sender: 'ai',
          text: error instanceof Error ? error.message : 'Backend request failed.',
        })
      );
    } finally {
      dispatch(setProcessing(false));
    }
  };

  return (
    <div className="rounded-2xl flex flex-col h-full overflow-hidden border border-slate-300/80 bg-slate-50/95 relative shadow-[0_10px_25px_rgba(15,23,42,0.10)]">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-500 opacity-20" />

      <div className="bg-slate-50 px-5 py-4 border-b border-slate-300/80 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-3">
          <div className="bg-sky-50 text-sky-600 p-2.5 rounded-xl border border-sky-100">
            <Bot className="w-4 h-4 text-sky-600" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-800 m-0 flex items-center gap-1.5 font-sans tracking-tight">
              AI Co-Pilot Assistant
              <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            </h3>
            <p className="text-[10px] text-slate-500 m-0 font-medium">Log Interaction details here via chat</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-[300px] custom-scrollbar bg-slate-50/30">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className="flex items-start gap-2.5 max-w-[85%]">
              {msg.sender === 'ai' && (
                <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 shadow-sm ${
                  msg.type === 'success' 
                    ? 'bg-emerald-50 border-emerald-100' 
                    : 'bg-sky-50 border-sky-100'
                }`}>
                  {msg.type === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Bot className="w-3.5 h-3.5 text-sky-600" />
                  )}
                </div>
              )}

              <div className="flex flex-col space-y-1">
                <div
                  className={`rounded-2xl px-4 py-2.5 text-[11px] leading-relaxed shadow-sm font-medium ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-tr from-sky-600 to-cyan-500 text-white rounded-tr-none border border-sky-500/20'
                      : msg.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-tl-none whitespace-pre-line'
                      : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-none whitespace-pre-line'
                  }`}
                >
                  {msg.text}
                </div>
                <span className={`text-[8px] text-slate-400 flex items-center gap-1 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <Clock className="w-2.5 h-2.5" /> {msg.timestamp}
                </span>
              </div>

              {msg.sender === 'user' && (
                <div className="bg-sky-50 p-1.5 rounded-lg border border-sky-100 shrink-0 mt-0.5 shadow-sm">
                  <User className="w-3.5 h-3.5 text-sky-600" />
                </div>
              )}
            </div>
          </div>
        ))}

        {isProcessing && (
          <div className="flex justify-start">
            <div className="flex items-start gap-2.5 max-w-[85%]">
              <div className="bg-sky-50 p-1.5 rounded-lg border border-sky-100 shrink-0 shadow-sm animate-bounce">
                <Bot className="w-3.5 h-3.5 text-sky-600" />
              </div>
              <div className="bg-white border border-slate-200/80 text-slate-650 rounded-2xl rounded-tl-none px-4 py-2.5 text-xs flex items-center space-x-2.5 shadow-sm">
                <div className="flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
                <span className="text-[10px] text-slate-500 font-bold tracking-tight">Calling backend CRM agent...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="bg-white p-4 border-t border-slate-300/80 flex items-center gap-3 shrink-0">
        <div className="relative flex-1">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isProcessing}
            placeholder="Type an HCP interaction note and send it to the backend agent"
            className="w-full bg-slate-100/95 border border-slate-400 hover:border-slate-500 focus:border-sky-600 focus:bg-white rounded-xl px-4 py-3 pr-10 text-[11px] text-slate-800 outline-none transition duration-200 placeholder-slate-400 focus:ring-1 focus:ring-sky-500/20 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.06)]"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isProcessing}
            className="absolute right-2 top-2 p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
