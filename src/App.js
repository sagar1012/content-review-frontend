import React, { useState, useRef, useEffect } from 'react';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';

const REVIEW_TYPES = [
  { id: 'grammar', label: 'Grammar & Clarity', icon: '✍️', prompt: 'Review this content for grammar, clarity, and readability. Point out specific issues and suggest improvements.' },
  { id: 'tone', label: 'Tone & Voice', icon: '🎯', prompt: 'Analyze the tone and voice of this content. Is it appropriate for its purpose? Suggest adjustments if needed.' },
  { id: 'seo', label: 'SEO & Keywords', icon: '🔍', prompt: 'Review this content from an SEO perspective. Identify keyword opportunities, readability scores, and structural improvements.' },
  { id: 'factcheck', label: 'Fact Check', icon: '🔎', prompt: 'Review this content for factual accuracy. Flag any claims that may be incorrect, outdated, or need citations.' },
  { id: 'brand', label: 'Brand Alignment', icon: '💎', prompt: 'Review this content for brand consistency. Check if the messaging, tone, and positioning align with professional brand standards.' },
  { id: 'custom', label: 'Custom Review', icon: '⚙️', prompt: '' },
];

function App() {
  const [content, setContent] = useState('');
  const [selectedTypes, setSelectedTypes] = useState(
    REVIEW_TYPES.filter(t => t.id !== "custom")
  );
  const [customPrompt, setCustomPrompt] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [charCount, setCharCount] = useState(0);
  const resultRef = useRef(null); 
  const abortRef = useRef(null);

  useEffect(() => {
    setCharCount(content.length);
  }, [content]);

  useEffect(() => {
    if (result && resultRef.current) {
      resultRef.current.scrollTop = resultRef.current.scrollHeight;
    }
  }, [result]);

  const handleReview = async () => {
    if (!content.trim()) {
      setError('Please paste some content to review.');
      return;
    }

    setError('');
    setResult('');
    setLoading(true);
    setStreaming(true);

    const systemPrompt =
      'You are an expert content reviewer. Provide structured, actionable feedback. Use markdown formatting with clear sections and bullet points. Be specific and constructive.';

    const prompts = selectedTypes.map(t => {
      if (t.id === "custom") {
        return customPrompt || "";
      }
      return t.prompt;
    });

    const userPrompt = `
${prompts.join("\n\n")}

---
CONTENT TO REVIEW:
${content}
`;

    try {
      const response = await fetch(`${BACKEND_URL}/api/claude/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: userPrompt }],
          system: systemPrompt,
          max_tokens: 2048,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Server error');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const json = JSON.parse(line.slice(6));
              if (json.type === 'content_block_delta' && json.delta?.type === 'text_delta') {
                setResult(prev => prev + json.delta.text);
              }
              if (json.type === 'error') {
                throw new Error(json.error);
              }
            } catch (e) {
              // skip non-JSON lines
            }
          }
        }
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Make sure the backend server is running.');
    } finally {
      setLoading(false);
      setStreaming(false);
    }
  };

  const handleClear = () => {
    setContent('');
    setResult('');
    setError('');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
  };

  const renderMarkdown = (text) => {
    return text
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/^(?!<[hul])/gm, '')
      .trim();
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">◈</span>
            <span className="logo-text">ReviewAI</span>
          </div>
          <div className="header-badge"><svg width="13" height="13" viewBox="0 0 100 100" fill="currentColor" style={{ marginRight: "6px", verticalAlign: "middle", opacity: 0.85 }}><ellipse cx="50" cy="52" rx="13" ry="17" /><circle cx="50" cy="32" r="9" /><circle cx="45" cy="30" r="2.2" fill="#0d0d0d" /><circle cx="55" cy="30" r="2.2" fill="#0d0d0d" /><line x1="37" y1="48" x2="10" y2="38" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><line x1="37" y1="54" x2="8" y2="54" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><line x1="37" y1="60" x2="12" y2="70" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><line x1="38" y1="65" x2="18" y2="80" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><line x1="63" y1="48" x2="90" y2="38" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><line x1="63" y1="54" x2="92" y2="54" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><line x1="63" y1="60" x2="88" y2="70" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><line x1="62" y1="65" x2="82" y2="80" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><line x1="50" y1="69" x2="50" y2="92" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>Powered by SK</div>
        </div>
      </header>

      <main className="main">
        <div className="hero">
          <h1 className="hero-title">AI Content Review</h1>
          <p className="hero-sub">Paste your content, choose a review type, get expert feedback instantly.</p>
        </div>

        <div className="workspace">
          {/* Left: Input */}
          <div className="panel input-panel">
            <div className="panel-header">
              <span className="panel-label">Content</span>
              <span className="char-count">{charCount.toLocaleString()} chars</span>
            </div>

            <textarea
              className="content-textarea"
              placeholder="Paste your article, blog post, email, ad copy, or any text here..."
              value={content}
              onChange={e => setContent(e.target.value)}
              spellCheck={false}
            />

            <div className="review-types">
              <p className="types-label">Review Type</p>
              <div className="types-grid">
                {REVIEW_TYPES.map(type => (
                  <button
                    key={type.id}
                    className={`type-btn ${selectedTypes.some(t => t.id === type.id) ? 'active' : ''
                      }`}
                    onClick={() => {
                      setSelectedTypes(prev => {
                        const exists = prev.find(t => t.id === type.id);

                        // ✅ If custom selected → only custom
                        if (type.id === "custom") {
                          if (exists) {
                            return [];
                          }
                          return [type];
                        }

                        // ✅ If other selected → remove custom
                        let updated = prev.filter(t => t.id !== "custom");

                        if (exists) {
                          updated = updated.filter(t => t.id !== type.id);
                        } else {
                          updated = [...updated, type];
                        }

                        return updated;
                      });
                    }}
                  >
                    <span className="type-icon">{type.icon}</span>
                    <span className="type-name">{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {selectedTypes.some(t => t.id === "custom") && (
              <div className="custom-prompt-wrap">
                <textarea
                  className="custom-prompt"
                  placeholder="Describe what you want reviewed..."
                  value={customPrompt}
                  onChange={e => setCustomPrompt(e.target.value)}
                  rows={3}
                />
              </div>
            )}

            {error && <div className="error-msg">⚠ {error}</div>}

            <div className="actions">
              <button className="btn-clear" onClick={handleClear}>Clear</button>
              <button
                className="btn-review"
                onClick={handleReview}
                disabled={loading || !content.trim()}
              >
                {loading ? (
                  <><span className="spinner" />Reviewing…</>
                ) : (
                  <><span>◈</span> Review Content</>
                )}
              </button>
            </div>
          </div>

          {/* Right: Output */}
          <div className="panel result-panel">
            <div className="panel-header">
              <span className="panel-label">
                {streaming ? <><span className="live-dot" />Streaming…</> : 'Feedback'}
              </span>
              {result && (
                <button className="copy-btn" onClick={handleCopy}>Copy</button>
              )}
            </div>

            <div className="result-body" ref={resultRef}>
              {!result && !loading && (
                <div className="empty-state">
                  <div className="empty-icon">◈</div>
                  <p>Your AI review will appear here.</p>
                  <p className="empty-hint">Select a review type and click <strong>Review Content</strong>.</p>
                </div>
              )}
              {result && (
                <div
                  className="result-content"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(result) }}
                />
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
