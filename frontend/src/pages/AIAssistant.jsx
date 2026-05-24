import { useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import { api } from '../lib/api';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';

const SUGGESTIONS = [
  'Where did I spend most money this month?',
  'How can I save more?',
  'Predict my expenses next month',
];

export function AIAssistant() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hi! I can analyse your spending and suggest ways to save. Ask me anything about your money.' },
  ]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  async function ask(question) {
    if (!question.trim()) return;
    setMessages((m) => [...m, { role: 'user', text: question }]);
    setQ('');
    setLoading(true);
    try {
      const { answer } = await api.ai.ask(question);
      setMessages((m) => [...m, { role: 'ai', text: answer }]);
    } catch (err) {
      setMessages((m) => [...m, { role: 'ai', text: `Sorry — ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title="AI Assistant" subtitle="Get spending insights and savings ideas" />

      <Card>
        <div className="flex flex-wrap gap-2 mb-4">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => ask(s)} className="chip hover:bg-border transition">
              <Sparkles className="size-3" /> {s}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={
                  m.role === 'user'
                    ? 'bg-brand text-brand-fg rounded-2xl rounded-tr-sm px-4 py-2 max-w-[80%] text-sm'
                    : 'bg-muted text-ink rounded-2xl rounded-tl-sm px-4 py-2 max-w-[80%] text-sm'
                }
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl px-4 py-2 text-sm text-subink">Thinking…</div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); ask(q); }}
          className="mt-4 flex gap-2"
        >
          <input
            className="input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask about your spending…"
          />
          <Button type="submit" disabled={loading || !q.trim()}>
            <Send className="size-4" />
          </Button>
        </form>
        <p className="mt-3 text-xs text-subink">
          Works offline with built-in insights. Set <code>GEMINI_API_KEY</code> in backend <code>.env</code> for full AI responses.
        </p>
      </Card>
    </div>
  );
}
