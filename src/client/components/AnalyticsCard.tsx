import React from 'react';

interface AnalyticsCardProps {
  title: string;
  value: number;
  isDarkMode?: boolean;
  color?: 'blue' | 'green' | 'red' | 'yellow';
  percentage?: number;
}

const AnalyticsCard: React.FC<AnalyticsCardProps> = ({
  title,
  value,
  isDarkMode = false,
  color = 'blue',
  percentage,
}) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    red: 'from-red-500 to-red-600',
    yellow: 'from-yellow-500 to-yellow-600',
  };

  return (
    <div
      className={`p-6 rounded-lg shadow-lg bg-gradient-to-br ${colorClasses[color]} text-white`}
    >
      <div className="flex flex-col justify-between h-full">
        <h3 className="text-lg font-semibold opacity-90">{title}</h3>
        <div className="mt-4">
          <p className="text-4xl font-bold">{value}</p>
          {percentage && (
            <p className="text-sm opacity-75 mt-2">{percentage}%</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsCard;
