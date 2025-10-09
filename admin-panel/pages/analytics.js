import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import AuthService from '../lib/authService';
import AnalyticsService from '../lib/analyticsService';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { 
  TrendingUp, 
  Users, 
  Music, 
  Download, 
  Calendar,
  FileDown,
  RefreshCw,
  Filter
} from 'lucide-react';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function Analytics() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);
  
  // Date filter state
  const [dateRange, setDateRange] = useState('7days');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  
  // Analytics data
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalPlays: 0,
    totalDownloads: 0,
    totalHymns: 0,
    hymnsWithAudio: 0
  });
  
  const [mostPlayedHymns, setMostPlayedHymns] = useState([]);
  const [mostActiveUsers, setMostActiveUsers] = useState([]);
  const [dailyActivity, setDailyActivity] = useState([]);
  const [userGrowth, setUserGrowth] = useState([]);
  const [collectionStats, setCollectionStats] = useState([]);

  // Check authentication
  useEffect(() => {
    const session = localStorage.getItem('cfl_admin_session');
    if (!session) {
      router.push('/login');
    } else {
      setCurrentUser(JSON.parse(session));
    }
  }, [router]);

  // Load analytics data
  const loadAnalytics = async () => {
    setLoading(true);
    try {
      // Get date range
      const { startDate, endDate } = getDateRange();
      
      // Load all analytics
      const [
        mostPlayed,
        activeUsers,
        dailyAct,
        userGr,
        collStats
      ] = await Promise.all([
        AnalyticsService.getMostPlayedHymns(10),
        AnalyticsService.getMostActiveUsers(10),
        AnalyticsService.getDailyActivity(startDate, endDate),
        AnalyticsService.getUserGrowth(startDate, endDate),
        AnalyticsService.getCollectionStats()
      ]);

      setMostPlayedHymns(mostPlayed);
      setMostActiveUsers(activeUsers);
      setDailyActivity(dailyAct);
      setUserGrowth(userGr);
      setCollectionStats(collStats);
      
      // Calculate summary stats
      const totalPlays = dailyAct.reduce((sum, day) => sum + day.plays, 0);
      const totalDownloads = dailyAct.reduce((sum, day) => sum + day.downloads, 0);
      
      setStats({
        totalUsers: userGr[userGr.length - 1]?.total_users || 0,
        activeUsers: activeUsers.length,
        totalPlays,
        totalDownloads,
        totalHymns: collStats.reduce((sum, col) => sum + col.hymn_count, 0),
        hymnsWithAudio: collStats.reduce((sum, col) => sum + col.audio_count, 0)
      });
      
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadAnalytics();
    }
  }, [currentUser, dateRange, customStartDate, customEndDate]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        loadAnalytics();
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const getDateRange = () => {
    const endDate = new Date();
    let startDate = new Date();
    
    switch (dateRange) {
      case '24hours':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case '7days':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30days':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90days':
        startDate.setDate(startDate.getDate() - 90);
        break;
      case 'custom':
        if (customStartDate && customEndDate) {
          return {
            startDate: new Date(customStartDate),
            endDate: new Date(customEndDate)
          };
        }
        break;
    }
    
    return { startDate, endDate };
  };

  // Export to CSV
  const exportToCSV = () => {
    const csvData = [];
    
    // Header
    csvData.push(['CFL Hymnal Analytics Report']);
    csvData.push(['Generated:', new Date().toLocaleString()]);
    csvData.push(['Date Range:', dateRange]);
    csvData.push([]);
    
    // Summary Stats
    csvData.push(['Summary Statistics']);
    csvData.push(['Metric', 'Value']);
    csvData.push(['Total Users', stats.totalUsers]);
    csvData.push(['Active Users', stats.activeUsers]);
    csvData.push(['Total Plays', stats.totalPlays]);
    csvData.push(['Total Downloads', stats.totalDownloads]);
    csvData.push(['Total Hymns', stats.totalHymns]);
    csvData.push(['Hymns with Audio', stats.hymnsWithAudio]);
    csvData.push([]);
    
    // Most Played Hymns
    csvData.push(['Most Played Hymns']);
    csvData.push(['Rank', 'Hymn Title', 'Plays']);
    mostPlayedHymns.forEach((hymn, index) => {
      csvData.push([index + 1, hymn.title, hymn.play_count]);
    });
    csvData.push([]);
    
    // Most Active Users
    csvData.push(['Most Active Users']);
    csvData.push(['Rank', 'Email', 'Total Actions']);
    mostActiveUsers.forEach((user, index) => {
      csvData.push([index + 1, user.email, user.total_actions]);
    });
    
    // Convert to CSV string
    const csvString = csvData.map(row => row.join(',')).join('\n');
    
    // Download
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cfl-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Chart configurations
  const userGrowthChartData = {
    labels: userGrowth.map(d => new Date(d.date).toLocaleDateString()),
    datasets: [
      {
        label: 'Total Users',
        data: userGrowth.map(d => d.total_users),
        borderColor: 'rgb(255, 99, 71)',
        backgroundColor: 'rgba(255, 99, 71, 0.1)',
        fill: true,
        tension: 0.4
      },
      {
        label: 'New Users',
        data: userGrowth.map(d => d.new_users),
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  };

  const dailyActivityChartData = {
    labels: dailyActivity.map(d => new Date(d.date).toLocaleDateString()),
    datasets: [
      {
        label: 'Plays',
        data: dailyActivity.map(d => d.plays),
        backgroundColor: 'rgba(255, 99, 71, 0.8)',
      },
      {
        label: 'Downloads',
        data: dailyActivity.map(d => d.downloads),
        backgroundColor: 'rgba(54, 162, 235, 0.8)',
      }
    ]
  };

  const collectionChartData = {
    labels: collectionStats.map(c => c.collection),
    datasets: [
      {
        data: collectionStats.map(c => c.hymn_count),
        backgroundColor: [
          'rgba(255, 99, 71, 0.8)',
          'rgba(54, 162, 235, 0.8)',
          'rgba(255, 206, 86, 0.8)',
          'rgba(75, 192, 192, 0.8)',
        ],
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
      },
    },
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-coral-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
              <p className="text-gray-500">Real-time insights and performance metrics</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Auto-refresh toggle */}
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                  autoRefresh
                    ? 'bg-coral-50 border-coral-500 text-coral-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
                {autoRefresh ? 'Live' : 'Auto-Refresh'}
              </button>
              
              {/* Export button */}
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 bg-coral-500 text-white rounded-lg hover:bg-coral-600 transition-colors"
              >
                <FileDown className="w-4 h-4" />
                Export CSV
              </button>
              
              {/* Back button */}
              <button
                onClick={() => router.push('/')}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Date Range Filter */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-center gap-4 flex-wrap">
            <Filter className="w-5 h-5 text-gray-500" />
            <span className="font-medium text-gray-700">Time Period:</span>
            
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
            >
              <option value="24hours">Last 24 Hours</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
              <option value="90days">Last 90 Days</option>
              <option value="custom">Custom Range</option>
            </select>
            
            {dateRange === 'custom' && (
              <>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                />
                <span className="text-gray-500">to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                />
              </>
            )}
            
            <button
              onClick={loadAnalytics}
              className="ml-auto px-4 py-2 bg-coral-500 text-white rounded-lg hover:bg-coral-600 transition-colors"
            >
              Apply Filter
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-coral-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading analytics...</p>
          </div>
        ) : (
          <>
            {/* Summary Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Total Users</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalUsers}</p>
                    <p className="text-sm text-green-600 mt-2">↑ {stats.activeUsers} active</p>
                  </div>
                  <div className="bg-coral-100 p-3 rounded-full">
                    <Users className="w-6 h-6 text-coral-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Total Plays</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalPlays.toLocaleString()}</p>
                    <p className="text-sm text-gray-500 mt-2">Audio playbacks</p>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-full">
                    <Music className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Total Downloads</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalDownloads.toLocaleString()}</p>
                    <p className="text-sm text-gray-500 mt-2">Audio files</p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-full">
                    <Download className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Total Hymns</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalHymns}</p>
                    <p className="text-sm text-gray-500 mt-2">{stats.hymnsWithAudio} with audio</p>
                  </div>
                  <div className="bg-purple-100 p-3 rounded-full">
                    <Music className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Audio Coverage</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {stats.totalHymns > 0 ? Math.round((stats.hymnsWithAudio / stats.totalHymns) * 100) : 0}%
                    </p>
                    <p className="text-sm text-gray-500 mt-2">Hymns with audio</p>
                  </div>
                  <div className="bg-yellow-100 p-3 rounded-full">
                    <TrendingUp className="w-6 h-6 text-yellow-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Avg. Plays per Hymn</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {stats.hymnsWithAudio > 0 ? Math.round(stats.totalPlays / stats.hymnsWithAudio) : 0}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">For audio hymns</p>
                  </div>
                  <div className="bg-indigo-100 p-3 rounded-full">
                    <Calendar className="w-6 h-6 text-indigo-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* User Growth Chart */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">User Growth</h3>
                <div className="h-80">
                  <Line data={userGrowthChartData} options={chartOptions} />
                </div>
              </div>

              {/* Daily Activity Chart */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Activity</h3>
                <div className="h-80">
                  <Bar data={dailyActivityChartData} options={chartOptions} />
                </div>
              </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Collection Distribution */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Hymns by Collection</h3>
                <div className="h-80">
                  <Doughnut data={collectionChartData} options={chartOptions} />
                </div>
              </div>

              {/* Most Played Hymns */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Top 10 Most Played Hymns</h3>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {mostPlayedHymns.map((hymn, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-coral-100 text-coral-700 font-bold text-sm">
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-medium text-gray-900">{hymn.title}</p>
                          <p className="text-sm text-gray-500">{hymn.collection}</p>
                        </div>
                      </div>
                      <span className="text-lg font-bold text-coral-600">{hymn.play_count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Most Active Users */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Most Active Users</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Rank</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Email</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Total Actions</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Plays</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Downloads</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Favorites</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mostActiveUsers.map((user, index) => (
                      <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <span className="flex items-center justify-center w-8 h-8 rounded-full bg-coral-100 text-coral-700 font-bold text-sm">
                            {index + 1}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-gray-900">{user.email}</td>
                        <td className="py-3 px-4 text-gray-700 font-semibold">{user.total_actions}</td>
                        <td className="py-3 px-4 text-gray-600">{user.plays || 0}</td>
                        <td className="py-3 px-4 text-gray-600">{user.downloads || 0}</td>
                        <td className="py-3 px-4 text-gray-600">{user.favorites || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
