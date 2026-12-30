"use client";

export default function PullQuotesInput({
  quotes,
  onChange,
  lang,
  disabled = false,
}: {
  quotes: string[];
  onChange: (next: string[]) => void;
  lang: string;
  disabled?: boolean;
}) {
  function updateQuote(index: number, value: string) {
    const next = [...quotes];
    next[index] = value;
    onChange(next);
  }

  function removeQuote(index: number) {
    onChange(quotes.filter((_, i) => i !== index));
  }

  function addQuote() {
    onChange([...quotes, ""]);
  }

  return (
    <div className="pj-pull-quotes-editor">
      <div className="pj-pull-quotes-head">
        <span className="pj-field-name">Pull quotes (optional)</span>
        <button
          type="button"
          className="pj-mini-btn"
          onClick={addQuote}
          disabled={disabled}
        >
          + Add quote
        </button>
      </div>

      {quotes.length === 0 ? (
        <p className="pj-field-hint">
          Separate featured quotes for this language (in addition to blockquotes inside the article body).
        </p>
      ) : (
        <div className="pj-pull-quotes-list">
          {quotes.map((quote, index) => (
            <div key={index} className="pj-pull-quote-row">
              <textarea
                className="pj-input"
                rows={2}
                lang={lang}
                value={quote}
                onChange={(event) => updateQuote(index, event.target.value)}
                placeholder={`Pull quote ${index + 1}…`}
                disabled={disabled}
                aria-label={`Pull quote ${index + 1}`}
              />
              <button
                type="button"
                className="pj-mini-btn danger-ghost"
                onClick={() => removeQuote(index)}
                disabled={disabled}
                aria-label={`Remove pull quote ${index + 1}`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
