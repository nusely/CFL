import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabase';
import { Upload, Database, Users, Music, Home, Settings, BarChart3, FileText, Plus, Search, Bell, Edit, Trash2, Filter, Eye, UserCheck, CheckCircle, Heart, Activity, Globe, BookOpen, Volume2, LogOut } from 'lucide-react';
import AudioUploader from '../components/AudioUploader';
import Head from 'next/head';
import AddHymnModal from '../components/AddHymnModal';
import BulkUploadModal from '../components/BulkUploadModal';
import HymnEditor from '../components/HymnEditor';
import { AuthService } from '../lib/authService';

export default function AdminPanel() {
  const router = useRouter();
  const [hymns, setHymns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [showAddHymnModal, setShowAddHymnModal] = useState(false);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [showHymnEditor, setShowHymnEditor] = useState(false);
  const [editingHymn, setEditingHymn] = useState(null);
  const [stats, setStats] = useState({
    totalHymns: 0,
    totalUsers: 0,
    totalFavorites: 0,
    collections: {},
    hymnsWithAudio: 0,
    hymnsWithoutAudio: 0,
    audioPercentage: 0
  });
  const [currentUser, setCurrentUser] = useState(null);

  // Hymns page state
  const [hymnsPage, setHymnsPage] = useState(1);
  const [hymnsPerPage] = useState(50);
  const [hymnsSearch, setHymnsSearch] = useState('');
  const [hymnsFilter, setHymnsFilter] = useState('all');
  const [hymnsSort, setHymnsSort] = useState('number');
  const [filteredHymns, setFilteredHymns] = useState([]);
  const [activeCollection, setActiveCollection] = useState('LIS');

  // Users page state
  const [moderators, setModerators] = useState([]);
  const [showAddModeratorModal, setShowAddModeratorModal] = useState(false);
  const [newModeratorEmail, setNewModeratorEmail] = useState('');
  const [newModeratorPassword, setNewModeratorPassword] = useState('');
  const [newModeratorName, setNewModeratorName] = useState('');
  const [newUserRole, setNewUserRole] = useState('moderator');

  // Password change state
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Activity logs state
  const [activityLogs, setActivityLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  // Audio upload state
  const [showAudioUploadModal, setShowAudioUploadModal] = useState(false);
  const [selectedHymnForAudio, setSelectedHymnForAudio] = useState(null);
  const [hymnSearchQuery, setHymnSearchQuery] = useState('');

  // Check authentication
  useEffect(() => {
    const session = localStorage.getItem('cfl_admin_session');
    if (!session) {
      router.push('/login');
    } else {
      setCurrentUser(JSON.parse(session));
    }
  }, [router]);

  const loadModerators = async () => {
    try {
      const result = await AuthService.getAllUsers();
      if (result.success) {
        setModerators(result.users);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  useEffect(() => {
    loadData();
    
    // Load moderators from database
    if (currentUser?.role === 'admin') {
      loadModerators();
    }
  }, [currentUser]);

  // Load activity logs when activity page is active
  useEffect(() => {
    const loadLogs = async () => {
      if (activeMenu === 'activity' && currentUser?.role === 'admin') {
        setLoadingLogs(true);
        try {
          const result = await AuthService.getActivityLogs(100);
          if (result.success) {
            setActivityLogs(result.logs);
          }
        } catch (error) {
          console.error('Error loading activity logs:', error);
        } finally {
          setLoadingLogs(false);
        }
      }
    };
    loadLogs();
  }, [activeMenu, currentUser]);

  // Filter and sort hymns
  useEffect(() => {
    let filtered = [...hymns];

    // Collection tab filter
    if (activeCollection) {
      if (activeCollection === 'OTHER') {
        filtered = filtered.filter(hymn => hymn.collection?.toUpperCase() === 'OTHER' || hymn.collection?.toUpperCase() === 'OTHERS');
      } else {
        filtered = filtered.filter(hymn => hymn.collection === activeCollection);
      }
    }

    // Search filter
    if (hymnsSearch) {
      const searchTerm = hymnsSearch.toLowerCase();
      filtered = filtered.filter(hymn => 
        hymn.title?.toLowerCase().includes(searchTerm) ||
        hymn.number?.toString().includes(searchTerm) ||
        hymn.composer?.toLowerCase().includes(searchTerm) ||
        hymn.author?.toLowerCase().includes(searchTerm) ||
        hymn.themes?.some(theme => theme.toLowerCase().includes(searchTerm))
      );
    }

    // Additional collection filter (for dropdown)
    if (hymnsFilter !== 'all') {
      filtered = filtered.filter(hymn => hymn.collection === hymnsFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (hymnsSort) {
        case 'title':
          return (a.title || '').localeCompare(b.title || '');
        case 'composer':
          return (a.composer || '').localeCompare(b.composer || '');
        case 'collection':
          return (a.collection || '').localeCompare(b.collection || '');
        case 'number':
        default:
          return parseInt(a.number || 0) - parseInt(b.number || 0);
      }
    });

    setFilteredHymns(filtered);
    setHymnsPage(1); // Reset to first page when filters change
  }, [hymns, hymnsSearch, hymnsFilter, hymnsSort, activeCollection]);

  const loadData = async () => {
    try {
      setLoading(true);
      console.log('Starting to load data...');
      
      // Load hymns
      const { data: hymnsData, error: hymnsError } = await supabase
        .from('hymns')
        .select('*')
        .order('collection', { ascending: true })
        .order('number', { ascending: true });

      console.log('Hymns data loaded:', hymnsData?.length || 0, 'hymns');
      if (hymnsError) {
        console.error('Hymns error:', hymnsError);
        throw hymnsError;
      }

      // Normalize data: convert snake_case to camelCase for consistency
      const normalizedHymns = hymnsData?.map(hymn => ({
        ...hymn,
        hasAudio: hymn.has_audio || false,
        audioFile: hymn.audio_file || null,
        audioUrl: hymn.audio_url || null,
      })) || [];

      // Load stats
      const { count: usersCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      const { count: favoritesCount } = await supabase
        .from('user_favorites')
        .select('*', { count: 'exact', head: true });

      // Calculate collections and audio stats
      const collections = {};
      let hymnsWithAudio = 0;
      
      normalizedHymns.forEach(hymn => {
        collections[hymn.collection] = (collections[hymn.collection] || 0) + 1;
        if (hymn.hasAudio) {
          hymnsWithAudio++;
        }
      });

      const hymnsWithoutAudio = normalizedHymns.length - hymnsWithAudio;
      const audioPercentage = normalizedHymns.length > 0 
        ? ((hymnsWithAudio / normalizedHymns.length) * 100).toFixed(1)
        : 0;

      setHymns(normalizedHymns);
      setStats({
        totalHymns: normalizedHymns.length || 0,
        totalUsers: usersCount || 0,
        totalFavorites: favoritesCount || 0,
        collections,
        hymnsWithAudio,
        hymnsWithoutAudio,
        audioPercentage
      });
    } catch (error) {
      console.error('Error loading data:', error);
      // Set some default data so the page can still render
      setHymns([]);
      setStats({
        totalHymns: 0,
        totalUsers: 0,
        totalFavorites: 0,
        collections: {}
      });
    } finally {
      setLoading(false);
    }
  };

  const saveHymn = async (hymnData) => {
    try {
      const { data, error } = await supabase
        .from('hymns')
        .insert([hymnData])
        .select();

      if (error) throw error;
      
      setHymns(prev => [...prev, data[0]]);
      setShowAddHymnModal(false);
      return { success: true };
    } catch (error) {
      console.error('Error saving hymn:', error);
      return { success: false, error: error.message };
    }
  };

  const updateHymn = async (hymnData) => {
    try {
      const { data, error } = await supabase
        .from('hymns')
        .update(hymnData)
        .eq('id', editingHymn.id)
        .select();

      if (error) throw error;
      
      setHymns(prev => prev.map(h => h.id === editingHymn.id ? data[0] : h));
      setShowHymnEditor(false);
      setEditingHymn(null);
      return { success: true };
    } catch (error) {
      console.error('Error updating hymn:', error);
      return { success: false, error: error.message };
    }
  };

  const deleteHymn = async (hymnId) => {
    try {
      const { error } = await supabase
        .from('hymns')
        .delete()
        .eq('id', hymnId);

      if (error) throw error;
      
      setHymns(prev => prev.filter(h => h.id !== hymnId));
      return { success: true };
    } catch (error) {
      console.error('Error deleting hymn:', error);
      return { success: false, error: error.message };
    }
  };

  const uploadHymns = async (hymnsData) => {
    try {
      const { data, error } = await supabase
        .from('hymns')
        .insert(hymnsData)
        .select();

      if (error) throw error;
      
      setHymns(prev => [...prev, ...data]);
      setShowBulkUploadModal(false);
      return { success: true };
    } catch (error) {
      console.error('Error uploading hymns:', error);
      return { success: false, error: error.message };
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('cfl_admin_session');
    router.push('/login');
  };

  const handleAddModerator = async () => {
    if (!newModeratorEmail || !newModeratorPassword || !newModeratorName) {
      alert('Please fill in all fields');
      return;
    }

    if (newModeratorPassword.length < 8) {
      alert('Password must be at least 8 characters');
      return;
    }

    try {
      const result = await AuthService.createUser(
        newModeratorName,
        newModeratorEmail,
        newModeratorPassword,
        newUserRole,
        currentUser?.id
      );

      if (result.success) {
        // Refresh users list
        await loadModerators();
        
        setShowAddModeratorModal(false);
        setNewModeratorEmail('');
        setNewModeratorPassword('');
        setNewModeratorName('');
        setNewUserRole('moderator');
        alert(`${newUserRole === 'admin' ? 'Admin' : 'Moderator'} added successfully! Default credentials:\nEmail: ${newModeratorEmail}\nPassword: ${newModeratorPassword}\n\nThey will be required to change their password on first login.`);
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error creating user:', error);
      alert('Failed to create user');
    }
  };

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      alert('Please fill in all fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      alert('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      alert('New password must be at least 8 characters');
      return;
    }

    try {
      const result = await AuthService.changePassword(
        currentUser.id,
        currentPassword,
        newPassword
      );

      if (result.success) {
        // Update session
        const updatedSession = { ...currentUser, passwordChangeRequired: false };
        localStorage.setItem('cfl_admin_session', JSON.stringify(updatedSession));
        setCurrentUser(updatedSession);

        alert('Password changed successfully!');
        setShowPasswordChange(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error changing password:', error);
      alert('Failed to change password');
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, allowedRoles: ['admin', 'moderator'] },
    { id: 'hymns', label: 'Hymns', icon: Music, allowedRoles: ['admin', 'moderator'] },
    { id: 'audio', label: 'Audios', icon: Volume2, allowedRoles: ['admin', 'moderator'] },
    { id: 'users', label: 'Users', icon: Users, allowedRoles: ['admin'] },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, allowedRoles: ['admin'] },
    { id: 'activity', label: 'Activity Logs', icon: Activity, allowedRoles: ['admin'] },
    { id: 'admin', label: 'Profile', icon: Settings, allowedRoles: ['admin', 'moderator'] },
    { id: 'settings', label: 'Settings', icon: Settings, allowedRoles: ['admin'] },
  ].filter(item => !currentUser || item.allowedRoles.includes(currentUser.role));

  const renderPageContent = () => {
    switch (activeMenu) {
      case 'hymns':
        return renderHymnsPage();
      case 'audio':
        return renderAudioPage();
      case 'users':
        return renderUsersPage();
      case 'analytics':
        return renderAnalyticsPage();
      case 'activity':
        return renderActivityLogsPage();
      case 'admin':
        return renderAdminPage();
      case 'settings':
        return renderSettingsPage();
      default:
        return renderDashboardContent();
    }
  };

  const renderDashboardContent = () => (
    <div className="p-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome to CFL Hymnal Admin</h1>
        <p className="text-gray-600">Manage your hymn collection, users, and analytics from this dashboard.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Hymns</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalHymns}</p>
              <p className="text-sm text-gray-600 mt-1">Across 3 collections</p>
            </div>
            <div className="p-3 bg-coral-50 rounded-full">
              <Database className="h-8 w-8 text-coral-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Users</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
              <p className="text-sm text-gray-600 mt-1">Registered app users</p>
            </div>
            <div className="p-3 bg-green-50 rounded-full">
              <Users className="h-8 w-8 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Favorites</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalFavorites}</p>
              <p className="text-sm text-gray-600 mt-1">User favorites</p>
            </div>
            <div className="p-3 bg-red-50 rounded-full">
              <Heart className="h-8 w-8 text-red-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Collections</p>
              <p className="text-3xl font-bold text-gray-900">{Object.keys(stats.collections).length}</p>
              <p className="text-sm text-gray-500 mt-1">Active collections</p>
            </div>
            <div className="p-3 bg-purple-50 rounded-full">
              <Music className="h-8 w-8 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
          <p className="text-sm text-gray-500">Common tasks to manage your hymn collection</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button
              onClick={() => setShowAddHymnModal(true)}
              className="p-6 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-coral-300 transition-all text-left group"
            >
              <div className="flex items-center mb-3">
                <div className="p-2 bg-coral-100 rounded-lg group-hover:bg-coral-200 transition-colors">
                  <BookOpen className="h-6 w-6 text-coral-600" />
                </div>
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Add Single Hymn</h4>
              <p className="text-sm text-gray-600">Add a new hymn manually with all details</p>
            </button>
            
            <button
              onClick={() => setShowBulkUploadModal(true)}
              className="p-6 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-green-300 transition-all text-left group"
            >
              <div className="flex items-center mb-3">
                <div className="p-2 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                  <BookOpen className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Bulk Upload</h4>
              <p className="text-sm text-gray-600">Upload multiple hymns via JSON format</p>
            </button>
            
            <button className="p-6 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-purple-300 transition-all text-left group">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                  <Volume2 className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Audio Management</h4>
              <p className="text-sm text-gray-600">Manage audio files and uploads</p>
            </button>
          </div>
        </div>
      </div>

      {/* Audio Management Overview */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Audio Management</h3>
          <p className="text-sm text-gray-500">Manage audio files and track audio coverage</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="text-center">
              <div className="p-3 bg-blue-50 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                <Volume2 className="h-8 w-8 text-blue-600" />
              </div>
              <h4 className="font-semibold text-gray-900">{stats.hymnsWithAudio}</h4>
              <p className="text-sm text-gray-500">Hymns with Audio</p>
            </div>
            <div className="text-center">
              <div className="p-3 bg-red-50 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                <Music className="h-8 w-8 text-red-600" />
              </div>
              <h4 className="font-semibold text-gray-900">{stats.hymnsWithoutAudio}</h4>
              <p className="text-sm text-gray-500">Missing Audio</p>
            </div>
            <div className="text-center">
              <div className="p-3 bg-green-50 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                <BarChart3 className="h-8 w-8 text-green-600" />
              </div>
              <h4 className="font-semibold text-gray-900">
                {stats.audioPercentage}%
              </h4>
              <p className="text-sm text-gray-500">Audio Coverage</p>
            </div>
            <div className="text-center">
              <div className="p-3 bg-purple-50 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                <Database className="h-8 w-8 text-purple-600" />
              </div>
              <h4 className="font-semibold text-gray-900">2.3 GB</h4>
              <p className="text-sm text-gray-500">Total Storage</p>
            </div>
          </div>
          
          <div className="flex space-x-4">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Upload className="h-4 w-4 inline mr-2" />
              Upload Audio
            </button>
            <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
              <Volume2 className="h-4 w-4 inline mr-2" />
              Bulk Audio Upload
            </button>
            <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Audio Analytics
            </button>
          </div>
        </div>
      </div>

      {/* Collections Overview */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Collections Overview</h3>
          <p className="text-sm text-gray-500">Distribution of hymns across collections</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(stats.collections).map(([collection, count]) => (
              <div key={collection} className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{collection}</h4>
                  <span className="text-2xl font-bold text-coral-600">{count}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-coral-600 h-2 rounded-full" 
                    style={{ width: `${(count / stats.totalHymns) * 100}%` }}
                  ></div>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {((count / stats.totalHymns) * 100).toFixed(1)}% of total hymns
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderHymnsPage = () => {
    const totalPages = Math.ceil(filteredHymns.length / hymnsPerPage);
    const startIndex = (hymnsPage - 1) * hymnsPerPage;
    const endIndex = startIndex + hymnsPerPage;
    const currentHymns = filteredHymns.slice(startIndex, endIndex);

    const collections = [
      { id: 'LIS', label: 'LIS', count: hymns.filter(h => h.collection === 'LIS').length },
      { id: 'TAB', label: 'TAB', count: hymns.filter(h => h.collection === 'TAB').length },
      { id: 'HYMN B', label: 'HYMN B', count: hymns.filter(h => h.collection === 'HYMN B').length },
      { id: 'OTHER', label: 'OTHERS', count: hymns.filter(h => h.collection?.toUpperCase() === 'OTHER' || h.collection?.toUpperCase() === 'OTHERS').length },
    ];

    return (
      <div className="p-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Hymns Management</h1>
              <p className="text-gray-600 mt-1">
                Manage your hymn collection with advanced tools
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowAddHymnModal(true)}
                className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Hymn
              </button>
              <button
                onClick={() => setShowBulkUploadModal(true)}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center"
              >
                <Upload className="w-4 h-4 mr-2" />
                Bulk Upload
              </button>
            </div>
          </div>
        </div>

        {/* Collection Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {collections.map((collection) => (
                <button
                  key={collection.id}
                  onClick={() => setActiveCollection(collection.id)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeCollection === collection.id
                      ? 'border-coral-500 text-coral-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {collection.label}
                  <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                    activeCollection === collection.id
                      ? 'bg-coral-100 text-coral-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {collection.count}
                  </span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Search */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search Hymns
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by title, number, composer, author, or themes..."
                    value={hymnsSearch}
                    onChange={(e) => setHymnsSearch(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Collection Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Collection
                </label>
                <select
                  value={hymnsFilter}
                  onChange={(e) => setHymnsFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Collections</option>
                  <option value="LIS">LIS</option>
                  <option value="TAB">TAB</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Sort */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sort By
                </label>
                <select
                  value={hymnsSort}
                  onChange={(e) => setHymnsSort(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="number">Number</option>
                  <option value="title">Title</option>
                  <option value="composer">Composer</option>
                  <option value="collection">Collection</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <Music className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Hymns</p>
                <p className="text-2xl font-semibold text-gray-900">{hymns.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <FileText className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">With Audio</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {hymns.filter(h => h.hasAudio).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <Filter className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Filtered Results</p>
                <p className="text-2xl font-semibold text-gray-900">{filteredHymns.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <Eye className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Current Page</p>
                <p className="text-2xl font-semibold text-gray-900">{hymnsPage} of {totalPages}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Hymns Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900">Hymns List</h3>
              <div className="text-sm text-gray-500">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredHymns.length)} of {filteredHymns.length} hymns
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Number
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Collection
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Composer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Audio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Themes
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentHymns.map((hymn) => (
                  <tr key={hymn.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-blue-600">
                        #{hymn.number}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {hymn.title}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                        {hymn.collection}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {hymn.composer || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        hymn.hasAudio 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {hymn.hasAudio ? '✓ Yes' : '✗ No'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {hymn.themes?.slice(0, 2).map((theme, idx) => (
                          <span key={idx} className="inline-flex px-2 py-1 text-xs font-medium rounded-md bg-blue-100 text-blue-800">
                            {theme}
                          </span>
                        ))}
                        {hymn.themes?.length > 2 && (
                          <span className="inline-flex px-2 py-1 text-xs font-medium rounded-md bg-gray-100 text-gray-600">
                            +{hymn.themes.length - 2}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            setEditingHymn(hymn);
                            setShowHymnEditor(true);
                          }}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this hymn?')) {
                              deleteHymn(hymn.id);
                            }
                          }}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setHymnsPage(Math.max(1, hymnsPage - 1))}
                  disabled={hymnsPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => setHymnsPage(Math.min(totalPages, hymnsPage + 1))}
                  disabled={hymnsPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(endIndex, filteredHymns.length)}</span> of{' '}
                    <span className="font-medium">{filteredHymns.length}</span> results
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                    <button
                      onClick={() => setHymnsPage(Math.max(1, hymnsPage - 1))}
                      disabled={hymnsPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    
                    {/* Page numbers */}
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const pageNum = Math.max(1, Math.min(totalPages - 4, hymnsPage - 2)) + i;
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setHymnsPage(pageNum)}
                          className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                            pageNum === hymnsPage
                              ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                              : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    
                    <button
                      onClick={() => setHymnsPage(Math.min(totalPages, hymnsPage + 1))}
                      disabled={hymnsPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderUsersPage = () => (
      <div className="p-8">
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
              <p className="text-gray-600 mt-1">Manage moderator accounts and monitor activity</p>
            </div>
            <button
              onClick={() => setShowAddModeratorModal(true)}
              className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors flex items-center"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add User
            </button>
          </div>
        </div>
        
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Admin</p>
                <p className="text-2xl font-semibold text-gray-900">1</p>
              </div>
              <div className="p-3 bg-coral-50 rounded-full">
                <Settings className="h-8 w-8 text-coral-600" />
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Moderators</p>
                <p className="text-2xl font-semibold text-gray-900">{moderators.length}</p>
              </div>
              <div className="p-3 bg-green-50 rounded-full">
                <UserCheck className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">App Users</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalUsers}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-full">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">With Favorites</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalFavorites}</p>
              </div>
              <div className="p-3 bg-red-50 rounded-full">
                <Heart className="h-8 w-8 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Admin Section */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Administrator</h3>
          </div>
          <div className="p-6">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-coral-500 to-pink-600 rounded-full flex items-center justify-center">
                <span className="text-white text-lg font-bold">A</span>
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">Admin User</h4>
                <p className="text-sm text-gray-500">admin@cflhymnal.com</p>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-coral-100 text-coral-800 mt-1">
                  Super Administrator
                </span>
              </div>
              <span className="text-sm text-green-600 font-medium">Active</span>
            </div>
          </div>
        </div>

        {/* Moderators Section */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Moderators ({moderators.length})</h3>
          </div>
          {moderators.length === 0 ? (
            <div className="p-8 text-center">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No moderators added yet</p>
              <button
                onClick={() => setShowAddModeratorModal(true)}
                className="mt-4 px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
              >
                Add First Moderator
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {moderators.map((moderator) => (
                <div key={moderator.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-lg font-bold">
                          {moderator.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">{moderator.name}</h4>
                        <p className="text-sm text-gray-500">{moderator.email}</p>
                        <div className="flex items-center mt-1 space-x-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            Moderator
                          </span>
                          <span className="text-xs text-gray-400">
                            Added {new Date(moderator.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-green-600 font-medium">Active</span>
                      <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                        <Edit className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => {
                          if (confirm(`Remove ${moderator.name} as moderator?`)) {
                            setModerators(moderators.filter(m => m.id !== moderator.id));
                          }
                        }}
                        className="p-2 text-red-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add User Modal */}
        {showAddModeratorModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Add User</h2>
              <p className="text-sm text-gray-600 mb-6">
                Create a new admin or moderator account. No email verification required.
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Role
                  </label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  >
                    <option value="moderator">Moderator</option>
                    <option value="admin">Admin</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {newUserRole === 'admin' ? 'Admins have full access to all features' : 'Moderators have limited access'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={newModeratorName}
                    onChange={(e) => setNewModeratorName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="John Doe"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={newModeratorEmail}
                    onChange={(e) => setNewModeratorEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="user@cflhymnal.com"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Default Password
                  </label>
                  <input
                    type="text"
                    value={newModeratorPassword}
                    onChange={(e) => setNewModeratorPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="Set a default password (min 8 characters)"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    User will be required to change this password on first login
                  </p>
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={handleAddModerator}
                  className="flex-1 px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                >
                  Add User
                </button>
                <button
                  onClick={() => {
                    setShowAddModeratorModal(false);
                    setNewModeratorEmail('');
                    setNewModeratorPassword('');
                    setNewModeratorName('');
                  }}
                  className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
  );

  const renderAnalyticsPage = () => {
    // Calculate analytics data
    const collectionData = Object.entries(stats.collections).map(([name, count]) => ({
      name,
      count,
      percentage: ((count / stats.totalHymns) * 100).toFixed(1)
    }));

    const audioData = [
      { name: 'With Audio', value: stats.hymnsWithAudio, color: '#22c55e' },
      { name: 'Without Audio', value: stats.hymnsWithoutAudio, color: '#ef4444' }
    ];

    const themeData = {};
    hymns.forEach(hymn => {
      hymn.themes?.forEach(theme => {
        themeData[theme] = (themeData[theme] || 0) + 1;
      });
    });

    const topThemes = Object.entries(themeData)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));

    return (
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600 mt-1">Comprehensive insights and metrics for your hymn collection</p>
        </div>
        
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Hymns</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalHymns}</p>
                <p className="text-sm text-green-600 mt-1">100% of collection</p>
              </div>
              <div className="p-3 bg-coral-50 rounded-full">
                <Music className="h-8 w-8 text-coral-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">With Audio</p>
                <p className="text-3xl font-bold text-gray-900">{audioData[0].value}</p>
                <p className="text-sm text-green-600 mt-1">
                  {((audioData[0].value / stats.totalHymns) * 100).toFixed(1)}% coverage
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-full">
                <Volume2 className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Collections</p>
                <p className="text-3xl font-bold text-gray-900">{Object.keys(stats.collections).length}</p>
                <p className="text-sm text-gray-500 mt-1">Active collections</p>
              </div>
              <div className="p-3 bg-purple-50 rounded-full">
                <Database className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Users</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
                <p className="text-sm text-gray-600 mt-1">Registered users</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-full">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Collection Distribution */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Collection Distribution</h3>
              <p className="text-sm text-gray-500">Hymns by collection</p>
            </div>
            <div className="p-6">
              {collectionData.map((item, index) => (
                <div key={index} className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">{item.name}</span>
                    <div className="flex items-center">
                      <span className="text-sm font-semibold text-coral-600 mr-2">{item.count}</span>
                      <span className="text-xs text-gray-500">({item.percentage}%)</span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className="bg-coral-600 h-3 rounded-full transition-all"
                      style={{ width: `${item.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audio Coverage */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Audio Coverage</h3>
              <p className="text-sm text-gray-500">Hymns with/without audio</p>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {audioData.map((item, index) => (
                  <div key={index}>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center">
                        <div
                          className="w-4 h-4 rounded-full mr-2"
                          style={{ backgroundColor: item.color }}
                        ></div>
                        <span className="text-sm font-medium text-gray-700">{item.name}</span>
                      </div>
                      <div className="flex items-center">
                        <span className="text-sm font-semibold mr-2" style={{ color: item.color }}>
                          {item.value}
                        </span>
                        <span className="text-xs text-gray-500">
                          ({((item.value / stats.totalHymns) * 100).toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="h-3 rounded-full transition-all"
                        style={{
                          width: `${(item.value / stats.totalHymns) * 100}%`,
                          backgroundColor: item.color
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Top Themes */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Top 10 Themes</h3>
            <p className="text-sm text-gray-500">Most popular hymn themes</p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {topThemes.map((theme, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-coral-100 rounded-full flex items-center justify-center mr-3">
                      <span className="text-xs font-bold text-coral-600">#{index + 1}</span>
                    </div>
                    <span className="font-medium text-gray-900">{theme.name}</span>
                  </div>
                  <span className="text-lg font-bold text-coral-600">{theme.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAudioPage = () => (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Audio Management</h1>
        <p className="text-gray-600 mt-1">Manage audio files and track audio coverage</p>
      </div>
      
      {/* Audio Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Hymns with Audio</p>
              <p className="text-3xl font-bold text-gray-900">{stats.hymnsWithAudio}</p>
              <p className="text-sm text-green-600 mt-1">{stats.audioPercentage}% of total hymns</p>
            </div>
            <div className="p-3 bg-coral-50 rounded-full">
              <Volume2 className="h-8 w-8 text-coral-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Missing Audio</p>
              <p className="text-3xl font-bold text-gray-900">{stats.hymnsWithoutAudio}</p>
              <p className="text-sm text-gray-600 mt-1">{(100 - stats.audioPercentage).toFixed(1)}% remaining</p>
            </div>
            <div className="p-3 bg-red-50 rounded-full">
              <Music className="h-8 w-8 text-red-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Audio Coverage</p>
              <p className="text-3xl font-bold text-gray-900">
                {stats.audioPercentage}%
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {stats.audioPercentage >= 75 ? 'Excellent progress!' : 
                 stats.audioPercentage >= 50 ? 'Good progress' : 
                 stats.audioPercentage >= 25 ? 'Making progress' : 
                 'Just getting started'}
              </p>
            </div>
            <div className="p-3 bg-green-50 rounded-full">
              <BarChart3 className="h-8 w-8 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Storage</p>
              <p className="text-3xl font-bold text-gray-900">2.3 GB</p>
              <p className="text-sm text-gray-500 mt-1">Cloudflare R2</p>
            </div>
            <div className="p-3 bg-purple-50 rounded-full">
              <Database className="h-8 w-8 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Audio Actions */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Audio Actions</h3>
          <p className="text-sm text-gray-500">Upload and manage audio files</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button 
              onClick={() => setShowAudioUploadModal(true)}
              className="p-6 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-coral-300 transition-all text-left group"
            >
              <div className="flex items-center mb-3">
                <div className="p-2 bg-coral-100 rounded-lg group-hover:bg-coral-200 transition-colors">
                  <Upload className="h-6 w-6 text-coral-600" />
                </div>
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Upload to Cloudflare R2</h4>
              <p className="text-sm text-gray-600">Upload audio file directly to R2 storage</p>
            </button>
            
            <button className="p-6 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-green-300 transition-all text-left group">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                  <Volume2 className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Bulk Audio Upload</h4>
              <p className="text-sm text-gray-600">Upload multiple audio files at once</p>
            </button>
            
            <button className="p-6 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-purple-300 transition-all text-left group">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                  <BarChart3 className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Audio Analytics</h4>
              <p className="text-sm text-gray-600">View detailed audio statistics</p>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Audio Uploads */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Recent Audio Uploads</h3>
        </div>
        <div className="p-8 text-center">
          <Volume2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No recent audio uploads</p>
        </div>
      </div>

      {/* Audio Upload Modal */}
      {showAudioUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Upload Audio to Cloudflare R2</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Upload audio files directly to your R2 bucket
                </p>
              </div>
              <button
                onClick={() => {
                  setShowAudioUploadModal(false);
                  setSelectedHymnForAudio(null);
                  setHymnSearchQuery('');
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              {/* Hymn Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Hymn (Optional)
                </label>
                
                {/* Search Input */}
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by title, number, or collection..."
                    value={hymnSearchQuery}
                    onChange={(e) => setHymnSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  />
                </div>

                {/* Dropdown */}
                <select
                  value={selectedHymnForAudio?.id || ''}
                  onChange={(e) => {
                    const hymn = hymns.find(h => h.id === parseInt(e.target.value));
                    setSelectedHymnForAudio(hymn);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  size="8"
                >
                  <option value="">-- Select a hymn to link audio --</option>
                  {hymns
                    .filter(h => !h.hasAudio)
                    .filter(h => {
                      if (!hymnSearchQuery) return true;
                      const query = hymnSearchQuery.toLowerCase();
                      return (
                        h.title.toLowerCase().includes(query) ||
                        h.number.toString().includes(query) ||
                        h.collection.toLowerCase().includes(query)
                      );
                    })
                    .map(hymn => (
                      <option key={hymn.id} value={hymn.id}>
                        {hymn.collection} #{hymn.number} - {hymn.title}
                      </option>
                    ))}
                </select>
                
                {selectedHymnForAudio && (
                  <p className="text-sm text-gray-500 mt-2">
                    Suggested filename: <code className="bg-gray-100 px-2 py-1 rounded">{selectedHymnForAudio.collection}_{selectedHymnForAudio.number.toString().padStart(3, '0')}_{selectedHymnForAudio.title.replace(/[^a-zA-Z0-9]/g, '_')}.mp3</code>
                  </p>
                )}
              </div>

              {/* File Uploader */}
              <AudioUploader
                hymnId={selectedHymnForAudio?.id}
                collection={selectedHymnForAudio?.collection}
                onUploadSuccess={(result) => {
                  console.log('Upload success:', result);
                  // Refresh hymns data immediately
                  loadData();
                  // Auto-close modal after 2 seconds
                  setTimeout(() => {
                    setShowAudioUploadModal(false);
                    setSelectedHymnForAudio(null);
                    setHymnSearchQuery('');
                    // Force another refresh to update stats
                    loadData();
                  }, 2000);
                }}
              />

              {/* Info Box */}
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-blue-800">Naming Convention</h3>
                    <div className="mt-2 text-sm text-blue-700">
                      <p>Use this format: <code className="bg-blue-100 px-2 py-1 rounded">COLLECTION_NUMBER_Title.mp3</code></p>
                      <p className="mt-1">Example: <code className="bg-blue-100 px-2 py-1 rounded">LIS_001_God_Is_Here.mp3</code></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderAdminPage = () => (
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {currentUser?.role === 'admin' ? 'Admin Profile' : 'My Profile'}
          </h1>
          <p className="text-gray-600 mt-1">Manage your profile and account settings</p>
        </div>
      
      <div className="space-y-8">
        {/* User Profile */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <Settings className="h-5 w-5 text-coral-600 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">Profile Information</h2>
            </div>
          </div>
          <div className="p-6">
            <div className="flex items-center space-x-6">
              <div className={`w-20 h-20 bg-gradient-to-br ${currentUser?.role === 'admin' ? 'from-coral-500 to-pink-600' : 'from-blue-500 to-purple-600'} rounded-full flex items-center justify-center`}>
                <span className="text-white text-2xl font-bold">
                  {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900">{currentUser?.name || 'User'}</h3>
                <p className="text-gray-500 text-lg">{currentUser?.email || 'email@example.com'}</p>
                <p className="text-sm text-gray-400 mt-1">
                  {currentUser?.role === 'admin' ? 'Super Administrator' : 'Moderator'}
                </p>
                <div className="flex items-center mt-2 space-x-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Active
                  </span>
                  {currentUser?.passwordChangeRequired && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      Password Change Required
                    </span>
                  )}
                </div>
              </div>
              {currentUser?.role === 'moderator' && (
                <div className="flex space-x-3">
                  <button 
                    onClick={() => setShowPasswordChange(true)}
                    className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                  >
                    Change Password
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Password Change Modal */}
        {showPasswordChange && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Change Password</h2>
              {currentUser?.passwordChangeRequired && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm">
                  You must change your password before continuing.
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Must be at least 8 characters</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={handlePasswordChange}
                  className="flex-1 px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                >
                  Change Password
                </button>
                {!currentUser?.passwordChangeRequired && (
                  <button
                    onClick={() => {
                      setShowPasswordChange(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                    className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Account Information */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <Database className="h-5 w-5 text-blue-600 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">Account Information</h2>
            </div>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  value={currentUser?.name || ''}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={currentUser?.email || ''}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Role
                </label>
                <input
                  type="text"
                  value={currentUser?.role === 'admin' ? 'Super Administrator' : 'Moderator'}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last Login
                </label>
                <input
                  type="text"
                  value={currentUser?.timestamp ? new Date(currentUser.timestamp).toLocaleString() : 'Just now'}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Security Settings */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <Settings className="h-5 w-5 text-green-600 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">Security Settings</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-900">Two-Factor Authentication</h3>
                <p className="text-sm text-gray-500">Add an extra layer of security to your account</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-coral-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-coral-600"></div>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-900">Email Notifications</h3>
                <p className="text-sm text-gray-500">Receive notifications about system updates</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-coral-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-coral-600"></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderActivityLogsPage = () => {
    const getActionColor = (action) => {
      if (action.includes('login')) return 'text-green-600 bg-green-50';
      if (action.includes('create')) return 'text-blue-600 bg-blue-50';
      if (action.includes('update')) return 'text-yellow-600 bg-yellow-50';
      if (action.includes('delete')) return 'text-red-600 bg-red-50';
      return 'text-gray-600 bg-gray-50';
    };

    return (
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Activity Logs</h1>
          <p className="text-gray-600 mt-1">Monitor all administrative actions and changes</p>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Activity className="h-5 w-5 text-coral-600 mr-2" />
                <h2 className="text-lg font-medium text-gray-900">Recent Activity</h2>
              </div>
              <span className="text-sm text-gray-500">Last 100 actions</span>
            </div>
          </div>

          {loadingLogs ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-coral-600 mx-auto"></div>
              <p className="text-gray-500 mt-4">Loading activity logs...</p>
            </div>
          ) : activityLogs.length === 0 ? (
            <div className="p-8 text-center">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No activity logs yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Timestamp
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Action
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Entity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {activityLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {log.admin_users?.name || 'Unknown'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {log.admin_users?.email || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {log.entity_type}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        <details className="cursor-pointer">
                          <summary className="hover:text-coral-600">View details</summary>
                          <pre className="mt-2 text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSettingsPage = () => (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">Configure your CFL Hymnal admin panel</p>
      </div>
      
      <div className="space-y-8">
        {/* Admin User Section */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <Settings className="h-5 w-5 text-coral-600 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">Admin User</h2>
            </div>
          </div>
          <div className="p-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-coral-500 to-pink-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xl font-bold">A</span>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-medium text-gray-900">Admin User</h3>
                <p className="text-gray-500">admin@cflhymnal.com</p>
                <p className="text-sm text-gray-400 mt-1">Super Administrator</p>
              </div>
              <button className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors">
                Edit Profile
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <Globe className="h-5 w-5 text-blue-600 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">General Settings</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Site Name
                </label>
                <input
                  type="text"
                  defaultValue="CFL Hymnal"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  defaultValue="admin@cflhymnal.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <Settings className="h-5 w-5 text-green-600 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">Feature Settings</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-900">User Registration</h3>
                <p className="text-sm text-gray-500">Allow new users to register</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-coral-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-coral-600"></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <>
        <Head>
          <title>CFL Hymnal Admin</title>
          <meta name="description" content="CFL Hymnal Admin Panel" />
        </Head>
        <div className="min-h-screen bg-gradient-to-br from-primary-50 to-gray-100 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="mt-4 text-gray-600 font-medium">Loading admin panel...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>CFL Hymnal Admin</title>
        <meta name="description" content="CFL Hymnal Admin Panel" />
      </Head>
      
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center">
                <Music className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">CFL Hymnal</h1>
                  <p className="text-sm text-gray-500">Admin Panel</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Bell className="h-5 w-5 text-gray-400" />
                  <span className="text-sm text-gray-600">Notifications</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="text-sm font-medium">Logout</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="flex">
          {/* Sidebar */}
          <nav className="w-64 bg-white shadow-sm min-h-screen flex flex-col">
            <div className="p-4 flex-1 overflow-y-auto">
              <ul className="space-y-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id}>
                      <button
                        onClick={() => setActiveMenu(item.id)}
                        className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                          activeMenu === item.id
                            ? 'bg-coral-50 text-coral-700 border-r-4 border-coral-600'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-coral-600'
                        }`}
                      >
                        <Icon className="h-5 w-5 mr-3" />
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            
          </nav>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto">
            {renderPageContent()}
          </main>
        </div>
      </div>

      {/* Modals */}
      <AddHymnModal
        isOpen={showAddHymnModal}
        onClose={() => setShowAddHymnModal(false)}
        onSave={saveHymn}
      />

      <BulkUploadModal
        isOpen={showBulkUploadModal}
        onClose={() => setShowBulkUploadModal(false)}
        onUpload={uploadHymns}
      />

      <HymnEditor
        hymn={editingHymn}
        isOpen={showHymnEditor}
        onClose={() => {
          setShowHymnEditor(false);
          setEditingHymn(null);
        }}
        onSave={updateHymn}
      />
    </>
  );
}
