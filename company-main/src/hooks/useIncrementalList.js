import { useEffect, useMemo, useState } from 'react';

function normalizeBatchSize(value, fallback = 6) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) return fallback;

  const normalized = Math.floor(parsed);
  return normalized > 0 ? normalized : fallback;
}

export function useIncrementalList(items, batchSize, resetDeps = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const pageSize = normalizeBatchSize(batchSize);
  const resetKey = JSON.stringify(resetDeps);
  const [visibleCount, setVisibleCount] = useState(pageSize);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [pageSize, resetKey]);

  const visibleItems = useMemo(() => safeItems.slice(0, visibleCount), [safeItems, visibleCount]);
  const hasMore = visibleCount < safeItems.length;

  const showMore = () => {
    setVisibleCount((currentCount) => currentCount + pageSize);
  };

  return {
    hasMore,
    pageSize,
    showMore,
    visibleCount,
    visibleItems,
  };
}