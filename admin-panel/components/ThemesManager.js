import { useState, useEffect } from 'react';
import { X, Plus, Edit2, Save, Tag, Search } from 'lucide-react';

export default function ThemesManager({ isOpen, onClose, supabase }) {
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTheme, setNewTheme] = useState({
    name: '',
    display_name: '',
    description: '',
    color: '#FF6347',
    is_active: true
  });

  // Load themes from database
  useEffect(() => {
    if (isOpen && supabase) {
      loadThemes();
    }
  }, [isOpen, supabase]);

  const loadThemes = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('themes')
        .select('*')
        .order('order_index', { ascending: true });

      if (error) {
        console.error('Error loading themes:', error);
        // Fallback to demo data
        setThemes([
          { id: 1, name: 'worship', display_name: 'Worship & Praise', description: 'Hymns of worship, praise, and adoration', color: '#FF6347' },
          { id: 2, name: 'prayer', display_name: 'Prayer & Devotion', description: 'Hymns focused on prayer and personal devotion', color: '#4169E1' },
          { id: 3, name: 'atonement', display_name: 'Atonement', description: 'Hymns about Christ\'s sacrifice and atonement', color: '#8B0000' },
          { id: 4, name: 'forgiveness', display_name: 'Forgiveness', description: 'Hymns about God\'s forgiveness and mercy', color: '#FF69B4' },
          { id: 5, name: 'salvation', display_name: 'Salvation', description: 'Hymns about redemption and eternal life', color: '#32CD32' },
          { id: 6, name: 'grace', display_name: 'Grace & Mercy', description: 'Hymns celebrating God\'s grace', color: '#9370DB' },
          { id: 7, name: 'faith', display_name: 'Faith & Trust', description: 'Hymns about faith, trust, and confidence in God', color: '#4682B4' },
          { id: 8, name: 'love', display_name: 'Love of God', description: 'Hymns about God\'s love and our love for Him', color: '#DC143C' },
          { id: 9, name: 'christmas', display_name: 'Christmas', description: 'Christmas hymns and carols', color: '#DC143C' },
          { id: 10, name: 'easter', display_name: 'Easter', description: 'Easter hymns celebrating resurrection', color: '#FFD700' },
          { id: 11, name: 'joy', display_name: 'Joy & Celebration', description: 'Hymns expressing joy and celebration', color: '#FFD700' },
          { id: 12, name: 'thanksgiving', display_name: 'Thanksgiving', description: 'Hymns of gratitude and thanksgiving', color: '#FF6347' },
        ]);
      } else {
        setThemes(data || []);
      }
    } catch (error) {
      console.error('Failed to load themes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (theme) => {
    setEditingId(theme.id);
    setEditForm({ ...theme });
    setShowAddForm(false); // Close add form if open
  };

  const handleSave = async () => {
    if (!supabase) {
      alert('Database not connected. Please run the SQL script: setup-collections-and-themes.sql');
      return;
    }

    try {
      const { error } = await supabase
        .from('themes')
        .update({
          name: editForm.name,
          display_name: editForm.display_name,
          description: editForm.description,
          color: editForm.color,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingId);

      if (error) {
        console.error('Error saving theme:', error);
        alert('Failed to save: ' + error.message + '\n\nMake sure you ran the SQL script: setup-collections-and-themes.sql');
        return;
      }

      // Update local state
      setThemes(themes.map(t => 
        t.id === editingId ? editForm : t
      ));
      setEditingId(null);
      alert('Theme updated successfully!');
    } catch (error) {
      console.error('Failed to save theme:', error);
      alert('Failed to save theme. Make sure the database table exists.');
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleAddNew = async () => {
    if (!newTheme.name.trim() || !newTheme.display_name.trim()) {
      alert('Please fill in Name and Display Name');
      return;
    }

    if (!supabase) {
      alert('Database not connected. Please run the SQL script: setup-collections-and-themes.sql');
      return;
    }

    // Convert name to slug format
    const themeSlug = newTheme.name.toLowerCase().replace(/\s+/g, '_').trim();
    
    // Check if theme already exists
    const existingTheme = themes.find(t => t.name === themeSlug);
    if (existingTheme) {
      alert(`A theme with the name "${themeSlug}" already exists!\n\nPlease use a different name.`);
      return;
    }

    try {
      const { data, error} = await supabase
        .from('themes')
        .insert([{
          name: themeSlug,
          display_name: newTheme.display_name.trim(),
          description: newTheme.description.trim(),
          color: newTheme.color,
          is_active: newTheme.is_active,
          order_index: themes.length + 1,
          hymn_count: 0
        }])
        .select();

      if (error) {
        console.error('Error adding theme:', error);
        // Better error message for duplicate key
        if (error.code === '23505') {
          alert('This theme name already exists in the database!\n\nPlease use a different name.');
        } else {
          alert('Failed to add theme: ' + error.message);
        }
        return;
      }

      // Add to local state
      setThemes([...themes, data[0]]);
      setShowAddForm(false);
      setNewTheme({
        name: '',
        display_name: '',
        description: '',
        color: '#FF6347',
        is_active: true
      });
      alert('Theme added successfully!');
    } catch (error) {
      console.error('Failed to add theme:', error);
      alert('Failed to add theme.');
    }
  };

  const filteredThemes = themes.filter(theme =>
    theme.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    theme.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Themes Management</h2>
              <p className="text-sm text-gray-500 mt-1">Browse, add, and edit hymn themes</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setShowAddForm(!showAddForm);
                  setEditingId(null); // Close any open edit
                }}
                className="flex items-center gap-2 px-4 py-2 bg-coral-500 text-white rounded-lg hover:bg-coral-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add New
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search themes..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
            />
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-coral-500 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading themes...</p>
            </div>
          ) : (
            <>
              {/* Add New Form */}
              {showAddForm && (
                <div className="border-2 border-coral-300 rounded-lg p-6 bg-coral-50 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900 text-lg">Add New Theme</h3>
                    <span className="text-sm text-gray-600">{themes.length} themes exist</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Name (slug) *</label>
                      <input
                        type="text"
                        value={newTheme.name}
                        onChange={(e) => setNewTheme({ ...newTheme, name: e.target.value })}
                        placeholder="e.g., healing, hope"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                      />
                      <p className="text-xs text-gray-500 mt-1">Will be converted to lowercase with underscores</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Display Name *</label>
                      <input
                        type="text"
                        value={newTheme.display_name}
                        onChange={(e) => setNewTheme({ ...newTheme, display_name: e.target.value })}
                        placeholder="e.g., Healing & Hope"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea
                        value={newTheme.description}
                        onChange={(e) => setNewTheme({ ...newTheme, description: e.target.value })}
                        placeholder="Brief description of this theme"
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                      <input
                        type="color"
                        value={newTheme.color}
                        onChange={(e) => setNewTheme({ ...newTheme, color: e.target.value })}
                        className="w-full h-10 border border-gray-300 rounded-lg"
                      />
                    </div>

                    <div className="flex items-end gap-2">
                      <button
                        onClick={handleAddNew}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-coral-500 text-white rounded-lg hover:bg-coral-600 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        Add Theme
                      </button>
                      <button
                        onClick={() => setShowAddForm(false)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Themes Grid */}
              {filteredThemes.length === 0 ? (
                <div className="text-center py-12">
                  <Tag className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">
                    {searchQuery ? 'No themes found matching your search.' : 'No themes available.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredThemes.map((theme) => (
                    <div key={theme.id}>
                      {editingId === theme.id ? (
                        // Edit Mode
                        <div className="border-2 border-coral-300 rounded-lg p-4 bg-coral-50">
                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">Display Name</label>
                              <input
                                type="text"
                                value={editForm.display_name}
                                onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-coral-500"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                              <textarea
                                value={editForm.description}
                                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                rows={2}
                                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-coral-500"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">Color</label>
                              <input
                                type="color"
                                value={editForm.color}
                                onChange={(e) => setEditForm({ ...editForm, color: e.target.value })}
                                className="w-full h-8 border border-gray-300 rounded"
                              />
                            </div>

                            <div className="flex gap-2 pt-2">
                              <button
                                onClick={handleSave}
                                className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 bg-coral-500 text-white text-sm rounded hover:bg-coral-600 transition-colors"
                              >
                                <Save className="w-3 h-3" />
                                Save
                              </button>
                              <button
                                onClick={handleCancel}
                                className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        // View Mode
                        <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow h-full flex flex-col">
                          <div className="flex items-start gap-3 mb-3 flex-1">
                            <div
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-white flex-shrink-0"
                              style={{ backgroundColor: theme.color }}
                            >
                              <Tag className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-gray-900 truncate">{theme.display_name}</h3>
                              <p className="text-sm text-gray-600 line-clamp-2 mt-1">{theme.description}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => handleEdit(theme)}
                            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-sm text-coral-600 hover:bg-coral-50 rounded-lg transition-colors border border-coral-200"
                          >
                            <Edit2 className="w-3 h-3" />
                            Edit
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  );
}
