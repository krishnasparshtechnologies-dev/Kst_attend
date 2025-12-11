import React, { useState, useEffect } from 'react';
import { DashboardData } from '@/types/attendance';
import AnalyticsCard from './AnalyticsCard';
import TrendChart from './TrendChart';

interface DashboardProps {
  instituteId: string;
  isDarkMode?: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ instituteId, isDarkMode = false }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await fetch(
          `/api/analytics/dashboard/${instituteId}`
        );
        if (!response.ok) {
          throw new Error('Failed to fetch dashboard data');
        }
        const dashboardData: DashboardData = await response.json();
        setData(dashboardData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [instituteId]);

  if (loading) {
    return (
      <div className={`p-8 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-white'}`}>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-8 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-white'}`}>
        <p className="text-red-500">Error: {error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`p-8 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-white'}`}>
        <p>No data available</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-8 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <h1 className="text-4xl font-bold mb-8">Attendance Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <AnalyticsCard
          title="Total Users"
          value={data.realTimePresence.total}
          isDarkMode={isDarkMode}
          color="blue"
        />
        <AnalyticsCard
          title="Present"
          value={data.realTimePresence.present}
          isDarkMode={isDarkMode}
          color="green"
        />
        <AnalyticsCard
          title="Absent"
          value={data.realTimePresence.absent}
          isDarkMode={isDarkMode}
          color="red"
        />
        <AnalyticsCard
          title="Late"
          value={data.realTimePresence.late}
          isDarkMode={isDarkMode}
          color="yellow"
        />
      </div>

      <div className={`grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8`}>
        <div className={`p-6 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
          <h2 className="text-2xl font-semibold mb-4">Attendance Trend (7 Days)</h2>
          <TrendChart data={data.trends} isDarkMode={isDarkMode} />
        </div>

        <div className={`p-6 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
          <h2 className="text-2xl font-semibold mb-4">Role Breakdown</h2>
          <div className="space-y-4">
            {Object.entries(data.roleBreakdown).map(([role, stats]) => (
              <div key={role} className="space-y-2">
                <div className="flex justify-between">
                  <span className="capitalize font-medium">{role}</span>
                  <span>{stats.total} users</span>
                </div>
                <div className={`w-full h-4 rounded ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                  <div
                    className="h-full bg-green-500 rounded transition-all"
                    style={{
                      width: stats.total > 0 ? `${(stats.present / stats.total) * 100}%` : '0%',
                    }}
                  />
                </div>
                <div className="text-sm text-gray-500">
                  {stats.present} present, {stats.absent} absent
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
