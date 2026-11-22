import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom'
import Designer from './Designer'
import BattleSimulator from './BattleSimulator'
import { Dashboard } from './Dashboard'
import { BattleList } from './BattleList'
import { Login } from './Login';
import { Init } from "./Init";
import { UserInfo } from "./UserInfo";
import { useCurrentUser } from "./hooks";

function ProtectedRoute({ currentUser, children }: { children: React.ReactNode }) {
    if (!currentUser) {
        return <Navigate to="/login" replace />;
    }
    return <>{children}</>;
}

function App() {
  const { currentUser, currentUserInitialized, updateCurrentUser, resetCurrentUser } = useCurrentUser();

  return (
    <Router>
      <div className="min-w-[360px] min-h-screen flex flex-col bg-gray-900">
          <nav className="bg-gray-800 text-white p-1 flex justify-between shadow-md border-b border-gray-700 items-center">
              <Link to="/">
                  <div className="flex gap-3 items-center">
                      <img src="/favicon.png" alt="BCR Logo" className="w-10 h-10 object-contain" />
                      <p className="font-bold sm:text-xl md:text-3xl text-blue-400 mr-4 hidden sm:block">
                          Bot Clash: Reassembled
                      </p>
                  </div>
              </Link>
              {currentUserInitialized && !!currentUser && <UserInfo
                  currentUser={currentUser}
                  resetCurrentUser={resetCurrentUser}
              />}
          </nav>
          <div className="flex flex-col flex-grow">
            <Routes>
                <Route path="/login" element={
                    <Login
                        currentUserInitialized={currentUserInitialized}
                        updateCurrentUser={updateCurrentUser}
                        resetCurrentUser={resetCurrentUser}
                    />
                } />
                <Route path="/" element={
                    <Init
                        currentUserInitialized={currentUserInitialized}
                        currentUser={currentUser}
                    />
                }>
                    <Route path="/dashboard" element={<ProtectedRoute currentUser={currentUser}><Dashboard /></ProtectedRoute>} />
                    <Route path="/designer" element={<ProtectedRoute currentUser={currentUser}><Designer /></ProtectedRoute>} />
                    <Route path="/battle-sim" element={<ProtectedRoute currentUser={currentUser}><BattleSimulator /></ProtectedRoute>} />
                    <Route path="/battle-list" element={<ProtectedRoute currentUser={currentUser}><BattleList /></ProtectedRoute>} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
      </div>
    </Router>
  );
}

export default App;
