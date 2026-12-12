import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';
import { NewsArticle } from '../types/apknest';

export const NewsPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { news } = useApkNest();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!slug) {
      setArticle(null);
      document.title = 'Android News & App Guides – Speedy Modz';
      return;
    }

    const fromContext = news.find((n) => n.slug === slug);
    if (fromContext) {
      setArticle(fromContext);
      document.title = `${fromContext.title} – Speedy Modz News`;
      return;
    }

    let active = true;
    setLoading(true);
    fetch(`/api/news/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setArticle(data?.article ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, news]);

  if (slug) {
    if (loading) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-12">
          <div className="h-72 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      );
    }

    if (!article) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Article not found
          </h1>
          <Link
            to="/news"
            className="mt-4 inline-flex rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Browse All News
          </Link>
        </div>
      );
    }

    return (
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          to="/news"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-violet-700 dark:text-slate-400 dark:hover:text-violet-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Latest News
        </Link>

        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-violet-700 dark:text-violet-400">
              {article.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{article.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readTime}</span>
            <span aria-hidden="true">·</span>
            <span>By {article.author}</span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance] dark:text-white">
            {article.title}
          </h1>

          <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
            <img
              src={article.thumbnail}
              alt={article.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-4 pt-2 text-base leading-relaxed text-slate-700 dark:text-slate-300">
            {article.content.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold text-violet-700 dark:text-violet-400">
          Speedy Modz Editorial
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Latest Android News &amp; Guides
        </h1>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {news.map((item) => (
          <article
            key={item.id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-slate-800 dark:bg-[#131722]"
          >
            <Link to={`/news/${item.slug}`} className="aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800">
              <img
                src={item.thumbnail}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </Link>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-violet-700 dark:text-violet-400">
                  {item.category}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{item.publishedAt}</span>
              </div>
              <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900 dark:text-white">
                <Link to={`/news/${item.slug}`} className="hover:text-violet-700 dark:hover:text-violet-400">
                  {item.title}
                </Link>
              </h2>
              <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600 dark:text-slate-300">
                {item.shortDescription}
              </p>
              <Link
                to={`/news/${item.slug}`}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline dark:text-violet-400"
              >
                Read More
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
