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
  Filter,
  ArrowLeft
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
  const [isDarkMode, setIsDarkMode] = useState(false);
  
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
    
    // Check dark mode preference - matching the main dashboard key
    const darkModePref = localStorage.getItem('cfl_admin_theme');
    if (darkModePref === 'dark') {
      setIsDarkMode(true);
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
      <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-coral-500 mx-auto"></div>
          <p className={`mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`border-b transition-colors duration-200 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Analytics Dashboard</h1>
              <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>Real-time insights and performance metrics</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Auto-refresh toggle */}
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                  autoRefresh
                    ? 'bg-coral-50 border-coral-500 text-coral-700'
                    : isDarkMode
                    ? 'bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700'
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
                onClick={() => router.back()}
                className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 hover:bg-gray-700 text-white' : 'border-gray-300 hover:bg-gray-50 text-gray-700'}`}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              
              {/* Back to Dashboard button */}
              <button
                onClick={() => router.push('/')}
                className={`px-4 py-2 border rounded-lg transition-colors ${isDarkMode ? 'border-gray-600 hover:bg-gray-700 text-white' : 'border-gray-300 hover:bg-gray-50 text-gray-700'}`}
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Date Range Filter */}
        <div className={`rounded-lg shadow p-6 mb-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center gap-4 flex-wrap">
            <Filter className={`w-5 h-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
            <span className={`font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Time Period:</span>
            
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className={`px-4 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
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
                  className={`px-4 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                />
                <span className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className={`px-4 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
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
            <p className={`mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Loading analytics...</p>
          </div>
        ) : (
          <>
            {/* Summary Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Users</p>
                    <p className={`text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalUsers}</p>
                    <p className="text-sm text-green-600 mt-2">↑ {stats.activeUsers} active</p>
                  </div>
                  <div className={`p-3 rounded-full ${isDarkMode ? 'bg-coral-900' : 'bg-coral-100'}`}>
                    <Users className="w-6 h-6 text-coral-600" />
                  </div>
                </div>
              </div>

              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Plays</p>
                    <p className={`text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalPlays.toLocaleString()}</p>
                    <p className={`text-sm mt-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Audio playbacks</p>
                  </div>
                  <div className={`p-3 rounded-full ${isDarkMode ? 'bg-blue-900' : 'bg-blue-100'}`}>
                    <Music className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Downloads</p>
                    <p className={`text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalDownloads.toLocaleString()}</p>
                    <p className={`text-sm mt-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Audio files</p>
                  </div>
                  <div className={`p-3 rounded-full ${isDarkMode ? 'bg-green-900' : 'bg-green-100'}`}>
                    <Download className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Hymns</p>
                    <p className={`text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalHymns}</p>
                    <p className={`text-sm mt-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{stats.hymnsWithAudio} with audio</p>
                  </div>
                  <div className={`p-3 rounded-full ${isDarkMode ? 'bg-purple-900' : 'bg-purple-100'}`}>
                    <Music className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Audio Coverage</p>
                    <p className={`text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      {stats.totalHymns > 0 ? Math.round((stats.hymnsWithAudio / stats.totalHymns) * 100) : 0}%
                    </p>
                    <p className={`text-sm mt-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Hymns with audio</p>
                  </div>
                  <div className={`p-3 rounded-full ${isDarkMode ? 'bg-yellow-900' : 'bg-yellow-100'}`}>
                    <TrendingUp className="w-6 h-6 text-yellow-600" />
                  </div>
                </div>
              </div>

              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Avg. Plays per Hymn</p>
                    <p className={`text-3xl font-bold mt-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      {stats.hymnsWithAudio > 0 ? Math.round(stats.totalPlays / stats.hymnsWithAudio) : 0}
                    </p>
                    <p className={`text-sm mt-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>For audio hymns</p>
                  </div>
                  <div className={`p-3 rounded-full ${isDarkMode ? 'bg-indigo-900' : 'bg-indigo-100'}`}>
                    <Calendar className="w-6 h-6 text-indigo-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* User Growth Chart */}
              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>User Growth</h3>
                <div className="h-80">
                  <Line data={userGrowthChartData} options={chartOptions} />
                </div>
              </div>

              {/* Daily Activity Chart */}
              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Daily Activity</h3>
                <div className="h-80">
                  <Bar data={dailyActivityChartData} options={chartOptions} />
                </div>
              </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Collection Distribution */}
              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Hymns by Collection</h3>
                <div className="h-80">
                  <Doughnut data={collectionChartData} options={chartOptions} />
                </div>
              </div>

              {/* Most Played Hymns */}
              <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Top 10 Most Played Hymns</h3>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {mostPlayedHymns.map((hymn, index) => (
                    <div key={index} className={`flex items-center justify-between p-3 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                      <div className="flex items-center gap-3">
                        <span className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${isDarkMode ? 'bg-coral-900 text-coral-300' : 'bg-coral-100 text-coral-700'}`}>
                          {index + 1}
                        </span>
                        <div>
                          <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymn.title}</p>
                          <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{hymn.collection}</p>
                        </div>
                      </div>
                      <span className="text-lg font-bold text-coral-600">{hymn.play_count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Most Active Users */}
            <div className={`rounded-lg shadow p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
              <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Most Active Users</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className={`border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                      <th className={`text-left py-3 px-4 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Rank</th>
                      <th className={`text-left py-3 px-4 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Email</th>
                      <th className={`text-left py-3 px-4 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Actions</th>
                      <th className={`text-left py-3 px-4 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Plays</th>
                      <th className={`text-left py-3 px-4 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Downloads</th>
                      <th className={`text-left py-3 px-4 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Favorites</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mostActiveUsers.map((user, index) => (
                      <tr key={index} className={`border-b ${isDarkMode ? 'border-gray-700 hover:bg-gray-750' : 'border-gray-100 hover:bg-gray-50'}`}>
                        <td className="py-3 px-4">
                          <span className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${isDarkMode ? 'bg-coral-900 text-coral-300' : 'bg-coral-100 text-coral-700'}`}>
                            {index + 1}
                          </span>
                        </td>
                        <td className={`py-3 px-4 font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{user.email}</td>
                        <td className={`py-3 px-4 font-semibold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{user.total_actions}</td>
                        <td className={`py-3 px-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{user.plays || 0}</td>
                        <td className={`py-3 px-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{user.downloads || 0}</td>
                        <td className={`py-3 px-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{user.favorites || 0}</td>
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
