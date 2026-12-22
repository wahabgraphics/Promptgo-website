import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Renders one admin-pasted Adsterra snippet (banner / native banner)
 * inside an isolated iframe so each placement on the page is independent
 * (Adsterra banner code sets a global `atOptions`, so multiple placements
 * in the same document would clash).
 *
 * The snippet comes from the blog editor's dedicated ad-code field only.
 * Raw HTML inside Markdown content is never executed (see MarkdownContent).
 */
export const BlogAdSlot: React.FC<{ code: string; isDark?: boolean }> = ({ code, isDark }) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [height, setHeight] = useState(90);

  const srcDoc = useMemo(() => {
    const snippet = (code || '').trim();
    if (!snippet) return '';
    return [
      '<!doctype html><html><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<style>html,body{margin:0;padding:0;text-align:center;overflow:hidden;background:transparent}',
      'img,iframe{max-width:100%}</style></head><body>',
      snippet,
      '<script>',
      'function reportHeight(){try{parent.postMessage({type:"blog-ad-height",height:document.documentElement.scrollHeight},"*")}catch(e){}}',
      'window.addEventListener("load",reportHeight);',
      'setInterval(reportHeight,1000);reportHeight();',
      '</' + 'script></body></html>'
    ].join('');
  }, [code]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const data = event.data as { type?: string; height?: number } | null;
      if (data?.type === 'blog-ad-height' && typeof data.height === 'number' && data.height > 0) {
        setHeight(Math.min(800, Math.max(60, Math.ceil(data.height))));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  if (!srcDoc) return null;

  return (
    <div className="my-8 text-center" aria-label="Advertisement">
      <p
        className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-2 ${
          isDark ? 'text-zinc-500' : 'text-zinc-400'
        }`}
      >
        Advertisement
      </p>
      <iframe
        ref={iframeRef}
        title="Advertisement"
        srcDoc={srcDoc}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        scrolling="no"
        loading="lazy"
        style={{
          width: '100%',
          maxWidth: '100%',
          height: `${height}px`,
          minHeight: '60px',
          border: 0,
          display: 'block',
          margin: '0 auto',
          overflow: 'hidden'
        }}
      />
    </div>
  );
};

/** Admin preview placeholder — never loads the real ad script. */
export const BlogAdPlaceholder: React.FC = () => (
  <div className="my-8 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50 px-6 py-8 text-center">
    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500">
      Advertisement
    </p>
    <p className="text-sm font-bold text-amber-700 mt-1">Adsterra Ad — preview only</p>
    <p className="text-[11px] text-amber-600 mt-1">
      The real ad loads on the published article. It is not loaded here, so previewing never
      creates ad impressions.
    </p>
  </div>
);
