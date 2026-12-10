import { useEffect, useState, type ReactNode } from 'react';

/** Keep visited tools alive until the signed-in workspace is unmounted. */
export default function WorkspaceView({ active, children }: { active: boolean; children: ReactNode }) {
  const [visited, setVisited] = useState(active);
  useEffect(() => { if (active) setVisited(true); }, [active]);
  if (!active && !visited) return null;
  return <div hidden={!active} className="h-full min-h-0">{children}</div>;
}