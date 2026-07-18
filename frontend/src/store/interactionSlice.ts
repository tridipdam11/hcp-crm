import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export interface InteractionFormState {
  hcpName: string;
  interactionType: string;
  date: string;
  time: string;
  attendees: string;
  topicDiscussed: string;
  materialShared: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral' | '';
  outcomes: string;
  followupActions: string;
}

export interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  isFormUpdate?: boolean;
  updatedFields?: string[];
  type?: 'success' | 'error' | 'default';
}

export interface InteractionState {
  form: InteractionFormState;
  highlights: Record<keyof InteractionFormState, boolean>;
  messages: Message[];
  isProcessing: boolean;
  suggestedQuestions: string[];
  simulationActive: boolean;
  simulationStep: number;
}

const initialFormState: InteractionFormState = {
  hcpName: '',
  interactionType: '',
  date: '',
  time: '',
  attendees: '',
  topicDiscussed: '',
  materialShared: '',
  sentiment: '',
  outcomes: '',
  followupActions: '',
};

const initialState: InteractionState = {
  form: initialFormState,
  highlights: {
    hcpName: false,
    interactionType: false,
    date: false,
    time: false,
    attendees: false,
    topicDiscussed: false,
    materialShared: false,
    sentiment: false,
    outcomes: false,
    followupActions: false,
  },
  messages: [
    {
      id: 'msg-init-1',
      sender: 'ai',
      text: "Log interaction details here (e.g., Met Dr. Smith, discussed Prodo-X efficacy, positive sentiment, shared brochure) or ask for help.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ],
  isProcessing: false,
  suggestedQuestions: [],
  simulationActive: false,
  simulationStep: 0,
};

// Async thunk to trigger a highlight and auto-clear it after 2.5 seconds
export const triggerAIFieldUpdates = createAsyncThunk(
  'interaction/triggerAIFieldUpdates',
  async (updates: Partial<InteractionFormState>, { dispatch }) => {
    // 1. Dispatch the update and set highlights to true
    dispatch(setFormUpdatesFromAI(updates));
    
    // 2. Wait for 2.5s
    await new Promise((resolve) => setTimeout(resolve, 2500));
    
    // 3. Clear highlights
    dispatch(clearHighlights(Object.keys(updates) as (keyof InteractionFormState)[]));
  }
);

export const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    updateFormField: (
      state,
      action: PayloadAction<{ field: keyof InteractionFormState; value: string }>
    ) => {
      const { field, value } = action.payload;
      state.form[field] = value as any;
    },
    setFormUpdatesFromAI: (state, action: PayloadAction<Partial<InteractionFormState>>) => {
      const updates = action.payload;
      Object.entries(updates).forEach(([key, value]) => {
        const field = key as keyof InteractionFormState;
        state.form[field] = value as any;
        state.highlights[field] = true;
      });
    },
    clearHighlights: (state, action: PayloadAction<(keyof InteractionFormState)[]>) => {
      action.payload.forEach((field) => {
        state.highlights[field] = false;
      });
    },
    addMessage: (state, action: PayloadAction<Omit<Message, 'id' | 'timestamp'>>) => {
      state.messages.push({
        ...action.payload,
        id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    },
    setProcessing: (state, action: PayloadAction<boolean>) => {
      state.isProcessing = action.payload;
    },
    setSuggestedQuestions: (state, action: PayloadAction<string[]>) => {
      state.suggestedQuestions = action.payload;
    },
    setSimulationActive: (state, action: PayloadAction<boolean>) => {
      state.simulationActive = action.payload;
      if (!action.payload) {
        state.simulationStep = 0;
      }
    },
    setSimulationStep: (state, action: PayloadAction<number>) => {
      state.simulationStep = action.payload;
    },
    resetForm: (state) => {
      state.form = { ...initialFormState };
      state.highlights = {
        hcpName: false,
        interactionType: false,
        date: false,
        time: false,
        attendees: false,
        topicDiscussed: false,
        materialShared: false,
        sentiment: false,
        outcomes: false,
        followupActions: false,
      };
      state.simulationActive = false;
      state.simulationStep = 0;
    }
  },
});

export const {
  updateFormField,
  setFormUpdatesFromAI,
  clearHighlights,
  addMessage,
  setProcessing,
  setSuggestedQuestions,
  setSimulationActive,
  setSimulationStep,
  resetForm
} = interactionSlice.actions;

export default interactionSlice.reducer;
