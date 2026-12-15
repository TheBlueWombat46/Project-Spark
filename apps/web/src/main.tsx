import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter, Navigate, RouterProvider } from 'react-router-dom';
import { Layout } from './app/Layout';
import { DataProvider } from './shared/data/DataContext';
import { HomePage } from './modules/home/HomePage';
import { StubPage } from './modules/stubs/StubPage';
import { EntryPage } from './modules/explorer/EntryPage';
import { AdvancedPage } from './modules/explorer/AdvancedPage';
import { CommanderPage } from './modules/explorer/CommanderPage';
import { ResultsPage } from './modules/explorer/ResultsPage';
import { CardProfilePage } from './modules/explorer/CardProfilePage';
import { RulesPage } from './modules/rules/RulesPage';
import { BackgroundsPage } from './modules/explorer/BackgroundsPage';
import { PartnersPage } from './modules/explorer/PartnersPage';
import { CollectionPage } from './modules/collection/CollectionPage';
import { ComparePage } from './modules/explorer/ComparePage';
import './styles.css';

// Hash routing keeps deep links working on any static host used for owner previews.
const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/explorer', element: <EntryPage /> },
      { path: '/explorer/advanced', element: <AdvancedPage /> },
      { path: '/explorer/commanders', element: <CommanderPage /> },
      { path: '/explorer/results', element: <ResultsPage /> },
      { path: '/explorer/card/:id', element: <CardProfilePage /> },
      { path: '/explorer/compare', element: <ComparePage /> },
      { path: '/explorer/backgrounds/:id', element: <BackgroundsPage /> },
      { path: '/explorer/partners/:id', element: <PartnersPage /> },
      { path: '/anvil', element: <StubPage module="anvil" /> },
      { path: '/training', element: <StubPage module="training" /> },
      { path: '/collection', element: <CollectionPage /> },
      { path: '/battlegrounds', element: <StubPage module="battlegrounds" /> },
      { path: '/rules', element: <RulesPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DataProvider>
      <RouterProvider router={router} />
    </DataProvider>
  </StrictMode>,
);
