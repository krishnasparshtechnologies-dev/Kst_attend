import React, { useState } from 'react';
import { AttendanceAnalytics } from '@/types/attendance';

interface AttendanceReportProps {
  userId: string;
  instituteId: string;
  isDarkMode?: boolean;
}

const AttendanceReport: React.FC<AttendanceReportProps> = ({
  userId,
  instituteId,
  isDarkMode = false,
}) => {
  const [report, setReport] = useState<AttendanceAnalytics | null>(null);
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = async (selectedPeriod: 'daily' | 'weekly' | 'monthly') => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/analytics/${selectedPeriod}/${userId}/${instituteId}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch report');
      }

      const data: AttendanceAnalytics = await response.json();
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (newPeriod: 'daily' | 'weekly' | 'monthly') => {
    setPeriod(newPeriod);
    fetchReport(newPeriod);
  };

  React.useEffect(() => {
    fetchReport(period);
  }, [userId, instituteId]);

  return (
    <div className={`p-8 min-h-screen ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <h1 className="text-4xl font-bold mb-8">Attendance Report</h1>

      <div className="mb-6 flex gap-4">
        {(['daily', 'weekly', 'monthly'] as const).map((p) => (
          <button
            key={p}
            onClick={() => handlePeriodChange(p)}
            className={`px-6 py-2 rounded-lg font-medium transition-all ${
              period === p
                ? 'bg-blue-600 text-white'
                : isDarkMode
                ? 'bg-gray-800 text-gray-100 hover:bg-gray-700'
                : 'bg-white text-gray-900 hover:bg-gray-100'
            }`}
          >
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      {loading && <p className="text-center py-8">Loading report...</p>}

      {error && (
        <p className="text-red-500 text-center py-8">Error: {error}</p>
      )}

      {report && (
        <div className={`rounded-lg shadow-lg p-8 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="space-y-2">
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Total Days
              </p>
              <p className="text-3xl font-bold">{report.totalDays}</p>
            </div>

            <div className="space-y-2">
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Present
              </p>
              <p className="text-3xl font-bold text-green-500">
                {report.presentDays}
              </p>
            </div>

            <div className="space-y-2">
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Absent
              </p>
              <p className="text-3xl font-bold text-red-500">
                {report.absentDays}
              </p>
            </div>

            <div className="space-y-2">
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Attendance %
              </p>
              <p className="text-3xl font-bold text-blue-500">
                {report.attendancePercentage}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">Late Arrivals</h3>
              <p className="text-2xl font-bold text-yellow-500 mb-2">
                {report.lateDays}
              </p>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                {report.latePercentage}% of total days
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Leaves</h3>
              <p className="text-2xl font-bold text-purple-500 mb-2">
                {report.leaveDays}
              </p>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Approved absences
              </p>
            </div>
          </div>

          {report.subjectWise && report.subjectWise.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Subject-wise Attendance</h3>
              <div className={`rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'} p-4`}>
                <div className="space-y-3">
                  {report.subjectWise.map((subject) => (
                    <div key={subject.subjectId} className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-medium">{subject.subjectName}</p>
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                          {subject.attendedClasses}/{subject.totalClasses} classes
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">
                          {subject.attendancePercentage}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AttendanceReport;
