import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Search, Plus, Upload, Edit, Trash2, Filter, Download, 
  Music, FileText, Eye, MoreVertical, RefreshCw 
} from 'lucide-react';
import Head from 'next/head';
import AddHymnModal from '../components/AddHymnModal';
import BulkUploadModal from '../components/BulkUploadModal';
import HymnEditor from '../components/HymnEditor';

export default function HymnsPage() {
  const [hymns, setHymns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('all');
  const [sortBy, setSortBy] = useState('number');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showAddHymnModal, setShowAddHymnModal] = useState(false);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [showHymnEditor, setShowHymnEditor] = useState(false);
  const [editingHymn, setEditingHymn] = useState(null);
  const [selectedHymns, setSelectedHymns] = useState([]);

  useEffect(() => {
    loadHymns();
  }, []);

  const loadHymns = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('hymns')
        .select('*')
        .order('collection', { ascending: true })
        .order('number', { ascending: true });

      if (error) throw error;
      setHymns(data || []);
    } catch (error) {
      console.error('Error loading hymns:', error);
      alert('Error loading hymns: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const saveHymn = async (hymnData) => {
    try {
      const { error } = await supabase
        .from('hymns')
        .insert([hymnData]);

      if (error) throw error;
      
      alert('✅ Hymn added successfully!');
      await loadHymns();
    } catch (error) {
      console.error('Error saving hymn:', error);
      alert('❌ Error saving hymn: ' + error.message);
    }
  };

  const updateHymn = async (hymnData) => {
    try {
      const { error } = await supabase
        .from('hymns')
        .update(hymnData)
        .eq('id', hymnData.id);

      if (error) throw error;
      
      alert('✅ Hymn updated successfully!');
      await loadHymns();
    } catch (error) {
      console.error('Error updating hymn:', error);
      alert('❌ Error updating hymn: ' + error.message);
    }
  };

  const deleteHymn = async (hymnId) => {
    try {
      const { error } = await supabase
        .from('hymns')
        .delete()
        .eq('id', hymnId);

      if (error) throw error;
      
      alert('✅ Hymn deleted successfully!');
      await loadHymns();
    } catch (error) {
      console.error('Error deleting hymn:', error);
      alert('❌ Error deleting hymn: ' + error.message);
    }
  };

  const uploadHymns = async (hymnsData) => {
    try {
      const transformedHymns = hymnsData.map(hymn => ({
        title: hymn.title,
        number: hymn.number,
        collection: hymn.collection || 'LIS',
        language: hymn.language || 'English',
        composer: hymn.composer || null,
        year: hymn.year || null,
        themes: hymn.themes || [],
        mood: hymn.mood || null,
        hasChorus: hymn.hasChorus || false,
        verses: hymn.verses || [],
        chorus: hymn.chorus || null,
        hasAudio: hymn.hasAudio || false,
        audioFile: hymn.audioFile || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('hymns')
        .insert(transformedHymns);

      if (error) throw error;
      
      alert(`✅ ${transformedHymns.length} hymns uploaded successfully!`);
      await loadHymns();
    } catch (error) {
      console.error('Error uploading hymns:', error);
      alert('❌ Error uploading hymns: ' + error.message);
    }
  };

  const filteredHymns = hymns.filter(hymn => {
    const matchesSearch = hymn.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         hymn.number.toString().includes(searchTerm) ||
                         hymn.composer?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCollection = selectedCollection === 'all' || hymn.collection === selectedCollection;
    
    return matchesSearch && matchesCollection;
  }).sort((a, b) => {
    let comparison = 0;
    
    switch (sortBy) {
      case 'title':
        comparison = a.title.localeCompare(b.title);
        break;
      case 'number':
        comparison = parseInt(a.number) - parseInt(b.number);
        break;
      case 'collection':
        comparison = a.collection.localeCompare(b.collection);
        break;
      case 'created_at':
        comparison = new Date(a.created_at) - new Date(b.created_at);
        break;
      default:
        comparison = 0;
    }
    
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const handleSelectAll = () => {
    if (selectedHymns.length === filteredHymns.length) {
      setSelectedHymns([]);
    } else {
      setSelectedHymns(filteredHymns.map(h => h.id));
    }
  };

  const handleSelectHymn = (hymnId) => {
    setSelectedHymns(prev => 
      prev.includes(hymnId) 
        ? prev.filter(id => id !== hymnId)
        : [...prev, hymnId]
    );
  };

  const handleBulkDelete = async () => {
    if (selectedHymns.length === 0) return;
    
    if (confirm(`Are you sure you want to delete ${selectedHymns.length} hymns?`)) {
      try {
        const { error } = await supabase
          .from('hymns')
          .delete()
          .in('id', selectedHymns);

        if (error) throw error;
        
        alert(`✅ ${selectedHymns.length} hymns deleted successfully!`);
        setSelectedHymns([]);
        await loadHymns();
      } catch (error) {
        console.error('Error deleting hymns:', error);
        alert('❌ Error deleting hymns: ' + error.message);
      }
    }
  };

  const exportHymns = () => {
    const dataToExport = filteredHymns.map(hymn => ({
      title: hymn.title,
      number: hymn.number,
      collection: hymn.collection,
      language: hymn.language,
      composer: hymn.composer,
      year: hymn.year,
      themes: hymn.themes,
      mood: hymn.mood,
      hasChorus: hymn.hasChorus,
      verses: hymn.verses,
      chorus: hymn.chorus,
      hasAudio: hymn.hasAudio,
      audioFile: hymn.audioFile
    }));

    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hymns-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const collections = [...new Set(hymns.map(h => h.collection))];

  return (
    <>
      <Head>
        <title>Hymns Management - CFL Hymnal Admin</title>
      </Head>

      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
                  className="btn-primary"
                >
                  <Plus className="w-4 h-4" />
                  Add Hymn
                </button>
                <button
                  onClick={() => setShowBulkUploadModal(true)}
                  className="btn-secondary"
                >
                  <Upload className="w-4 h-4" />
                  Bulk Upload
                </button>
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
                  <p className="text-sm font-medium text-gray-500">Collections</p>
                  <p className="text-2xl font-semibold text-gray-900">{collections.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <Eye className="h-8 w-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Filtered</p>
                  <p className="text-2xl font-semibold text-gray-900">{filteredHymns.length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="bg-white p-6 rounded-lg shadow mb-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search hymns..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full"
                />
              </div>
              
              <select
                value={selectedCollection}
                onChange={(e) => setSelectedCollection(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Collections</option>
                {collections.map(collection => (
                  <option key={collection} value={collection}>{collection}</option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="number">Sort by Number</option>
                <option value="title">Sort by Title</option>
                <option value="collection">Sort by Collection</option>
                <option value="created_at">Sort by Date</option>
              </select>

              <div className="flex space-x-2">
                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  {sortOrder === 'asc' ? '↑' : '↓'}
                </button>
                <button
                  onClick={loadHymns}
                  className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedHymns.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between">
                <span className="text-blue-800 font-medium">
                  {selectedHymns.length} hymn{selectedHymns.length !== 1 ? 's' : ''} selected
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={handleBulkDelete}
                    className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
                  >
                    Delete Selected
                  </button>
                  <button
                    onClick={() => setSelectedHymns([])}
                    className="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Hymns Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900">Hymns List</h3>
              <div className="flex space-x-2">
                <button
                  onClick={exportHymns}
                  className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors flex items-center"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Export
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-500">Loading hymns...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedHymns.length === filteredHymns.length && filteredHymns.length > 0}
                          onChange={handleSelectAll}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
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
                    {filteredHymns.map((hymn) => (
                      <tr key={hymn.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <input
                            type="checkbox"
                            checked={selectedHymns.includes(hymn.id)}
                            onChange={() => handleSelectHymn(hymn.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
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
            )}

            {filteredHymns.length === 0 && !loading && (
              <div className="p-8 text-center">
                <Music className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No hymns found</p>
              </div>
            )}
          </div>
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
