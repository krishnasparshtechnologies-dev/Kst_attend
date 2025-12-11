import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface TrendData {
  date: string;
  attendance: number;
}

interface TrendChartProps {
  data: TrendData[];
  isDarkMode?: boolean;
}

const TrendChart: React.FC<TrendChartProps> = ({ data, isDarkMode = false }) => {
  const textColor = isDarkMode ? '#e5e7eb' : '#1f2937';
  const gridColor = isDarkMode ? '#4b5563' : '#e5e7eb';

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        <XAxis
          dataKey="date"
          stroke={textColor}
          tick={{ fontSize: 12 }}
        />
        <YAxis
          stroke={textColor}
          tick={{ fontSize: 12 }}
          label={{ value: 'Attendance %', angle: -90, position: 'insideLeft' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff',
            border: `1px solid ${gridColor}`,
            borderRadius: '8px',
            color: textColor,
          }}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="attendance"
          stroke="#10b981"
          strokeWidth={2}
          dot={{ fill: '#10b981', r: 4 }}
          activeDot={{ r: 6 }}
          name="Attendance %"
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default TrendChart;
