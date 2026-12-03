import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bot, Send, Trash2 } from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/shared/StateFeedback';
import { postAiEndpoint } from '../services/apiClient';

function renderFormattedMessage(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

const QUICK_PROMPTS = [
  'What should I focus on this week given my roadmap progress?',
  'Suggest a weekend project that strengthens my portfolio.',
  'How can I improve my resume and LinkedIn for my target career?',
  'Ask me 2 realistic interview questions for my target career.',
];

export function AgentPage() {
  const {
    profile,
    careerOSState,
    careerStateSummary,
    setAgentMessages,
    clearAgentMessages,
  } = useCareer();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const handledInitialPromptRef = useRef(false);

  const messages = careerOSState?.agent?.messages || [];

  const submitHistory = async (history) => {
    setLoading(true);
    setError(null);

    try {
      const result = await postAiEndpoint('/api/agent', {
        profile,
        careerStateSummary,
        messages: history.map((m) => ({ role: m.role, content: m.content })),
      });
      const assistantMsg = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: result.data.reply,
      };
      setAgentMessages([...history, assistantMsg]);
    } catch (err) {
      setError(err.message || 'Unable to reach your AI Career Agent.');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const userMsg = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setAgentMessages(nextHistory);
    if (!textOverride) setInput('');
    await submitHistory(nextHistory);
  };

  useEffect(() => {
    const incomingPrompt = location.state?.initialPrompt;
    if (incomingPrompt && !handledInitialPromptRef.current) {
      handledInitialPromptRef.current = true;
      navigate('/agent', { replace: true, state: null });
      sendMessage(incomingPrompt);
    }
  }, [location.state]);

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="space-y-6">
      <BlockPageHeader
        blockId="agent"
        action={
          messages.length > 0 ? (
            <button
              type="button"
              onClick={clearAgentMessages}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Chat
            </button>
          ) : null
        }
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Connected CareerOS Context
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Active Career: <strong>{careerStateSummary?.activeCareer}</strong> • Roadmap:{' '}
          <strong>
            {careerStateSummary?.completedMilestones}/{careerStateSummary?.totalMilestones}
          </strong>{' '}
          • Skills: <strong>{careerStateSummary?.completedSkills?.length || 0}</strong>{' '}
          ({careerStateSummary?.skillGaps?.length || 0} gaps) • Projects:{' '}
          <strong>{careerStateSummary?.projects?.length || 0}</strong> • Saved Opps:{' '}
          <strong>{careerStateSummary?.savedOpportunities || 0}</strong> • Active Jobs:{' '}
          <strong>{careerStateSummary?.trackedApplications?.length || 0}</strong>
          {careerStateSummary?.resumeScore != null && (
            <>
              {' '}
              • Resume: <strong>{careerStateSummary.resumeScore}/100</strong>
            </>
          )}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(prompt)}
              className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="max-h-[460px] min-h-[260px] space-y-4 overflow-y-auto p-5">
          {messages.length === 0 && !loading && (
            <EmptyState
              icon={Bot}
              title="Ask Your AI Career Agent Anything"
              description="Click a starter prompt above or ask a question below. Every reply is grounded in your full CareerOS state."
            />
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-teal-700 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {msg.role === 'assistant'
                  ? renderFormattedMessage(msg.content)
                  : msg.content}
              </div>
            </div>
          ))}

          {loading && <LoadingState message="Your AI Career Agent is thinking..." />}

          {error && (
            <ErrorState
              title="AI Career Agent unavailable"
              message={error}
              onRetry={() => {
                if (messages.length > 0 && messages[messages.length - 1]?.role === 'user') {
                  submitHistory(messages);
                }
              }}
            />
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-t border-slate-200 p-4"
        >
          <label htmlFor="agent-chat-input" className="sr-only">
            Message your AI Career Agent
          </label>
          <input
            id="agent-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about careers, roadmap tasks, projects, resume feedback, or interview prep..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
