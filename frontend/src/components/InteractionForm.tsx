import React from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { updateFormField, triggerAIFieldUpdates, addMessage, setProcessing } from '../store/interactionSlice';
import { crmApi } from '../services/api';
import { 
  User, 
  Calendar, 
  Clock, 
  Users, 
  BookOpen, 
  Package, 
  Smile, 
  FileText, 
  CheckSquare, 
  Layers,
  Sparkles,
  HelpCircle,
  ArrowRight,
  Video,
  Mail,
  Phone
} from 'lucide-react';

export const InteractionForm: React.FC = () => {
  const dispatch = useAppDispatch();
  const { form, highlights } = useAppSelector((state) => state.interaction);

  const handleFieldChange = (field: keyof typeof form, value: string) => {
    dispatch(updateFormField({ field, value }));
  };

  const handleSentimentChange = (sentiment: 'Positive' | 'Negative' | 'Neutral') => {
    dispatch(updateFormField({ field: 'sentiment', value: sentiment }));
  };

  // Helper to apply highlight classes if a field was filled by AI
  const getHighlightClass = (field: keyof typeof form) => {
    if (highlights[field]) {
      return 'border-sky-500 bg-sky-600/12 ring-1 ring-sky-500/45 shadow-[0_0_0_1px_rgba(14,165,233,0.45),0_0_15px_rgba(14,165,233,0.18)] animate-pulse-glow';
    }
    return 'border-slate-400 bg-slate-100/95 hover:border-slate-500 focus:border-sky-600 focus:ring-1 focus:ring-sky-500/25 text-slate-800 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.06)]';
  };

  const serializeFormForCompliance = () =>
    [
      form.hcpName && `HCP: ${form.hcpName}`,
      form.interactionType && `Interaction Type: ${form.interactionType}`,
      form.date && `Date: ${form.date}`,
      form.time && `Time: ${form.time}`,
      form.attendees && `Attendees: ${form.attendees}`,
      form.topicDiscussed && `Topic: ${form.topicDiscussed}`,
      form.materialShared && `Materials: ${form.materialShared}`,
      form.sentiment && `Sentiment: ${form.sentiment}`,
      form.outcomes && `Outcomes: ${form.outcomes}`,
      form.followupActions && `Follow-up: ${form.followupActions}`,
    ]
      .filter(Boolean)
      .join('\n');

  const handleQuestionClick = async (suggestion: { text: string; category: string }) => {
    const question = suggestion.text;
    dispatch(addMessage({ sender: 'user', text: question }));
    dispatch(setProcessing(true));

    try {
      if (suggestion.category === 'Compliance') {
        const result = await crmApi.checkCompliance(serializeFormForCompliance());
        dispatch(
          addMessage({
            sender: 'ai',
            text: `Backend compliance result: ${result.compliance.status} (${result.compliance.risk_level})\n${result.compliance.findings.join('\n')}`,
          })
        );
      } else {
        const dueDate = form.date || new Date().toISOString().split('T')[0];
        const result = await crmApi.scheduleFollowUp({
          hcp_name: form.hcpName || undefined,
          due_date: dueDate,
          description: question,
        });
        dispatch(
          addMessage({
            sender: 'ai',
            text: `Backend follow-up task #${result.follow_up.id} created for ${result.follow_up.due_date}: ${result.follow_up.description}`,
          })
        );
        dispatch(triggerAIFieldUpdates({ followupActions: result.follow_up.description }));
      }
    } catch (error) {
      dispatch(
        addMessage({
          sender: 'ai',
          text: error instanceof Error ? error.message : 'Backend workflow request failed.',
        })
      );
    } finally {
      dispatch(setProcessing(false));
    }
  };

  // Generate dynamic contextual suggested actions based on current form entries
  const getContextualSuggestions = () => {
    const suggestions: { text: string; category: string }[] = [];
    
    if (form.hcpName) {
      suggestions.push({
        text: `Create follow-up task for ${form.hcpName}`,
        category: 'Follow-up'
      });
    }
    if (form.materialShared) {
      suggestions.push({
        text: `Confirm materials shared: ${form.materialShared.split(',')[0]}`,
        category: 'Follow-up'
      });
    }
    if (form.followupActions) {
      suggestions.push({
        text: form.followupActions,
        category: 'Follow-up'
      });
    }
    
    if (suggestions.length < 3) {
      suggestions.push({ text: "Create general follow-up task", category: 'Follow-up' });
    }

    return suggestions.slice(0, 3);
  };

  // Select interaction type channels
  const channels = [
    { value: 'In-Person', label: 'In-Person', icon: User },
    { value: 'Video Call', label: 'Video Call', icon: Video },
    { value: 'Phone Call', label: 'Phone Call', icon: Phone },
    { value: 'Email', label: 'Email', icon: Mail },
  ];

  return (
    <div className="rounded-2xl p-6 shadow-[0_10px_25px_rgba(15,23,42,0.10)] flex flex-col h-full overflow-hidden border border-slate-300/80 bg-slate-50/95 relative">
      {/* Glow highlight for AI sync */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 opacity-20" />
      <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-200/80 shrink-0">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 m-0 font-sans tracking-tight">
            <Layers className="w-4.5 h-4.5 text-sky-600" />
            HCP Interaction Workspace
          </h2>
          <p className="text-[11px] text-slate-600 mt-1 mb-0 font-medium">Verify and complete professional record entries.</p>
        </div>
        <span className="text-[10px] bg-sky-100 text-sky-800 px-2.5 py-1 rounded-lg border border-sky-300 flex items-center gap-1.5 font-bold shrink-0 shadow-sm animate-float">
          <Sparkles className="w-3.5 h-3.5 text-sky-600 animate-pulse" />
          AI Sync Core Active
        </span>
      </div>

      {/* Form content scrollable area */}
      <div className="flex-1 overflow-y-auto space-y-6 pr-1 custom-scrollbar">
        <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
          
          {/* Section 1: HCP & Interaction Details */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-250/60 pb-1">
              <span className="h-1 w-1 bg-sky-500 rounded-full"></span>
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 m-0">HCP & Interaction Details</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* HCP Name */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-slate-400" /> HCP Name</span>
                  {highlights.hcpName && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={form.hcpName}
                    onChange={(e) => handleFieldChange('hcpName', e.target.value)}
                    placeholder="e.g. Dr. Aris Patel"
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all duration-300 ${getHighlightClass(
                      'hcpName'
                    )}`}
                  />
                </div>
              </div>

              {/* Interaction Type */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-slate-400" /> Interaction Type</span>
                  {highlights.interactionType && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {channels.map((chan) => {
                    const ChanIcon = chan.icon;
                    const isSelected = form.interactionType === chan.value;
                    return (
                      <button
                        key={chan.value}
                        type="button"
                        onClick={() => handleFieldChange('interactionType', chan.value)}
                        className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl text-[10px] font-bold border transition-all duration-200 ${
                          isSelected
                            ? 'bg-sky-50 text-sky-700 border-sky-500/50 shadow-sm'
                            : highlights.interactionType
                            ? 'border-sky-300 bg-sky-50 text-sky-700 animate-pulse-glow'
                            : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:border-slate-300 hover:text-slate-850'
                        }`}
                      >
                        <ChanIcon className="w-3.5 h-3.5 mb-1" />
                        {chan.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Meeting Logistics */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-250/60 pb-1">
              <span className="h-1 w-1 bg-sky-500 rounded-full"></span>
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 m-0">Meeting Logistics</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Date */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-slate-400" /> Date</span>
                  {highlights.date && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => handleFieldChange('date', e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all duration-300 ${getHighlightClass(
                    'date'
                  )}`}
                />
              </div>

              {/* Time */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-slate-400" /> Time</span>
                  {highlights.time && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <input
                  type="time"
                  value={form.time}
                  onChange={(e) => handleFieldChange('time', e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all duration-300 ${getHighlightClass(
                    'time'
                  )}`}
                />
              </div>

              {/* Attendees */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-slate-400" /> Attendees</span>
                  {highlights.attendees && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={form.attendees}
                  onChange={(e) => handleFieldChange('attendees', e.target.value)}
                  placeholder="Names separated by comma"
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all duration-300 ${getHighlightClass(
                    'attendees'
                  )}`}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Medical Topics & Materials */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-250/60 pb-1">
              <span className="h-1 w-1 bg-sky-500 rounded-full"></span>
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 m-0">Medical Topics & Materials</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Topic Discussed */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-slate-400" /> Topic Discussed</span>
                  {highlights.topicDiscussed && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <textarea
                  value={form.topicDiscussed}
                  onChange={(e) => handleFieldChange('topicDiscussed', e.target.value)}
                  placeholder="Summarize scientific topics discussed..."
                  rows={2}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all duration-300 resize-none ${getHighlightClass(
                    'topicDiscussed'
                  )}`}
                />
              </div>

              {/* Material Shared */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Package className="w-3.5 h-3.5 text-slate-400" /> Materials Shared / Samples</span>
                  {highlights.materialShared && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <textarea
                  value={form.materialShared}
                  onChange={(e) => handleFieldChange('materialShared', e.target.value)}
                  placeholder="e.g. Brochures, clinical data packets, sample kits..."
                  rows={2}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all duration-300 resize-none ${getHighlightClass(
                    'materialShared'
                  )}`}
                />
              </div>
            </div>
          </div>

          {/* Section 4: Sentiment, Outcomes & Actions */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-250/60 pb-1">
              <span className="h-1 w-1 bg-sky-500 rounded-full"></span>
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 m-0">Outcomes & Sentiment Analysis</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Sentiment */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Smile className="w-3.5 h-3.5 text-slate-400" /> HCP Sentiment</span>
                  {highlights.sentiment && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3.5 h-3.5" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <div className={`flex rounded-xl p-1 bg-slate-100 border border-slate-200/80 h-10 transition duration-205 ${highlights.sentiment ? 'ring-1 ring-sky-500/40' : ''}`}>
                  <button
                    type="button"
                    onClick={() => handleSentimentChange('Positive')}
                    className={`flex-1 flex items-center justify-center text-[10px] font-bold rounded-lg transition duration-250 ${
                      form.sentiment === 'Positive'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-750 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Positive
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSentimentChange('Neutral')}
                    className={`flex-1 flex items-center justify-center text-[10px] font-bold rounded-lg transition duration-250 ${
                      form.sentiment === 'Neutral'
                        ? 'bg-blue-50 border border-blue-200 text-blue-750 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Neutral
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSentimentChange('Negative')}
                    className={`flex-1 flex items-center justify-center text-[10px] font-bold rounded-lg transition duration-250 ${
                      form.sentiment === 'Negative'
                        ? 'bg-rose-50 border border-rose-200 text-rose-755 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Negative
                  </button>
                </div>
              </div>

              {/* Outcomes */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-slate-400" /> Outcomes</span>
                  {highlights.outcomes && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={form.outcomes}
                  onChange={(e) => handleFieldChange('outcomes', e.target.value)}
                  placeholder="Key agreements or takeaways"
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all duration-300 ${getHighlightClass(
                    'outcomes'
                  )}`}
                />
              </div>

              {/* Follow-up Actions */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><CheckSquare className="w-3.5 h-3.5 text-slate-400" /> Follow-up Actions</span>
                  {highlights.followupActions && (
                    <span className="text-[9px] text-sky-700 font-bold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3.5 h-3.5" /> AI Autocompleted
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={form.followupActions}
                  onChange={(e) => handleFieldChange('followupActions', e.target.value)}
                  placeholder="Schedule meetings, log tasks..."
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs outline-none transition-all duration-300 ${getHighlightClass(
                    'followupActions'
                  )}`}
                />
              </div>
            </div>
          </div>
        </form>

        {/* Suggested Actions Workflow section */}
        <div className="pt-6 border-t border-slate-200/80">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
            <HelpCircle className="w-3.5 h-3.5 text-sky-600" />
            Suggested Follow-up Actions
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {getContextualSuggestions().map((suggestion, idx) => (
              <button
                key={idx}
                onClick={() => handleQuestionClick(suggestion)}
                className="group text-left px-4 py-3 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200/80 hover:border-sky-200 transition-all duration-200 flex items-center justify-between text-xs text-slate-750 hover:text-sky-700 shadow-sm hover:shadow-md"
              >
                <div className="flex items-center space-x-2.5 truncate pr-4">
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0 ${
                    suggestion.category === 'Compliance'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}>
                    {suggestion.category}
                  </span>
                  <span className="font-semibold text-slate-700 group-hover:text-sky-900 truncate text-[11px]">{suggestion.text}</span>
                </div>
                <span className="bg-slate-200 group-hover:bg-sky-100 p-1 rounded-lg text-slate-500 group-hover:text-sky-600 transition-colors duration-200">
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
