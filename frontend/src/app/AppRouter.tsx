import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { ROUTES } from '../constants/routes'
import { MainLayout } from '../layouts/MainLayout'
import { AgentCenterPage } from '../pages/AgentCenterPage'
import { EvidencePage } from '../pages/EvidencePage'
import { GraphPage } from '../pages/GraphPage'
import { HomePage } from '../pages/HomePage'
import { NewAnalysisPage } from '../pages/NewAnalysisPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ReviewPage } from '../pages/ReviewPage'
import { SummaryPage } from '../pages/SummaryPage'

const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      { path: ROUTES.home, element: <HomePage /> },
      { path: ROUTES.newAnalysis, element: <NewAnalysisPage /> },
      { path: ROUTES.agents, element: <AgentCenterPage /> },
      { path: ROUTES.review, element: <ReviewPage /> },
      { path: ROUTES.graph, element: <GraphPage /> },
      { path: ROUTES.evidence, element: <EvidencePage /> },
      { path: ROUTES.summary, element: <SummaryPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
