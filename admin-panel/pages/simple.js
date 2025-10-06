import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Music, Home, Settings, BarChart3, Users } from 'lucide-react';
import Head from 'next/head';

export default function SimpleAdminPanel() {
  const [hymns, setHymns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState('dashboard');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      console.log('Loading data...');
      
      const { data: hymnsData, error } = await supabase
        .from('hymns')
        .select('*')
        .limit(10);

      if (error) {
        console.error('Error:', error);
        setHymns([]);
      } else {
        console.log('Loaded hymns:', hymnsData?.length || 0);
        setHymns(hymnsData || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setHymns([]);
    } finally {
      setLoading(false);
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>CFL Hymnal Admin - Simple</title>
        <meta name="description" content="CFL Hymnal Admin Panel" />
      </Head>
      
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center">
                <Music className="h-8 w-8 text-blue-600 mr-3" />
                <h1 className="text-2xl font-bold text-gray-900">CFL Hymnal Admin</h1>
              </div>
              <div className="text-sm text-gray-500">
                {hymns.length} hymns loaded
              </div>
            </div>
          </div>
        </header>

        <div className="flex">
          {/* Sidebar */}
          <nav className="w-64 bg-white shadow-sm min-h-screen">
            <div className="p-4">
              <ul className="space-y-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id}>
                      <button
                        onClick={() => setActiveMenu(item.id)}
                        className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                          activeMenu === item.id
                            ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                            : 'text-gray-600 hover:bg-gray-50'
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
          <main className="flex-1 p-8">
            {activeMenu === 'dashboard' && (
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                      <Users className="h-8 w-8 text-green-600" />
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-500">Users</p>
                        <p className="text-2xl font-semibold text-gray-900">0</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center">
                      <BarChart3 className="h-8 w-8 text-purple-600" />
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-500">Analytics</p>
                        <p className="text-2xl font-semibold text-gray-900">Coming Soon</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeMenu === 'hymns' && (
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Hymns</h2>
                <div className="bg-white rounded-lg shadow overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900">Hymns List</h3>
                  </div>
                  <div className="divide-y divide-gray-200">
                    {hymns.map((hymn) => (
                      <div key={hymn.id} className="px-6 py-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-lg font-medium text-gray-900">
                              #{hymn.number} - {hymn.title}
                            </h4>
                            <p className="text-sm text-gray-500">
                              {hymn.collection} • {hymn.composer || 'Unknown'}
                            </p>
                          </div>
                          <div className="text-sm text-gray-500">
                            {hymn.hasAudio ? '🎵' : '📝'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeMenu === 'users' && (
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Users</h2>
                <div className="bg-white p-8 rounded-lg shadow text-center">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">User management coming soon...</p>
                </div>
              </div>
            )}

            {activeMenu === 'analytics' && (
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Analytics</h2>
                <div className="bg-white p-8 rounded-lg shadow text-center">
                  <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Analytics dashboard coming soon...</p>
                </div>
              </div>
            )}

            {activeMenu === 'settings' && (
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Settings</h2>
                <div className="bg-white p-8 rounded-lg shadow text-center">
                  <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Settings panel coming soon...</p>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
