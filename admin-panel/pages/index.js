import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Upload, Database, Users, Music, Home, Settings, BarChart3, FileText, Plus, Search, Bell } from 'lucide-react';
import Head from 'next/head';
import AddHymnModal from '../components/AddHymnModal';

export default function AdminPanel() {
  const [hymns, setHymns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [showAddHymnModal, setShowAddHymnModal] = useState(false);
  const [stats, setStats] = useState({
    totalHymns: 0,
    totalUsers: 0,
    totalFavorites: 0,
    collections: {}
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load hymns
      const { data: hymnsData, error: hymnsError } = await supabase
        .from('hymns')
        .select('*')
        .order('collection', { ascending: true })
        .order('number', { ascending: true });

      if (hymnsError) throw hymnsError;

      // Load stats
      const { count: usersCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      const { count: favoritesCount } = await supabase
        .from('user_favorites')
        .select('*', { count: 'exact', head: true });

      // Calculate collection stats
      const collections = {};
      hymnsData?.forEach(hymn => {
        if (!collections[hymn.collection]) {
          collections[hymn.collection] = 0;
        }
        collections[hymn.collection]++;
      });

      setHymns(hymnsData || []);
      setStats({
        totalHymns: hymnsData?.length || 0,
        totalUsers: usersCount || 0,
        totalFavorites: favoritesCount || 0,
        collections
      });
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveHymn = async (hymnData) => {
    try {
      const { data, error } = await supabase
        .from('hymns')
        .insert([hymnData]);

      if (error) throw error;
      
      alert('✅ Hymn added successfully!');
      await loadData(); // Refresh data
    } catch (error) {
      console.error('Error saving hymn:', error);
      alert('❌ Error saving hymn: ' + error.message);
    }
  };

  const uploadHymns = async (hymnsData) => {
    try {
      // Transform hymns data for Supabase
      const transformedHymns = hymnsData.map(hymn => ({
        title: hymn.title,
        number: hymn.number,
        collection: hymn.collection || 'LIS',
        language: hymn.language || 'English',
        composer: hymn.composer || null,
        year: hymn.year || null,
        themes: hymn.themes || [],
        meter: hymn.meter || null,
        key_signature: hymn.key || null,
        has_audio: hymn.hasAudio || false,
        audio_url: hymn.audioFile ? `https://audio.cflhymns.batistasimons.com/${hymn.audioFile}` : null,
        audio_file_name: hymn.audioFile || null,
        lyrics: hymn.lyrics || {},
        verses: hymn.verses || [],
        chorus: hymn.chorus || null,
      }));

      const { data, error } = await supabase
        .from('hymns')
        .insert(transformedHymns);

      if (error) throw error;
      
      alert('✅ Hymns uploaded successfully!');
      await loadData(); // Refresh data
    } catch (error) {
      console.error('Error uploading hymns:', error);
      alert('❌ Error uploading hymns: ' + error.message);
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'hymns', label: 'Hymns', icon: Music },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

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
      
      <div className="flex h-screen bg-gray-50">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
          {/* Logo */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
                <Music className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">CFL Hymnal</h1>
                <p className="text-xs text-gray-500">Admin Panel</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveMenu(item.id)}
                  className={`sidebar-link w-full ${activeMenu === item.id ? 'active' : ''}`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* User Profile */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-semibold">
                A
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900">Admin User</p>
                <p className="text-xs text-gray-500">admin@cflhymnal.com</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white border-b border-gray-200 px-8 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
                <p className="text-sm text-gray-500 mt-1">Welcome to CFL Hymnal Admin</p>
              </div>
              <div className="flex items-center gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search hymns..."
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none w-64"
                  />
                </div>
                
                {/* Add Hymn Button */}
                <button
                  onClick={() => setShowAddHymnModal(true)}
                  className="btn-primary"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Hymn</span>
                </button>

                {/* Upload JSON Button */}
                <button
                  onClick={() => document.getElementById('fileInput').click()}
                  className="px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 font-medium"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload JSON</span>
                </button>
                <input
                  id="fileInput"
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        try {
                          const hymnsData = JSON.parse(event.target.result);
                          uploadHymns(hymnsData);
                        } catch (error) {
                          alert('Error parsing JSON file');
                        }
                      };
                      reader.readAsText(file);
                    }
                  }}
                />

                {/* Notifications */}
                <button className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors">
                  <Bell className="w-6 h-6" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-primary-600 rounded-full"></span>
                </button>
              </div>
            </div>
          </header>

          {/* Content Area */}
          <div className="flex-1 overflow-auto p-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="stat-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Hymns</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalHymns}</p>
                    <p className="text-xs text-green-600 mt-2">+12% from last month</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Music className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Users</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalUsers}</p>
                    <p className="text-xs text-green-600 mt-2">+5% from last month</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Favorites</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalFavorites}</p>
                    <p className="text-xs text-green-600 mt-2">+8% from last month</p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Database className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Collections</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{Object.keys(stats.collections).length}</p>
                    <p className="text-xs text-gray-500 mt-2">Active collections</p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <FileText className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Collections Breakdown */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Collections Overview</h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {Object.entries(stats.collections).map(([collection, count]) => (
                    <div key={collection} className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">{collection}</h4>
                        <Database className="w-5 h-5 text-gray-400" />
                      </div>
                      <p className="text-3xl font-bold text-primary-600">{count}</p>
                      <p className="text-xs text-gray-500 mt-1">hymns</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Hymns Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Recent Hymns</h3>
                <button className="text-primary-600 hover:text-primary-700 text-sm font-medium">
                  View All
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="table-header">Number</th>
                      <th className="table-header">Title</th>
                      <th className="table-header">Collection</th>
                      <th className="table-header">Has Audio</th>
                      <th className="table-header">Themes</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {hymns.slice(0, 10).map((hymn) => (
                      <tr key={hymn.id} className="hover:bg-gray-50 transition-colors">
                        <td className="table-cell">
                          <span className="font-semibold text-primary-600">#{hymn.number}</span>
                        </td>
                        <td className="table-cell font-medium">{hymn.title}</td>
                        <td className="table-cell">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-md bg-gray-100 text-gray-700">
                            {hymn.collection}
                          </span>
                        </td>
                        <td className="table-cell">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            hymn.has_audio 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {hymn.has_audio ? '✓ Yes' : '✗ No'}
                          </span>
                        </td>
                        <td className="table-cell">
                          <div className="flex flex-wrap gap-1">
                            {hymn.themes?.slice(0, 2).map((theme, idx) => (
                              <span key={idx} className="inline-flex px-2 py-1 text-xs font-medium rounded-md bg-primary-50 text-primary-700">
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Add Hymn Modal */}
      <AddHymnModal
        isOpen={showAddHymnModal}
        onClose={() => setShowAddHymnModal(false)}
        onSave={saveHymn}
      />
    </>
  );
}