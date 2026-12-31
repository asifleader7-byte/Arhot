import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMemo } from 'react';
import type { CategoryItem, VideoItem } from '../../types';
import { formatViews } from '../../lib/validation';

interface StatsPanelProps {
  videos: VideoItem[];
  categories: CategoryItem[];
}

export function StatsPanel({ videos, categories }: StatsPanelProps) {
  const summary = useMemo(() => {
    const published = videos.filter((v) => v.status === 'published').length;
    const draft = videos.length - published;
    const featured = videos.filter((v) => v.featured).length;
    const totalViews = videos.reduce((acc, v) => acc + v.views, 0);
    return { published, draft, featured, totalViews };
  }, [videos]);

  const byCategory = useMemo(() => {
    return categories.map((cat) => {
      const catVideos = videos.filter((v) => v.categoryId === cat.id);
      return {
        name: cat.name,
        count: catVideos.length,
        views: catVideos.reduce((acc, v) => acc + v.views, 0),
        color: cat.color,
      };
    });
  }, [videos, categories]);

  const topVideos = useMemo(
    () => [...videos].sort((a, b) => b.views - a.views).slice(0, 6),
    [videos]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Basic Statistics</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Live counts and category breakdown directly from your video catalog.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Views', value: formatViews(summary.totalViews), color: '#00F5FF' },
          { label: 'Published Videos', value: String(summary.published), color: '#9D4EDD' },
          { label: 'Draft Videos', value: String(summary.draft), color: '#FF2A85' },
          { label: 'Featured Videos', value: String(summary.featured), color: '#F5C451' },
        ].map((item) => (
          <div key={item.label} className="glass-panel rounded-2xl p-5">
            <div className="text-xs text-zinc-400">{item.label}</div>
            <div
              className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold mt-2"
              style={{ color: item.color }}
            >
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            Videos by Category
          </h3>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory} margin={{ top: 10, right: 12, left: -18, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#a1a1aa" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b0b12',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {byCategory.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            Top Performing Videos
          </h3>
          <div className="divide-y divide-white/8">
            {topVideos.length === 0 ? (
              <p className="text-sm text-zinc-400 py-8 text-center">No videos recorded yet.</p>
            ) : (
              topVideos.map((v, idx) => (
                <div key={v.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="font-mono tabular-nums text-xs text-zinc-500 w-5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm text-white font-medium truncate">{v.title}</div>
                      <div className="text-xs text-zinc-400">{v.categoryName}</div>
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-sm text-[#00F5FF] shrink-0">
                    {formatViews(v.views)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
