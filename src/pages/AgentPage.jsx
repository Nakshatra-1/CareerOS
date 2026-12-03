import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bot, Send, Trash2 } from 'lucide-react';
import { useCareer } from '../context/CareerContext';
import { BlockPageHeader } from '../components/shared/BlockPageHeader';
import { ProfileRequiredState } from '../components/shared/ProfileRequiredState';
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
        <strong key={idx} className="font-semibold text-[#D99A52]">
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
    if (!profile) return;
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
    if (!profile) return;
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
    if (incomingPrompt && profile && !handledInitialPromptRef.current) {
      handledInitialPromptRef.current = true;
      navigate('/agent', { replace: true, state: null });
      sendMessage(incomingPrompt);
    }
  }, [location.state, profile]);

  if (!profile) {
    return (
      <div className="space-y-6 animate-page-enter">
        <BlockPageHeader blockId="agent" />
        <ProfileRequiredState
          title="Create your profile to chat with your AI Career Agent"
          description="Your AI Career Agent grounds every recommendation in your actual CareerOS profile, skills, roadmap, projects, and saved opportunities."
        />
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="space-y-6 animate-page-enter">
      <BlockPageHeader
        blockId="agent"
        action={
          messages.length > 0 ? (
            <button
              type="button"
              onClick={clearAgentMessages}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1E5D5]/15 bg-[#221A15] px-3.5 py-2 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40 hover:bg-[#30231C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Chat
            </button>
          ) : null
        }
      />

      <section className="surface-card rounded-2xl p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#8C7D6E]">
          Connected CareerOS Context
        </p>
        <p className="mt-1 text-xs text-[#B6A695]">
          Active Career: <strong className="text-[#F1E5D5]">{careerStateSummary?.activeCareer}</strong> • Roadmap:{' '}
          <strong className="text-[#F1E5D5]">
            {careerStateSummary?.completedMilestones}/{careerStateSummary?.totalMilestones}
          </strong>{' '}
          • Skills: <strong className="text-[#F1E5D5]">{careerStateSummary?.completedSkills?.length || 0}</strong>{' '}
          ({careerStateSummary?.skillGaps?.length || 0} gaps) • Projects:{' '}
          <strong className="text-[#F1E5D5]">{careerStateSummary?.projects?.length || 0}</strong> • Saved Opps:{' '}
          <strong className="text-[#F1E5D5]">{careerStateSummary?.savedOpportunities || 0}</strong> • Active Jobs:{' '}
          <strong className="text-[#F1E5D5]">{careerStateSummary?.trackedApplications?.length || 0}</strong>
          {careerStateSummary?.resumeScore != null && (
            <>
              {' '}
              • Resume: <strong className="text-[#D99A52]">{careerStateSummary.resumeScore}/100</strong>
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
              className="rounded-full border border-[#D99A52]/30 bg-[#30231C] px-3 py-1.5 text-xs font-medium text-[#D99A52] transition hover:border-[#D99A52]/60 hover:bg-[#3A2B22] disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </section>

      <section className="surface-card flex flex-col rounded-2xl">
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
                    ? 'bg-[#B85C38] text-[#FFF8F0]'
                    : 'border border-[#F1E5D5]/10 bg-[#171411] text-[#E3D5C3]'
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
          className="flex items-center gap-3 border-t border-[#F1E5D5]/10 p-4"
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
            className="warm-input flex-1 rounded-xl px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </section>
    </div>
  );
}
