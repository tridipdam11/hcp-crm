import { Provider } from 'react-redux';
import { store } from './store';
import { Header } from './components/Header';
import { InteractionForm } from './components/InteractionForm';
import { ChatbotPanel } from './components/ChatbotPanel';

function AppContent() {
  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-50 text-slate-900 font-sans border-l border-r border-slate-300/80 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.03)]">
      {/* Desktop/Mobile Header */}
      <Header />

      {/* Scrollable Main Content Frame */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-6 flex flex-col min-h-0">
        
        {/* Main Grid: Form and Copilot panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1 min-h-0 pb-4">
          
          {/* Left panel: Log HCP Interaction Form */}
          <div className="lg:col-span-7 flex flex-col lg:h-full lg:min-h-0">
            <InteractionForm />
          </div>

          {/* Right panel: AI Assistant Chatbot */}
          <div className="lg:col-span-5 flex flex-col lg:h-full lg:min-h-0">
            <ChatbotPanel />
          </div>

        </div>
      </main>
      
      {/* Professional Footer Bar */}
      <footer className="bg-slate-50 border-t border-slate-200/80 px-6 py-3 text-center text-[10px] text-slate-500 shrink-0">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="m-0">© 2026 Systems Inc. Healthcare CRM & Intelligent Copilot Portal.</p>
          <p className="m-0 flex items-center gap-1.5 font-medium">
            Data compliant under <span className="text-slate-400">HIPAA Title II</span> and <span className="text-slate-400">GDPR Privacy Act</span>. Encrypted End-to-End.
          </p>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;
