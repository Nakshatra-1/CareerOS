import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CareerProvider, useCareer } from './context/CareerContext';
import { AppShell } from './components/layout/AppShell';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { LearnPage } from './pages/LearnPage';
import { BuildPage } from './pages/BuildPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { IdentityPage } from './pages/IdentityPage';
import { JobsPage } from './pages/JobsPage';
import { AgentPage } from './pages/AgentPage';

function AppRoutes() {
  const { isOnboarded } = useCareer();

  if (!isOnboarded) {
    return <OnboardingPage />;
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/build" element={<BuildPage />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/identity" element={<IdentityPage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/agent" element={<AgentPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <CareerProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </CareerProvider>
  );
}
