import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import AttendanceReport from './components/AttendanceReport';
import ExportComponent from './components/ExportComponent';

type PageType = 'dashboard' | 'report' | 'export';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageType>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(false);

  const instituteId = 'inst-001';
  const userId = 'student-001';

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard instituteId={instituteId} isDarkMode={isDarkMode} />;
      case 'report':
        return (
          <AttendanceReport
            userId={userId}
            instituteId={instituteId}
            isDarkMode={isDarkMode}
          />
        );
      case 'export':
        return (
          <ExportComponent instituteId={instituteId} isDarkMode={isDarkMode} />
        );
      default:
        return <Dashboard instituteId={instituteId} isDarkMode={isDarkMode} />;
    }
  };

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <nav
        className={`${
          isDarkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'
        } shadow-lg`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-8">
              <h1 className="text-2xl font-bold">Attendance Insights</h1>
              <div className="hidden md:flex gap-4">
                <button
                  onClick={() => setCurrentPage('dashboard')}
                  className={`px-4 py-2 rounded transition-all ${
                    currentPage === 'dashboard'
                      ? 'bg-blue-600 text-white'
                      : isDarkMode
                      ? 'hover:bg-gray-700'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setCurrentPage('report')}
                  className={`px-4 py-2 rounded transition-all ${
                    currentPage === 'report'
                      ? 'bg-blue-600 text-white'
                      : isDarkMode
                      ? 'hover:bg-gray-700'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  Report
                </button>
                <button
                  onClick={() => setCurrentPage('export')}
                  className={`px-4 py-2 rounded transition-all ${
                    currentPage === 'export'
                      ? 'bg-blue-600 text-white'
                      : isDarkMode
                      ? 'hover:bg-gray-700'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  Export
                </button>
              </div>
            </div>

            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`px-4 py-2 rounded transition-all ${
                isDarkMode
                  ? 'bg-yellow-500 text-gray-900'
                  : 'bg-gray-800 text-yellow-400'
              }`}
            >
              {isDarkMode ? '☀️ Light' : '🌙 Dark'}
            </button>
          </div>
        </div>
      </nav>

      <main>{renderPage()}</main>
    </div>
  );
};

export default App;
