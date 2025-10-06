import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  BarChart3, TrendingUp, Users, Heart, Music, 
  Calendar, Download, RefreshCw, Eye, Clock,
  Star, Activity, Zap, Target
} from 'lucide-react';
import Head from 'next/head';

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState({
    overview: {
      totalUsers: 0,
      totalHymns: 0,
      totalFavorites: 0,
      totalInteractions: 0
    },
    userGrowth: [],
    popularHymns: [],
    collectionStats: {},
    activityData: [],
    timeRange: '7d'
  });
  const [loading, setLoading] = useState(true);
  const [selectedTimeRange, setSelectedTimeRange] = useState('7d');

  useEffect(() => {
    loadAnalytics();
  }, [selectedTimeRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      
      // Load basic stats
      const { count: totalUsers } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      const { count: totalHymns } = await supabase
        .from('hymns')
        .select('*', { count: 'exact', head: true });

      const { count: totalFavorites } = await supabase
        .from('user_favorites')
        .select('*', { count: 'exact', head: true });

      const { count: totalInteractions } = await supabase
        .from('user_hymn_interactions')
        .select('*', { count: 'exact', head: true });

      // Load popular hymns
      const { data: popularHymns } = await supabase
        .from('user_favorites')
        .select(`
          hymn_id,
          hymns!inner(title, number, collection),
          count
        `)
        .order('count', { ascending: false })
        .limit(10);

      // Load collection stats
      const { data: collectionData } = await supabase
        .from('hymns')
        .select('collection')
        .not('collection', 'is', null);

      const collectionStats = {};
      collectionData?.forEach(hymn => {
        collectionStats[hymn.collection] = (collectionStats[hymn.collection] || 0) + 1;
      });

      // Load user growth data (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data: userGrowthData } = await supabase
        .from('users')
        .select('created_at')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: true });

      // Process user growth data
      const userGrowth = [];
      const days = [];
      for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        days.push(date.toISOString().split('T')[0]);
      }

      days.forEach(day => {
        const count = userGrowthData?.filter(user => 
          user.created_at.startsWith(day)
        ).length || 0;
        userGrowth.push({ date: day, count });
      });

      // Load activity data
      const { data: activityData } = await supabase
        .from('user_hymn_interactions')
        .select('action_type, created_at')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: true });

      const activityStats = {};
      activityData?.forEach(interaction => {
        const date = interaction.created_at.split('T')[0];
        if (!activityStats[date]) {
          activityStats[date] = { views: 0, favorites: 0, shares: 0 };
        }
        activityStats[date][interaction.action_type] = 
          (activityStats[date][interaction.action_type] || 0) + 1;
      });

      const processedActivity = days.map(day => ({
        date: day,
        ...(activityStats[day] || { views: 0, favorites: 0, shares: 0 })
      }));

      setAnalytics({
        overview: {
          totalUsers: totalUsers || 0,
          totalHymns: totalHymns || 0,
          totalFavorites: totalFavorites || 0,
          totalInteractions: totalInteractions || 0
        },
        userGrowth,
        popularHymns: popularHymns || [],
        collectionStats,
        activityData: processedActivity,
        timeRange: selectedTimeRange
      });

    } catch (error) {
      console.error('Error loading analytics:', error);
      alert('Error loading analytics: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const exportAnalytics = () => {
    const dataToExport = {
      overview: analytics.overview,
      popularHymns: analytics.popularHymns,
      collectionStats: analytics.collectionStats,
      userGrowth: analytics.userGrowth,
      activityData: analytics.activityData,
      exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const getTimeRangeLabel = (range) => {
    switch (range) {
      case '7d': return 'Last 7 Days';
      case '30d': return 'Last 30 Days';
      case '90d': return 'Last 90 Days';
      case '1y': return 'Last Year';
      default: return 'Last 7 Days';
    }
  };

  return (
    <>
      <Head>
        <title>Analytics Dashboard - CFL Hymnal Admin</title>
      </Head>

      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
                <p className="text-gray-600 mt-1">
                  Insights and metrics for your hymn collection
                </p>
              </div>
              <div className="flex space-x-3">
                <select
                  value={selectedTimeRange}
                  onChange={(e) => setSelectedTimeRange(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                  <option value="1y">Last Year</option>
                </select>
                <button
                  onClick={exportAnalytics}
                  className="btn-secondary"
                >
                  <Download className="w-4 h-4" />
                  Export Data
                </button>
                <button
                  onClick={loadAnalytics}
                  className="btn-outline"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {/* Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Users</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {analytics.overview.totalUsers}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <Music className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Hymns</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {analytics.overview.totalHymns}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <Heart className="h-8 w-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Favorites</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {analytics.overview.totalFavorites}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <Activity className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Interactions</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {analytics.overview.totalInteractions}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* User Growth Chart */}
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">User Growth</h3>
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div className="h-64">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {analytics.userGrowth.slice(-7).map((data, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">
                          {formatDate(data.date)}
                        </span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ 
                                width: `${Math.max(5, (data.count / Math.max(...analytics.userGrowth.map(d => d.count))) * 100)}%` 
                              }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium text-gray-900 w-8">
                            {data.count}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Collection Distribution */}
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Collection Distribution</h3>
                <BarChart3 className="h-5 w-5 text-blue-600" />
              </div>
              <div className="space-y-4">
                {Object.entries(analytics.collectionStats).map(([collection, count]) => (
                  <div key={collection} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-900">{collection}</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full"
                          style={{ 
                            width: `${(count / Math.max(...Object.values(analytics.collectionStats))) * 100}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-900 w-8">
                        {count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Popular Hymns and Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Popular Hymns */}
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Most Popular Hymns</h3>
                <Star className="h-5 w-5 text-yellow-600" />
              </div>
              <div className="space-y-3">
                {analytics.popularHymns.slice(0, 5).map((hymn, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {hymn.hymns?.title || 'Unknown Hymn'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {hymn.hymns?.collection} #{hymn.hymns?.number}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Heart className="h-4 w-4 text-red-500" />
                      <span className="text-sm font-medium text-gray-900">
                        {hymn.count || 0}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Activity Overview */}
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Activity Overview</h3>
                <Activity className="h-5 w-5 text-purple-600" />
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Eye className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium text-gray-900">Total Views</span>
                  </div>
                  <span className="text-lg font-semibold text-blue-600">
                    {analytics.activityData.reduce((sum, day) => sum + (day.views || 0), 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Heart className="h-5 w-5 text-red-600" />
                    <span className="text-sm font-medium text-gray-900">Total Favorites</span>
                  </div>
                  <span className="text-lg font-semibold text-red-600">
                    {analytics.activityData.reduce((sum, day) => sum + (day.favorites || 0), 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Zap className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium text-gray-900">Total Shares</span>
                  </div>
                  <span className="text-lg font-semibold text-green-600">
                    {analytics.activityData.reduce((sum, day) => sum + (day.shares || 0), 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity Timeline */}
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Activity Timeline</h3>
              <Clock className="h-5 w-5 text-gray-600" />
            </div>
            <div className="space-y-4">
              {analytics.activityData.slice(-7).map((day, index) => (
                <div key={index} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                      <Calendar className="h-4 w-4 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {formatDate(day.date)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {getTimeRangeLabel(selectedTimeRange)} activity
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-6">
                    <div className="text-center">
                      <p className="text-lg font-semibold text-blue-600">{day.views || 0}</p>
                      <p className="text-xs text-gray-500">Views</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-semibold text-red-600">{day.favorites || 0}</p>
                      <p className="text-xs text-gray-500">Favorites</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-semibold text-green-600">{day.shares || 0}</p>
                      <p className="text-xs text-gray-500">Shares</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
