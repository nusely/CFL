import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Users, UserCheck, UserX, Mail, Calendar, Heart, 
  Search, Filter, MoreVertical, Ban, CheckCircle, 
  AlertCircle, RefreshCw, Download, Eye, User as UserIcon,
  Clock, Activity, TrendingUp, Star
} from 'lucide-react';
import Head from 'next/head';

export default function UsersPage() {
  // State for users data
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);
  const [totalPages, setTotalPages] = useState(0);
  
  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    subscription: 'all',
    status: 'all',
    hasFavorites: 'all',
    activity: 'all'
  });
  
  // Sort state
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  
  // User stats
  const [userStats, setUserStats] = useState({
    total: 0,
    active: 0,
    withFavorites: 0,
    premium: 0
  });

  // User details modal
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [userDetails, setUserDetails] = useState({
    favorites: [],
    recentActivity: [],
    playStats: null
  });

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    applyFiltersAndSearch();
  }, [users, searchTerm, filters, sortBy, sortOrder]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      
      // Load users with their favorites count
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select(`
          id,
          email,
          first_name,
          last_name,
          subscription_status,
          created_at,
          updated_at,
          last_active
        `)
        .order('created_at', { ascending: false });

      if (usersError) throw usersError;

      // Get favorites count for each user
      const usersWithStats = await Promise.all(
        (usersData || []).map(async (user) => {
          try {
            // Get favorites count
            const { count: favoritesCount } = await supabase
              .from('user_favorites')
              .select('*', { count: 'exact', head: true })
              .eq('user_id', user.id);

            // Get recent activity count (last 30 days)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            
            const { count: activityCount } = await supabase
              .from('user_hymn_interactions')
              .select('*', { count: 'exact', head: true })
              .eq('user_id', user.id)
              .gte('created_at', thirtyDaysAgo.toISOString());

            return {
              ...user,
              favorites_count: favoritesCount || 0,
              recent_activity_count: activityCount || 0,
              display_name: user.first_name && user.last_name 
                ? `${user.first_name} ${user.last_name}` 
                : user.first_name || user.email
            };
          } catch (error) {
            console.error(`Error loading stats for user ${user.id}:`, error);
            return {
              ...user,
              favorites_count: 0,
              recent_activity_count: 0,
              display_name: user.first_name && user.last_name 
                ? `${user.first_name} ${user.last_name}` 
                : user.first_name || user.email
            };
          }
        })
      );

      setUsers(usersWithStats);
      calculateUserStats(usersWithStats);
    } catch (error) {
      console.error('Error loading users:', error);
      alert('Error loading users: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateUserStats = (usersData) => {
    const stats = {
      total: usersData.length,
      active: usersData.filter(user => user.recent_activity_count > 0).length,
      withFavorites: usersData.filter(user => user.favorites_count > 0).length,
      premium: usersData.filter(user => user.subscription_status === 'premium').length
    };
    setUserStats(stats);
  };

  const applyFiltersAndSearch = () => {
    let filtered = [...users];

    // Apply search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(user => 
        user.email?.toLowerCase().includes(term) ||
        user.first_name?.toLowerCase().includes(term) ||
        user.last_name?.toLowerCase().includes(term) ||
        user.display_name?.toLowerCase().includes(term)
      );
    }

    // Apply filters
    if (filters.subscription !== 'all') {
      filtered = filtered.filter(user => user.subscription_status === filters.subscription);
    }

    if (filters.status !== 'all') {
      if (filters.status === 'active') {
        filtered = filtered.filter(user => user.recent_activity_count > 0);
      } else if (filters.status === 'inactive') {
        filtered = filtered.filter(user => user.recent_activity_count === 0);
      }
    }

    if (filters.hasFavorites !== 'all') {
      const hasFavorites = filters.hasFavorites === 'true';
      filtered = filtered.filter(user => (user.favorites_count > 0) === hasFavorites);
    }

    if (filters.activity !== 'all') {
      if (filters.activity === 'high') {
        filtered = filtered.filter(user => user.recent_activity_count > 10);
      } else if (filters.activity === 'medium') {
        filtered = filtered.filter(user => user.recent_activity_count > 0 && user.recent_activity_count <= 10);
      } else if (filters.activity === 'low') {
        filtered = filtered.filter(user => user.recent_activity_count === 0);
      }
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      if (sortBy === 'display_name') {
        aVal = a.display_name;
        bVal = b.display_name;
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    setFilteredUsers(filtered);
    
    // Update pagination
    const pages = Math.ceil(filtered.length / itemsPerPage);
    setTotalPages(pages);
    if (currentPage > pages) {
      setCurrentPage(1);
    }
  };

  const getCurrentPageUsers = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredUsers.slice(startIndex, endIndex);
  };

  const clearFilters = () => {
    setFilters({
      subscription: 'all',
      status: 'all',
      hasFavorites: 'all',
      activity: 'all'
    });
    setSearchTerm('');
  };

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({ ...prev, [filterType]: value }));
    setCurrentPage(1);
  };

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (column) => {
    if (sortBy !== column) return null;
    return sortOrder === 'asc' ? <span className="text-xs">↑</span> : <span className="text-xs">↓</span>;
  };

  const loadUserDetails = async (user) => {
    try {
      setSelectedUser(user);
      setLoading(true);

      // Load user's favorites
      const { data: favoritesData } = await supabase
        .from('user_favorites')
        .select(`
          created_at,
          hymns!inner(id, title, number, collection)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      // Load user's recent activity
      const { data: activityData } = await supabase
        .from('user_hymn_interactions')
        .select(`
          created_at,
          interaction_type,
          hymns!inner(id, title, number, collection)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      // Load user's play stats if available
      const { data: playStats } = await supabase
        .from('user_stats')
        .select('plays_count, downloads_count, last_activity')
        .eq('user_id', user.id)
        .single();

      setUserDetails({
        favorites: favoritesData || [],
        recentActivity: activityData || [],
        playStats: playStats
      });

      setShowUserDetails(true);
    } catch (error) {
      console.error('Error loading user details:', error);
      alert('Error loading user details: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getSubscriptionBadge = (status) => {
    switch (status) {
      case 'premium':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Premium</span>;
      case 'family':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">Family</span>;
      default:
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">Free</span>;
    }
  };

  const getActivityLevel = (count) => {
    if (count > 10) return { label: 'High', color: 'bg-green-100 text-green-800' };
    if (count > 0) return { label: 'Medium', color: 'bg-yellow-100 text-yellow-800' };
    return { label: 'None', color: 'bg-gray-100 text-gray-800' };
  };

  const activeFiltersCount = Object.values(filters).filter(value => value !== 'all').length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Head>
        <title>Users Management - CFL Admin</title>
      </Head>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
              <p className="text-gray-600 mt-2">
                Manage {users.length} users with comprehensive analytics
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={loadUsers}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 flex items-center space-x-2"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Users</p>
                <p className="text-2xl font-semibold text-gray-900">{userStats.total}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Activity className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Active Users</p>
                <p className="text-2xl font-semibold text-gray-900">{userStats.active}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Heart className="h-8 w-8 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">With Favorites</p>
                <p className="text-2xl font-semibold text-gray-900">{userStats.withFavorites}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Star className="h-8 w-8 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Premium Users</p>
                <p className="text-2xl font-semibold text-gray-900">{userStats.premium}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          {/* Search Bar */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            {/* Subscription Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subscription</label>
              <select
                value={filters.subscription}
                onChange={(e) => handleFilterChange('subscription', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="all">All Subscriptions</option>
                <option value="free">Free</option>
                <option value="premium">Premium</option>
                <option value="family">Family</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Activity Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="all">All Users</option>
                <option value="active">Active (Recent Activity)</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {/* Favorites Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Favorites</label>
              <select
                value={filters.hasFavorites}
                onChange={(e) => handleFilterChange('hasFavorites', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="all">All Users</option>
                <option value="true">With Favorites</option>
                <option value="false">No Favorites</option>
              </select>
            </div>

            {/* Activity Level Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Activity Level</label>
              <select
                value={filters.activity}
                onChange={(e) => handleFilterChange('activity', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="all">All Levels</option>
                <option value="high">High (10+ activities)</option>
                <option value="medium">Medium (1-10 activities)</option>
                <option value="low">Low (0 activities)</option>
              </select>
            </div>
          </div>

          {/* Filter Summary */}
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                Showing {filteredUsers.length} of {users.length} users
              </span>
              {activeFiltersCount > 0 && (
                <span className="text-sm text-coral-600 font-medium">
                  {activeFiltersCount} filter{activeFiltersCount !== 1 ? 's' : ''} active
                </span>
              )}
            </div>
            {activeFiltersCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-gray-500 hover:text-gray-700 flex items-center space-x-1"
              >
                <span>Clear filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-coral-600"></div>
            </div>
          ) : (
            <>
              {/* Table Header */}
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium text-gray-900">
                    Users ({getCurrentPageUsers().length} on this page)
                  </h3>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('display_name')}
                      >
                        <div className="flex items-center space-x-1">
                          <UserIcon className="h-4 w-4" />
                          <span>User</span>
                          {getSortIcon('display_name')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('subscription_status')}
                      >
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4" />
                          <span>Subscription</span>
                          {getSortIcon('subscription_status')}
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center space-x-1">
                          <Heart className="h-4 w-4" />
                          <span>Favorites</span>
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center space-x-1">
                          <Activity className="h-4 w-4" />
                          <span>Activity</span>
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('created_at')}
                      >
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-4 w-4" />
                          <span>Joined</span>
                          {getSortIcon('created_at')}
                        </div>
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {getCurrentPageUsers().map((user) => {
                      const activityLevel = getActivityLevel(user.recent_activity_count);
                      return (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10">
                                <div className="h-10 w-10 rounded-full bg-coral-100 flex items-center justify-center">
                                  <span className="text-sm font-medium text-coral-700">
                                    {user.display_name.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">
                                  {user.display_name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {user.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getSubscriptionBadge(user.subscription_status)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div className="flex items-center space-x-1">
                              <Heart className="h-4 w-4 text-red-500" />
                              <span>{user.favorites_count}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div className="flex items-center space-x-2">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${activityLevel.color}`}>
                                {activityLevel.label}
                              </span>
                              <span className="text-xs text-gray-400">
                                ({user.recent_activity_count} recent)
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(user.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => loadUserDetails(user)}
                              className="text-coral-600 hover:text-coral-900 flex items-center space-x-1"
                            >
                              <Eye className="h-4 w-4" />
                              <span>View</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 flex justify-between sm:hidden">
                      <button
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-700">
                          Showing page <span className="font-medium">{currentPage}</span> of{' '}
                          <span className="font-medium">{totalPages}</span> ({filteredUsers.length} total users)
                        </p>
                      </div>
                      <div>
                        <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                          <button
                            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                            disabled={currentPage === 1}
                            className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Previous
                          </button>
                          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                            const page = i + 1;
                            return (
                              <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                  currentPage === page
                                    ? 'z-10 bg-coral-50 border-coral-500 text-coral-600'
                                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                {page}
                              </button>
                            );
                          })}
                          <button
                            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                            disabled={currentPage === totalPages}
                            className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Next
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* User Details Modal */}
        {showUserDetails && selectedUser && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    User Details: {selectedUser.display_name}
                  </h3>
                  <button
                    onClick={() => setShowUserDetails(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <span className="sr-only">Close</span>
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-6">
                  {/* User Info */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">User Information</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Email:</span> {selectedUser.email}
                      </div>
                      <div>
                        <span className="font-medium">Subscription:</span> {selectedUser.subscription_status}
                      </div>
                      <div>
                        <span className="font-medium">Joined:</span> {new Date(selectedUser.created_at).toLocaleDateString()}
                      </div>
                      <div>
                        <span className="font-medium">Last Active:</span> {selectedUser.last_active ? new Date(selectedUser.last_active).toLocaleDateString() : 'Never'}
                      </div>
                    </div>
                  </div>

                  {/* Favorites */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Recent Favorites ({userDetails.favorites.length})</h4>
                    <div className="max-h-40 overflow-y-auto">
                      {userDetails.favorites.length > 0 ? (
                        <ul className="space-y-2">
                          {userDetails.favorites.map((fav, index) => (
                            <li key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                              <span className="text-sm">
                                {fav.hymns.collection} #{fav.hymns.number}: {fav.hymns.title}
                              </span>
                              <span className="text-xs text-gray-500">
                                {new Date(fav.created_at).toLocaleDateString()}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-gray-500">No favorites yet</p>
                      )}
                    </div>
                  </div>

                  {/* Recent Activity */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Recent Activity ({userDetails.recentActivity.length})</h4>
                    <div className="max-h-40 overflow-y-auto">
                      {userDetails.recentActivity.length > 0 ? (
                        <ul className="space-y-2">
                          {userDetails.recentActivity.map((activity, index) => (
                            <li key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                              <span className="text-sm">
                                {activity.interaction_type}: {activity.hymns.collection} #{activity.hymns.number}
                              </span>
                              <span className="text-xs text-gray-500">
                                {new Date(activity.created_at).toLocaleDateString()}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-gray-500">No recent activity</p>
                      )}
                    </div>
                  </div>

                  {/* Play Stats */}
                  {userDetails.playStats && (
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="font-medium text-gray-900 mb-2">Play Statistics</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium">Total Plays:</span> {userDetails.playStats.plays_count || 0}
                        </div>
                        <div>
                          <span className="font-medium">Downloads:</span> {userDetails.playStats.downloads_count || 0}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setShowUserDetails(false)}
                    className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
