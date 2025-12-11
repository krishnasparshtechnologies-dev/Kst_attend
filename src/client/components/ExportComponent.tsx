import React, { useState } from 'react';

interface ExportComponentProps {
  instituteId: string;
  isDarkMode?: boolean;
}

const ExportComponent: React.FC<ExportComponentProps> = ({
  instituteId,
  isDarkMode = false,
}) => {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleExport = async (format: 'pdf' | 'excel') => {
    setExporting(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/exports/${format}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          instituteId,
          period,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to generate ${format.toUpperCase()}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `attendance_report_${period}_${Date.now()}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setMessage(`${format.toUpperCase()} exported successfully!`);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Export failed'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={`p-8 ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <h1 className="text-4xl font-bold mb-8">Export Attendance Report</h1>

      <div className={`rounded-lg shadow-lg p-8 max-w-md ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">
            Report Period
          </label>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'daily' | 'weekly' | 'monthly')}
            className={`w-full px-4 py-2 rounded border ${
              isDarkMode
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
            }`}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => handleExport('pdf')}
            disabled={exporting}
            className={`w-full px-6 py-3 rounded-lg font-medium transition-all ${
              exporting
                ? 'opacity-50 cursor-not-allowed'
                : isDarkMode
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-red-500 hover:bg-red-600 text-white'
            }`}
          >
            {exporting ? 'Exporting...' : 'Export as PDF'}
          </button>

          <button
            onClick={() => handleExport('excel')}
            disabled={exporting}
            className={`w-full px-6 py-3 rounded-lg font-medium transition-all ${
              exporting
                ? 'opacity-50 cursor-not-allowed'
                : isDarkMode
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
          >
            {exporting ? 'Exporting...' : 'Export as Excel'}
          </button>
        </div>

        {message && (
          <div
            className={`mt-4 p-4 rounded ${
              message.includes('successfully')
                ? isDarkMode
                  ? 'bg-green-900 text-green-200'
                  : 'bg-green-100 text-green-800'
                : isDarkMode
                ? 'bg-red-900 text-red-200'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExportComponent;
