// Layout route for /ai/*. Mounted once and kept mounted while moving between
// tools: the sub-nav never re-renders from scratch, only the page below swaps.
//
// Everything that may come and go lives inside, around the outlet:
//   • an error boundary per page, so one broken tool leaves the nav usable
//   • Suspense, so a tool's chunk loads under a sub-nav that is already there
// Every /ai/chat URL shares one key — switching chats must not remount the chat.
import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import RouteErrorBoundary from "../../components/RouteErrorBoundary";
import AISubNav from "../../components/ai/AISubNav";
import { PageBoot } from "../../components/loaders";
import { isChatPath, isEditorPath, listedTools, matchAI } from "../../data/aiStudios";
import "../../styles/ai.css";

export default function AISection() {
  const { pathname, search } = useLocation();
  const { studio } = matchAI(pathname, search);
  const hasTools = !!studio && listedTools(studio).length > 1;
  const pageKey = isChatPath(pathname) ? "/ai/chat" : pathname;

  return (
    <div className="ai-section bg-bg text-ink-1" data-tools={hasTools ? "" : undefined}>
      {!isEditorPath(pathname) && <AISubNav />}
      <RouteErrorBoundary key={pageKey}>
        <Suspense fallback={<PageBoot />}>
          <Outlet />
        </Suspense>
      </RouteErrorBoundary>
    </div>
  );
}
