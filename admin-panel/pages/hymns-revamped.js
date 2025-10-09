import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Search, Plus, Upload, Edit, Trash2, Filter, Download, 
  Music, FileText, Eye, MoreVertical, RefreshCw, X,
  SortAsc, SortDesc, Calendar, User, Tag, Hash, Volume2
} from 'lucide-react';
import Head from 'next/head';
import AddHymnModal from '../components/AddHymnModal';
import BulkUploadModal from '../components/BulkUploadModal';
import HymnEditor from '../components/HymnEditor';

export default function HymnsPage() {
  // State for hymns data
  const [hymns, setHymns] = useState([]);
  const [filteredHymns, setFilteredHymns] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);
  const [totalPages, setTotalPages] = useState(0);
  
  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    collection: 'all',
    hasAudio: 'all',
    composer: '',
    author: '',
    key: '',
    meter: '',
    year: '',
    language: '',
    themes: []
  });
  
  // Sort state
  const [sortBy, setSortBy] = useState('number');
  const [sortOrder, setSortOrder] = useState('asc');
  
  // Modal state
  const [showAddHymnModal, setShowAddHymnModal] = useState(false);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [showHymnEditor, setShowHymnEditor] = useState(false);
  const [editingHymn, setEditingHymn] = useState(null);
  
  // Selection state
  const [selectedHymns, setSelectedHymns] = useState([]);
  
  // Filter options (populated from data)
  const [filterOptions, setFilterOptions] = useState({
    collections: [],
    composers: [],
    authors: [],
    keys: [],
    meters: [],
    years: [],
    languages: [],
    themes: []
  });

  useEffect(() => {
    loadHymns();
  }, []);

  useEffect(() => {
    applyFiltersAndSearch();
  }, [hymns, searchTerm, filters, sortBy, sortOrder]);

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
      extractFilterOptions(data || []);
    } catch (error) {
      console.error('Error loading hymns:', error);
      alert('Error loading hymns: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const extractFilterOptions = (hymnData) => {
    const options = {
      collections: [...new Set(hymnData.map(h => h.collection).filter(Boolean))].sort(),
      composers: [...new Set(hymnData.map(h => h.composer).filter(Boolean))].sort(),
      authors: [...new Set(hymnData.map(h => h.author).filter(Boolean))].sort(),
      keys: [...new Set(hymnData.map(h => h.key).filter(Boolean))].sort(),
      meters: [...new Set(hymnData.map(h => h.meter).filter(Boolean))].sort(),
      years: [...new Set(hymnData.map(h => h.year).filter(Boolean))].sort((a, b) => b - a),
      languages: [...new Set(hymnData.map(h => h.language).filter(Boolean))].sort(),
      themes: [...new Set(hymnData.flatMap(h => h.themes || []).filter(Boolean))].sort()
    };
    setFilterOptions(options);
  };

  const applyFiltersAndSearch = () => {
    let filtered = [...hymns];

    // Apply search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(hymn => 
        hymn.title?.toLowerCase().includes(term) ||
        hymn.number?.toString().includes(term) ||
        hymn.author?.toLowerCase().includes(term) ||
        hymn.composer?.toLowerCase().includes(term) ||
        hymn.collection?.toLowerCase().includes(term) ||
        (hymn.themes || []).some(theme => theme.toLowerCase().includes(term))
      );
    }

    // Apply filters
    if (filters.collection !== 'all') {
      filtered = filtered.filter(hymn => hymn.collection === filters.collection);
    }

    if (filters.hasAudio !== 'all') {
      const hasAudio = filters.hasAudio === 'true';
      filtered = filtered.filter(hymn => hymn.has_audio === hasAudio);
    }

    if (filters.composer) {
      filtered = filtered.filter(hymn => 
        hymn.composer?.toLowerCase().includes(filters.composer.toLowerCase())
      );
    }

    if (filters.author) {
      filtered = filtered.filter(hymn => 
        hymn.author?.toLowerCase().includes(filters.author.toLowerCase())
      );
    }

    if (filters.key) {
      filtered = filtered.filter(hymn => hymn.key === filters.key);
    }

    if (filters.meter) {
      filtered = filtered.filter(hymn => hymn.meter === filters.meter);
    }

    if (filters.year) {
      filtered = filtered.filter(hymn => hymn.year?.toString() === filters.year);
    }

    if (filters.language) {
      filtered = filtered.filter(hymn => hymn.language === filters.language);
    }

    if (filters.themes.length > 0) {
      filtered = filtered.filter(hymn => 
        (hymn.themes || []).some(theme => filters.themes.includes(theme))
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      if (sortBy === 'themes') {
        aVal = (a.themes || []).join(', ');
        bVal = (b.themes || []).join(', ');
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

    setFilteredHymns(filtered);
    
    // Update pagination
    const pages = Math.ceil(filtered.length / itemsPerPage);
    setTotalPages(pages);
    if (currentPage > pages) {
      setCurrentPage(1);
    }
  };

  const getCurrentPageHymns = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredHymns.slice(startIndex, endIndex);
  };

  const clearFilters = () => {
    setFilters({
      collection: 'all',
      hasAudio: 'all',
      composer: '',
      author: '',
      key: '',
      meter: '',
      year: '',
      language: '',
      themes: []
    });
    setSearchTerm('');
  };

  const handleFilterChange = (filterType, value) => {
    if (filterType === 'themes') {
      const currentThemes = filters.themes;
      const newThemes = currentThemes.includes(value)
        ? currentThemes.filter(t => t !== value)
        : [...currentThemes, value];
      setFilters(prev => ({ ...prev, themes: newThemes }));
    } else {
      setFilters(prev => ({ ...prev, [filterType]: value }));
    }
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
    return sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />;
  };

  const saveHymn = async (hymnData) => {
    try {
      const { error } = await supabase
        .from('hymns')
        .insert(hymnData);

      if (error) throw error;
      await loadHymns();
      setShowAddHymnModal(false);
      alert('Hymn added successfully!');
    } catch (error) {
      console.error('Error saving hymn:', error);
      alert('Error saving hymn: ' + error.message);
    }
  };

  const updateHymn = async (id, hymnData) => {
    try {
      const { error } = await supabase
        .from('hymns')
        .update(hymnData)
        .eq('id', id);

      if (error) throw error;
      await loadHymns();
      setShowHymnEditor(false);
      setEditingHymn(null);
      alert('Hymn updated successfully!');
    } catch (error) {
      console.error('Error updating hymn:', error);
      alert('Error updating hymn: ' + error.message);
    }
  };

  const deleteHymn = async (id) => {
    if (!confirm('Are you sure you want to delete this hymn?')) return;

    try {
      const { error } = await supabase
        .from('hymns')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await loadHymns();
      alert('Hymn deleted successfully!');
    } catch (error) {
      console.error('Error deleting hymn:', error);
      alert('Error deleting hymn: ' + error.message);
    }
  };

  const handleBulkUpload = async (hymnsData) => {
    try {
      const { error } = await supabase
        .from('hymns')
        .insert(hymnsData);

      if (error) throw error;
      await loadHymns();
      setShowBulkUploadModal(false);
      alert(`${hymnsData.length} hymns uploaded successfully!`);
    } catch (error) {
      console.error('Error uploading hymns:', error);
      alert('Error uploading hymns: ' + error.message);
    }
  };

  const activeFiltersCount = Object.values(filters).filter(value => 
    Array.isArray(value) ? value.length > 0 : value !== 'all' && value !== ''
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Head>
        <title>Hymns Management - CFL Admin</title>
      </Head>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Hymns Management</h1>
              <p className="text-gray-600 mt-2">
                Manage {hymns.length} hymns with advanced search and filtering
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowBulkUploadModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2"
              >
                <Upload className="h-4 w-4" />
                <span>Bulk Upload</span>
              </button>
              <button
                onClick={() => setShowAddHymnModal(true)}
                className="bg-coral-600 text-white px-4 py-2 rounded-lg hover:bg-coral-700 flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>Add Hymn</span>
              </button>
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
                placeholder="Search hymns by title, number, author, composer, or themes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            {/* Collection Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Collection</label>
              <select
                value={filters.collection}
                onChange={(e) => handleFilterChange('collection', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="all">All Collections</option>
                {filterOptions.collections.map(collection => (
                  <option key={collection} value={collection}>{collection}</option>
                ))}
              </select>
            </div>

            {/* Audio Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Audio Status</label>
              <select
                value={filters.hasAudio}
                onChange={(e) => handleFilterChange('hasAudio', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="all">All Hymns</option>
                <option value="true">With Audio</option>
                <option value="false">Without Audio</option>
              </select>
            </div>

            {/* Composer Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Composer</label>
              <input
                type="text"
                placeholder="Search composer..."
                value={filters.composer}
                onChange={(e) => handleFilterChange('composer', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              />
            </div>

            {/* Author Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Author</label>
              <input
                type="text"
                placeholder="Search author..."
                value={filters.author}
                onChange={(e) => handleFilterChange('author', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              />
            </div>

            {/* Key Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Key</label>
              <select
                value={filters.key}
                onChange={(e) => handleFilterChange('key', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="">All Keys</option>
                {filterOptions.keys.map(key => (
                  <option key={key} value={key}>{key}</option>
                ))}
              </select>
            </div>

            {/* Meter Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Meter</label>
              <select
                value={filters.meter}
                onChange={(e) => handleFilterChange('meter', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="">All Meters</option>
                {filterOptions.meters.map(meter => (
                  <option key={meter} value={meter}>{meter}</option>
                ))}
              </select>
            </div>

            {/* Year Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
              <select
                value={filters.year}
                onChange={(e) => handleFilterChange('year', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="">All Years</option>
                {filterOptions.years.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            {/* Language Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
              <select
                value={filters.language}
                onChange={(e) => handleFilterChange('language', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
              >
                <option value="">All Languages</option>
                {filterOptions.languages.map(language => (
                  <option key={language} value={language}>{language}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Theme Tags */}
          {filterOptions.themes.length > 0 && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Themes</label>
              <div className="flex flex-wrap gap-2">
                {filterOptions.themes.map(theme => (
                  <button
                    key={theme}
                    onClick={() => handleFilterChange('themes', theme)}
                    className={`px-3 py-1 rounded-full text-sm border ${
                      filters.themes.includes(theme)
                        ? 'bg-coral-100 border-coral-300 text-coral-700'
                        : 'bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {theme}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filter Summary */}
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                Showing {filteredHymns.length} of {hymns.length} hymns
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
                <X className="h-4 w-4" />
                <span>Clear filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Hymns Table */}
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
                    Hymns ({getCurrentPageHymns().length} on this page)
                  </h3>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={loadHymns}
                      className="p-2 text-gray-400 hover:text-gray-600"
                      title="Refresh"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('number')}
                      >
                        <div className="flex items-center space-x-1">
                          <Hash className="h-4 w-4" />
                          <span>Number</span>
                          {getSortIcon('number')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('title')}
                      >
                        <div className="flex items-center space-x-1">
                          <FileText className="h-4 w-4" />
                          <span>Title</span>
                          {getSortIcon('title')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('collection')}
                      >
                        <div className="flex items-center space-x-1">
                          <Music className="h-4 w-4" />
                          <span>Collection</span>
                          {getSortIcon('collection')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('author')}
                      >
                        <div className="flex items-center space-x-1">
                          <User className="h-4 w-4" />
                          <span>Author</span>
                          {getSortIcon('author')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('composer')}
                      >
                        <div className="flex items-center space-x-1">
                          <User className="h-4 w-4" />
                          <span>Composer</span>
                          {getSortIcon('composer')}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('year')}
                      >
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-4 w-4" />
                          <span>Year</span>
                          {getSortIcon('year')}
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center space-x-1">
                          <Volume2 className="h-4 w-4" />
                          <span>Audio</span>
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="flex items-center space-x-1">
                          <Tag className="h-4 w-4" />
                          <span>Themes</span>
                        </div>
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {getCurrentPageHymns().map((hymn) => (
                      <tr key={hymn.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {hymn.number}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                          <div className="truncate" title={hymn.title}>
                            {hymn.title}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                            {hymn.collection}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {hymn.author || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {hymn.composer || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {hymn.year || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {hymn.has_audio ? (
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                              Yes
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                              No
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          <div className="flex flex-wrap gap-1">
                            {(hymn.themes || []).slice(0, 2).map((theme, index) => (
                              <span key={index} className="inline-flex px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">
                                {theme}
                              </span>
                            ))}
                            {(hymn.themes || []).length > 2 && (
                              <span className="inline-flex px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">
                                +{(hymn.themes || []).length - 2} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end space-x-2">
                            <button
                              onClick={() => {
                                setEditingHymn(hymn);
                                setShowHymnEditor(true);
                              }}
                              className="text-coral-600 hover:text-coral-900"
                              title="Edit hymn"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deleteHymn(hymn.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete hymn"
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
                          <span className="font-medium">{totalPages}</span> ({filteredHymns.length} total hymns)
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

        {/* Modals */}
        {showAddHymnModal && (
          <AddHymnModal
            onClose={() => setShowAddHymnModal(false)}
            onSave={saveHymn}
          />
        )}

        {showBulkUploadModal && (
          <BulkUploadModal
            onClose={() => setShowBulkUploadModal(false)}
            onUpload={handleBulkUpload}
          />
        )}

        {showHymnEditor && editingHymn && (
          <HymnEditor
            hymn={editingHymn}
            onClose={() => {
              setShowHymnEditor(false);
              setEditingHymn(null);
            }}
            onSave={(hymnData) => updateHymn(editingHymn.id, hymnData)}
          />
        )}
      </div>
    </div>
  );
}


