import React, { useEffect, useMemo, useState } from 'react';
import {
  getChatbotConfig,
  getChatbotHistory,
  sendChatbotMessage,
} from '../api/api';
import { useAuth } from '../context/AuthContext';
import { USER_ROLES } from '../constants/roles';

const residentPrompts = [
  'Show rules',
  'How to raise complaint?',
  'Flat details',
];

const adminPrompts = [
  'Show rules',
  'How to raise complaint?',
  'Who lives in flat A-101?',
];

const ChatbotPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [setupMissing, setSetupMissing] = useState(false);
  const [error, setError] = useState('');

  const suggestedPrompts = useMemo(
    () => (user?.role === USER_ROLES.ADMIN ? adminPrompts : residentPrompts),
    [user?.role]
  );

  useEffect(() => {
    const loadChatbot = async () => {
      try {
        await getChatbotConfig();
        const historyRes = await getChatbotHistory();
        setMessages(historyRes.data.data.messages || []);
        setSetupMissing(false);
      } catch (loadError) {
        console.error(loadError);
        if (loadError.response?.status === 404) {
          setSetupMissing(true);
          setMessages([]);
          setError('');
        } else {
          setError(loadError.response?.data?.message || 'Failed to load chatbot');
        }
      } finally {
        setLoading(false);
      }
    };

    loadChatbot();
  }, []);

  const submitMessage = async (messageText) => {
    const trimmed = messageText.trim();
    if (!trimmed) {
      return;
    }

    setSending(true);
    setError('');

    try {
      const res = await sendChatbotMessage(trimmed);
      setMessages(res.data.data.messages || []);
      setInput('');
    } catch (sendError) {
      console.error(sendError);
      setError(sendError.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await submitMessage(input);
  };

  if (loading) {
    return <div className="card text-center p-4">Loading chatbot...</div>;
  }

  if (setupMissing) {
    return (
      <div className="page-wrapper">
        <div className="card text-center p-4">
          <h1 style={{ fontSize: '1.4rem', marginBottom: '0.75rem' }}>Community chatbot is not ready yet</h1>
          <p className="text-muted">
            {user?.role === USER_ROLES.ADMIN
              ? 'Open Setup Chatbot to upload your structured data and publish the bot.'
              : 'Please contact your admin to configure the community chatbot.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper chatbot-page" style={{ maxWidth: '860px' }}>
      <div className="card chatbot-shell">
        <div className="chatbot-topbar">
          <div>
            <h1 style={{ fontSize: '1.4rem', marginBottom: '0.35rem' }}>Community Chatbot</h1>
            <p className="text-muted">
              Ask about community rules, complaint steps, or resident/member details stored by your admin.
            </p>
          </div>
        </div>

        <div className="chatbot-suggestions">
          {suggestedPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="btn secondary chatbot-suggestion-btn"
              onClick={() => submitMessage(prompt)}
              disabled={sending}
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="chatbot-message-list">
          {messages.length === 0 ? (
            <div className="chatbot-empty card">
              <p style={{ marginBottom: '0.5rem' }}>Start with one of the suggested prompts or ask your own question.</p>
              <p className="text-muted">Only the latest 5 user exchanges are kept for speed.</p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message._id}
                className={`chatbot-bubble ${message.role === 'user' ? 'user' : 'bot'}`}
              >
                <span className="chatbot-role">{message.role === 'user' ? 'You' : 'Bot'}</span>
                <p>{message.text}</p>
              </div>
            ))
          )}
        </div>

        {error ? <div className="chatbot-feedback error">{error}</div> : null}

        <form className="chatbot-input-row" onSubmit={handleSubmit}>
          <input
            className="input-field"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about rules, complaints, or member details"
            style={{ marginBottom: 0 }}
          />
          <button className="btn" type="submit" disabled={sending}>
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatbotPage;
