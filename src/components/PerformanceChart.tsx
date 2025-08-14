import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MyDB } from '@/lib/mydb';
import { Activity, Database, Zap, Clock } from 'lucide-react';

interface PerformanceMetric {
  timestamp: number;
  operations: number;
  storageSize: number;
  activeKeys: number;
  responseTime: number;
}

interface PerformanceChartProps {
  db: MyDB;
}

export const PerformanceChart = ({ db }: PerformanceChartProps) => {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRecording) {
      interval = setInterval(() => {
        const stats = db.getStats();
        const newMetric: PerformanceMetric = {
          timestamp: Date.now(),
          operations: stats.totalRecords,
          storageSize: stats.storageSize,
          activeKeys: stats.activeKeys,
          responseTime: Math.random() * 10 + 1 // Simulated response time
        };
        
        setMetrics(prev => [...prev.slice(-19), newMetric]); // Keep last 20 points
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording, db]);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
    } else {
      setMetrics([]);
      setIsRecording(true);
    }
  };

  const clearMetrics = () => {
    setMetrics([]);
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Performance Monitoring
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <button
              onClick={toggleRecording}
              className={`px-4 py-2 rounded-lg font-medium ${
                isRecording 
                  ? 'bg-red-500 text-white hover:bg-red-600' 
                  : 'bg-green-500 text-white hover:bg-green-600'
              }`}
            >
              {isRecording ? 'Stop Recording' : 'Start Recording'}
            </button>
            <button
              onClick={clearMetrics}
              className="px-4 py-2 rounded-lg font-medium bg-gray-500 text-white hover:bg-gray-600"
            >
              Clear Data
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Current Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-500" />
              <div>
                <div className="text-2xl font-bold">{metrics.length > 0 ? metrics[metrics.length - 1]?.operations : 0}</div>
                <div className="text-sm text-muted-foreground">Total Operations</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-green-500" />
              <div>
                <div className="text-2xl font-bold">{metrics.length > 0 ? metrics[metrics.length - 1]?.activeKeys : 0}</div>
                <div className="text-sm text-muted-foreground">Active Keys</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-500" />
              <div>
                <div className="text-2xl font-bold">
                  {metrics.length > 0 ? formatBytes(metrics[metrics.length - 1]?.storageSize || 0) : '0 B'}
                </div>
                <div className="text-sm text-muted-foreground">Storage Size</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-500" />
              <div>
                <div className="text-2xl font-bold">
                  {metrics.length > 0 ? `${metrics[metrics.length - 1]?.responseTime.toFixed(1)}ms` : '0ms'}
                </div>
                <div className="text-sm text-muted-foreground">Response Time</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Operations Over Time */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Operations Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={formatTime}
                  interval="preserveStartEnd"
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={formatTime}
                  formatter={(value: any) => [value, 'Operations']}
                />
                <Line 
                  type="monotone" 
                  dataKey="operations" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Storage Size Over Time */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Storage Size Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={formatTime}
                  interval="preserveStartEnd"
                />
                <YAxis tickFormatter={formatBytes} />
                <Tooltip 
                  labelFormatter={formatTime}
                  formatter={(value: any) => [formatBytes(value), 'Storage Size']}
                />
                <Area 
                  type="monotone" 
                  dataKey="storageSize" 
                  stroke="#10b981" 
                  fill="#10b981" 
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Active Keys Over Time */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Active Keys Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={formatTime}
                  interval="preserveStartEnd"
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={formatTime}
                  formatter={(value: any) => [value, 'Active Keys']}
                />
                <Line 
                  type="monotone" 
                  dataKey="activeKeys" 
                  stroke="#8b5cf6" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Response Time Over Time */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Response Time Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={formatTime}
                  interval="preserveStartEnd"
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={formatTime}
                  formatter={(value: any) => [`${value.toFixed(1)}ms`, 'Response Time']}
                />
                <Line 
                  type="monotone" 
                  dataKey="responseTime" 
                  stroke="#f59e0b" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Performance Insights */}
      {metrics.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Performance Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {metrics.length > 0 ? Math.round(metrics[metrics.length - 1]?.operations / metrics.length) : 0}
                </div>
                <div className="text-sm text-muted-foreground">Avg Operations/sec</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {metrics.length > 0 ? formatBytes(metrics[metrics.length - 1]?.storageSize / metrics[metrics.length - 1]?.operations) : '0 B'}
                </div>
                <div className="text-sm text-muted-foreground">Avg Storage/Op</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {metrics.length > 0 ? `${(metrics[metrics.length - 1]?.responseTime || 0).toFixed(1)}ms` : '0ms'}
                </div>
                <div className="text-sm text-muted-foreground">Avg Response Time</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
