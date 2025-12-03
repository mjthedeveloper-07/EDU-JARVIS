import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface MarkdownRendererProps {
  content: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  return (
    <div className="prose prose-sm prose-invert max-w-none">
      <ReactMarkdown 
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          table: ({node, ...props}) => (
            <div className="overflow-x-auto my-4 border border-white/10 rounded-lg bg-white/5">
              <table className="min-w-full divide-y divide-white/10" {...props} />
            </div>
          ),
          th: ({node, ...props}) => (
            <th className="px-3 py-2 bg-white/10 text-left text-xs font-semibold text-cyan-300 uppercase tracking-wider" {...props} />
          ),
          td: ({node, ...props}) => (
            <td className="px-3 py-2 whitespace-pre-wrap text-sm text-slate-300 border-t border-white/5" {...props} />
          ),
          code: ({node, className, children, ...props}) => {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !String(children).includes('\n');
            return !isInline ? (
              <pre className="bg-[#0b0f19] border border-white/10 text-slate-200 p-3 rounded-lg overflow-x-auto my-3 text-xs shadow-inner">
                <code className={className} {...props}>
                  {children}
                </code>
              </pre>
            ) : (
              <code className="bg-white/10 text-cyan-200 px-1.5 py-0.5 rounded text-sm font-mono border border-white/5" {...props}>
                {children}
              </code>
            );
          },
          ul: ({node, ...props}) => <ul className="list-disc list-outside ml-5 my-2 space-y-1 text-slate-300" {...props} />,
          ol: ({node, ...props}) => <ol className="list-decimal list-outside ml-5 my-2 space-y-1 text-slate-300" {...props} />,
          li: ({node, ...props}) => <li className="text-sm leading-relaxed" {...props} />,
          h1: ({node, ...props}) => <h1 className="text-xl font-bold my-3 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400 border-b border-white/10 pb-2" {...props} />,
          h2: ({node, ...props}) => <h2 className="text-lg font-bold my-3 text-cyan-300" {...props} />,
          h3: ({node, ...props}) => <h3 className="text-md font-bold my-2 text-purple-300" {...props} />,
          p: ({node, ...props}) => <p className="my-2 text-sm leading-relaxed text-slate-300" {...props} />,
          blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-cyan-500 pl-4 italic text-slate-400 my-3 bg-white/5 py-2 pr-2 rounded-r-lg" {...props} />,
          strong: ({node, ...props}) => <strong className="text-slate-100 font-bold" {...props} />,
          a: ({node, ...props}) => <a className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;