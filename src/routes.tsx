import type { ReactNode } from 'react';
import { lazy } from 'react';

const WelcomePage = lazy(() => import('./pages/WelcomePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const StudyMaterialsPage = lazy(() => import('./pages/StudyMaterialsPage'));
const MockTestsPage = lazy(() => import('./pages/MockTestsPage'));
const TakeTestPage = lazy(() => import('./pages/TakeTestPage'));
const TestResultsPage = lazy(() => import('./pages/TestResultsPage'));
const AITutorPage = lazy(() => import('./pages/AITutorPage'));
const FocusModePage = lazy(() => import('./pages/FocusModePage'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'));
const StudyPlannerPage = lazy(() => import('./pages/StudyPlannerPage'));
const SubscriptionPage = lazy(() => import('./pages/SubscriptionPage'));
const AdminPanelPage = lazy(() => import('./pages/AdminPanelPage'));

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: 'Welcome',
    path: '/',
    element: <WelcomePage />,
    visible: false,
  },
  {
    name: 'Login',
    path: '/login',
    element: <LoginPage />,
    visible: false,
  },
  {
    name: 'Register',
    path: '/register',
    element: <RegisterPage />,
    visible: false,
  },
  {
    name: 'Dashboard',
    path: '/dashboard',
    element: <DashboardPage />,
    visible: true,
  },
  {
    name: 'Study Materials',
    path: '/materials',
    element: <StudyMaterialsPage />,
    visible: true,
  },
  {
    name: 'Mock Tests',
    path: '/tests',
    element: <MockTestsPage />,
    visible: true,
  },
  {
    name: 'Take Test',
    path: '/tests/:testId',
    element: <TakeTestPage />,
    visible: false,
  },
  {
    name: 'Test Results',
    path: '/tests/:testId/results/:attemptId',
    element: <TestResultsPage />,
    visible: false,
  },
  {
    name: 'AI Tutor',
    path: '/tutor',
    element: <AITutorPage />,
    visible: true,
  },
  {
    name: 'Focus Mode',
    path: '/focus',
    element: <FocusModePage />,
    visible: true,
  },
  {
    name: 'Achievements',
    path: '/achievements',
    element: <AchievementsPage />,
    visible: true,
  },
  {
    name: 'Study Planner',
    path: '/planner',
    element: <StudyPlannerPage />,
    visible: true,
  },
  {
    name: 'Subscription',
    path: '/subscription',
    element: <SubscriptionPage />,
    visible: true,
  },
  {
    name: 'Admin Panel',
    path: '/admin',
    element: <AdminPanelPage />,
    visible: false,
  },
];

export default routes;
