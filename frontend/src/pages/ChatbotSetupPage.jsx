import React, { useEffect, useMemo, useState } from 'react';
import {
  getChatbotSetup,
  saveChatbotConfig,
  validateChatbotJson,
} from '../api/api';

const DEFAULT_PROMPT = `You are an AI assistant that converts unstructured community data into structured JSON for a chatbot.

STRICT INSTRUCTIONS:

Output ONLY valid JSON
Do NOT include explanations
Do NOT include markdown
Ensure all fields exist (even if empty)

Convert the following data into this format:

{
"faqs": [
{
"question": "",
"answer": ""
}
],
"rules": [],
"complaint_flow": [],
"members": [
{
"name": "",
"flat": "",
"phone": "",
"details": ""
}
]
}

GUIDELINES:

FAQs:
Extract common questions and answers
Make them clear and user-friendly
Rules:
Short bullet points
No long paragraphs
Complaint Flow:
Step-by-step process
Simple instructions
Members:
Extract only if data is available
Keep fields structured
If any section is missing -> return empty array []

Now process the following data:

[PASTE YOUR COMMUNITY DATA HERE]`;

const ChatbotSetupPage = () => {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [jsonInput, setJsonInput] = useState('');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSetup = async () => {
      try {
        const res = await getChatbotSetup();
        const data = res.data.data;
        setPrompt(data.instructions?.prompt || DEFAULT_PROMPT);
        if (data.chatbot) {
          setPreview(data.chatbot);
          setJsonInput(JSON.stringify({
            faqs: data.chatbot.faqs || [],
            rules: data.chatbot.rules || [],
            complaint_flow: data.chatbot.complaintFlow || [],
            members: data.chatbot.members || [],
          }, null, 2));
        }
      } catch (setupError) {
        console.error(setupError);
        setError(setupError.response?.data?.message || 'Failed to load chatbot setup details');
      } finally {
        setLoading(false);
      }
    };

    loadSetup();
  }, []);

  const previewCounts = useMemo(() => ({
    faqs: preview?.faqs?.length || 0,
    rules: preview?.rules?.length || 0,
    complaintFlow: preview?.complaintFlow?.length || 0,
    members: preview?.members?.length || 0,
  }), [preview]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setFeedback('Prompt copied to clipboard.');
      setError('');
    } catch (copyError) {
      console.error(copyError);
      setError('Could not copy prompt. You can still select and copy it manually.');
    }
  };

  const handleValidate = async () => {
    if (!jsonInput.trim()) {
      setError('Paste chatbot JSON before validating.');
      setFeedback('');
      return;
    }

    setValidating(true);
    setError('');
    setFeedback('');

    try {
      const res = await validateChatbotJson(jsonInput);
      setPreview(res.data.data);
      setFeedback('JSON is valid and ready to save.');
    } catch (validationError) {
      console.error(validationError);
      setError(validationError.response?.data?.message || 'Validation failed');
    } finally {
      setValidating(false);
    }
  };

  const handleSave = async () => {
    if (!jsonInput.trim()) {
      setError('Paste chatbot JSON before saving.');
      setFeedback('');
      return;
    }

    setSaving(true);
    setError('');
    setFeedback('');

    try {
      const res = await saveChatbotConfig(jsonInput);
      setPreview(res.data.data);
      setFeedback('Chatbot data saved successfully.');
    } catch (saveError) {
      console.error(saveError);
      setError(saveError.response?.data?.message || 'Failed to save chatbot data');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="card text-center p-4">Loading chatbot setup...</div>;
  }

  return (
    <div className="dashboard-wrapper chatbot-setup-page">
      <div className="header mb-4">
        <h1>Setup Your Community Chatbot</h1>
        <p>Convert community docs into structured data once, then let residents chat with it instantly.</p>
      </div>

      <div className="chatbot-admin-grid">
        <section className="card">
          <h2 className="mb-2" style={{ fontSize: '1.2rem' }}>Step 1: Collect Your Data</h2>
          <div className="chatbot-checklist">
            <p>Community rules / guidelines (PDF or text)</p>
            <p>Complaint process</p>
            <p>Member/resident details (optional)</p>
            <p>FAQs (optional)</p>
          </div>

          <h2 className="mb-2 mt-4" style={{ fontSize: '1.2rem' }}>Step 2: Copy This Prompt</h2>
          <textarea
            className="input-field chatbot-prompt"
            value={prompt}
            readOnly
            rows="22"
          />
          <button className="btn secondary" type="button" onClick={handleCopyPrompt}>
            Copy Prompt
          </button>

          <h2 className="mb-2 mt-4" style={{ fontSize: '1.2rem' }}>Step 3: Use Any AI Tool</h2>
          <div className="chatbot-chip-row">
            <span className="request-pill">ChatGPT</span>
            <span className="request-pill">Claude</span>
            <span className="request-pill">Gemini</span>
          </div>

          <h2 className="mb-2 mt-4" style={{ fontSize: '1.2rem' }}>Step 4: Copy The JSON Output</h2>
          <h2 className="mb-2 mt-2" style={{ fontSize: '1.2rem' }}>Step 5: Paste Below</h2>
          <textarea
            className="input-field"
            value={jsonInput}
            onChange={(event) => setJsonInput(event.target.value)}
            rows="18"
            placeholder='Paste the JSON returned by the AI tool here'
          />

          <div className="chatbot-action-row">
            <button className="btn secondary" type="button" onClick={handleValidate} disabled={validating}>
              {validating ? 'Validating...' : 'Validate JSON'}
            </button>
            <button className="btn" type="button" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Chatbot Data'}
            </button>
          </div>

          {feedback ? <div className="chatbot-feedback success mt-2">{feedback}</div> : null}
          {error ? <div className="chatbot-feedback error mt-2">{error}</div> : null}
        </section>

        <aside className="card">
          <h2 className="mb-2" style={{ fontSize: '1.2rem' }}>Preview Chatbot Data</h2>
          <div className="chatbot-preview-stats mb-4">
            <div className="chatbot-stat-card">
              <strong>{previewCounts.faqs}</strong>
              <span>FAQs</span>
            </div>
            <div className="chatbot-stat-card">
              <strong>{previewCounts.rules}</strong>
              <span>Rules</span>
            </div>
            <div className="chatbot-stat-card">
              <strong>{previewCounts.complaintFlow}</strong>
              <span>Complaint Steps</span>
            </div>
            <div className="chatbot-stat-card">
              <strong>{previewCounts.members}</strong>
              <span>Members</span>
            </div>
          </div>

          {!preview ? (
            <div className="text-muted">No chatbot data saved yet for this community.</div>
          ) : (
            <div className="chatbot-preview-sections">
              <div>
                <h3 className="mb-1">FAQs</h3>
                {preview.faqs?.length ? preview.faqs.slice(0, 4).map((faq, index) => (
                  <div key={`${faq.question}-${index}`} className="chatbot-preview-item">
                    <strong>{faq.question || 'Untitled question'}</strong>
                    <p>{faq.answer || 'No answer provided.'}</p>
                  </div>
                )) : <p className="text-muted">No FAQs configured.</p>}
              </div>

              <div>
                <h3 className="mb-1">Rules</h3>
                {preview.rules?.length ? preview.rules.slice(0, 6).map((rule, index) => (
                  <p key={`${rule}-${index}`} className="chatbot-preview-line">{rule}</p>
                )) : <p className="text-muted">No rules configured.</p>}
              </div>

              <div>
                <h3 className="mb-1">Complaint Flow</h3>
                {preview.complaintFlow?.length ? preview.complaintFlow.map((step, index) => (
                  <p key={`${step}-${index}`} className="chatbot-preview-line">{index + 1}. {step}</p>
                )) : <p className="text-muted">No complaint flow configured.</p>}
              </div>

              <div>
                <h3 className="mb-1">Members</h3>
                {preview.members?.length ? preview.members.slice(0, 5).map((member, index) => (
                  <div key={`${member.name}-${member.flat}-${index}`} className="chatbot-preview-item">
                    <strong>{member.name || 'Unknown member'}</strong>
                    <p>Flat: {member.flat || 'N/A'}</p>
                    <p>Phone: {member.phone || 'N/A'}</p>
                    <p>{member.details || 'No details provided.'}</p>
                  </div>
                )) : <p className="text-muted">No members configured.</p>}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default ChatbotSetupPage;
