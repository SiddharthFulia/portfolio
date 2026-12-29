// Placeholder RouteErrorBoundary shows while it reloads the page after a
// deploy: antd's shimmer on the page background.

import { Skeleton } from 'antd'

export default function PageLoader() {
  return (
    <div className="min-h-screen bg-bg pt-28 px-6 pb-16">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header band */}
        <Skeleton.Input active size="large" style={{ width: 320, height: 44 }} />
        <Skeleton paragraph={{ rows: 2, width: ['80%', '60%'] }} active title={false} />
        {/* 3 row blocks */}
        <div className="space-y-4 mt-8">
          {[1, 2, 3].map(i => (
            <Skeleton.Node key={i} active style={{ width: '100%', height: 110, borderRadius: 12 }} />
          ))}
        </div>
        {/* Grid of cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-6">
          {[...Array(8)].map((_, i) => (
            <Skeleton.Node key={i} active style={{ width: '100%', height: 120, borderRadius: 12 }} />
          ))}
        </div>
      </div>
    </div>
  )
}
