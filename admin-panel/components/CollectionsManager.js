import { useState, useEffect } from 'react';
import { X, Plus, Edit2, Save, Book } from 'lucide-react';

export default function CollectionsManager({ isOpen, onClose, supabase }) {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCollection, setNewCollection] = useState({
    name: '',
    display_name: '',
    description: '',
    color: '#FF6347',
    icon: 'music',
    is_active: true
  });

  // Load collections from database
  useEffect(() => {
    if (isOpen && supabase) {
      loadCollections();
    }
  }, [isOpen, supabase]);

  const loadCollections = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('collections')
        .select('*')
        .order('order_index', { ascending: true });

      if (error) {
        console.error('Error loading collections:', error);
        // Fallback to demo data if table doesn't exist
        setCollections([
          { id: 1, name: 'LIS', display_name: 'LIS', description: 'Laudamus in Songs - Main English Hymnal', color: '#FF6347', icon: 'music', order_index: 1, is_active: true },
          { id: 2, name: 'TAB', display_name: 'TAB', description: 'Taba dzi Ashaƒoƒo - Ewe Hymnal', color: '#4169E1', icon: 'book', order_index: 2, is_active: true },
          { id: 3, name: 'HYMN B', display_name: 'Hymn B', description: 'Additional Hymn Collection B', color: '#FFD700', icon: 'musical-note', order_index: 3, is_active: true },
          { id: 4, name: 'OTHERS', display_name: 'Others', description: 'Miscellaneous Hymns and Songs', color: '#32CD32', icon: 'library', order_index: 4, is_active: true },
        ]);
      } else {
        setCollections(data || []);
      }
    } catch (error) {
      console.error('Failed to load collections:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (collection) => {
    setEditingId(collection.id);
    setEditForm({ ...collection });
  };

  const handleSave = async () => {
    if (!supabase) {
      alert('Database not connected. Please run the SQL script: setup-collections-and-themes.sql');
      return;
    }

    try {
      const { error } = await supabase
        .from('collections')
        .update({
          name: editForm.name,
          display_name: editForm.display_name,
          description: editForm.description,
          color: editForm.color,
          icon: editForm.icon,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingId);

      if (error) {
        console.error('Error saving collection:', error);
        alert('Failed to save: ' + error.message + '\n\nMake sure you ran the SQL script: setup-collections-and-themes.sql');
        return;
      }

      // Update local state
      setCollections(collections.map(c => 
        c.id === editingId ? editForm : c
      ));
      setEditingId(null);
      alert('Collection updated successfully!');
    } catch (error) {
      console.error('Failed to save collection:', error);
      alert('Failed to save collection. Make sure the database table exists.');
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleAddNew = async () => {
    if (!newCollection.name.trim() || !newCollection.display_name.trim()) {
      alert('Please fill in Name and Display Name');
      return;
    }

    if (!supabase) {
      alert('Database not connected. Please run the SQL script: setup-collections-and-themes.sql');
      return;
    }

    // Convert name to uppercase
    const collectionName = newCollection.name.toUpperCase().trim();
    
    // Check if collection already exists
    const existingCollection = collections.find(c => c.name === collectionName);
    if (existingCollection) {
      alert(`A collection with the name "${collectionName}" already exists!\n\nPlease use a different name.`);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('collections')
        .insert([{
          name: collectionName,
          display_name: newCollection.display_name.trim(),
          description: newCollection.description.trim(),
          color: newCollection.color,
          icon: newCollection.icon,
          is_active: newCollection.is_active,
          order_index: collections.length + 1
        }])
        .select();

      if (error) {
        console.error('Error adding collection:', error);
        // Better error message for duplicate key
        if (error.code === '23505') {
          alert('This collection name already exists in the database!\n\nPlease use a different name.');
        } else {
          alert('Failed to add collection: ' + error.message);
        }
        return;
      }

      // Add to local state
      setCollections([...collections, data[0]]);
      setShowAddForm(false);
      setNewCollection({
        name: '',
        display_name: '',
        description: '',
        color: '#FF6347',
        icon: 'music',
        is_active: true
      });
      alert('Collection added successfully!');
    } catch (error) {
      console.error('Failed to add collection:', error);
      alert('Failed to add collection.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Collections Management</h2>
            <p className="text-sm text-gray-500 mt-1">Manage your hymn collections</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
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

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-coral-500 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading collections...</p>
            </div>
          ) : collections.length === 0 ? (
            <div className="text-center py-12">
              <Book className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">No collections found</p>
              <p className="text-sm text-gray-500">Run the SQL script to create collections table</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Add New Form */}
              {showAddForm && (
                <div className="border-2 border-coral-300 rounded-lg p-4 bg-coral-50">
                  <h3 className="font-semibold text-gray-900 mb-3">Add New Collection</h3>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                        <input
                          type="text"
                          value={newCollection.name}
                          onChange={(e) => setNewCollection({ ...newCollection, name: e.target.value })}
                          placeholder="e.g., HYMN C"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Display Name *</label>
                        <input
                          type="text"
                          value={newCollection.display_name}
                          onChange={(e) => setNewCollection({ ...newCollection, display_name: e.target.value })}
                          placeholder="e.g., Hymn Collection C"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea
                        value={newCollection.description}
                        onChange={(e) => setNewCollection({ ...newCollection, description: e.target.value })}
                        placeholder="Brief description of this collection"
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                        <input
                          type="color"
                          value={newCollection.color}
                          onChange={(e) => setNewCollection({ ...newCollection, color: e.target.value })}
                          className="w-full h-10 px-2 border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div className="flex items-end gap-2">
                        <button
                          onClick={handleAddNew}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-coral-500 text-white rounded-lg hover:bg-coral-600 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          Add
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
                </div>
              )}

              {/* Existing Collections */}
              {collections.map((collection) => (
                <div key={collection.id} className="border border-gray-200 rounded-lg p-4">
                  {editingId === collection.id ? (
                    // Edit Mode
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
                          <input
                            type="text"
                            value={editForm.display_name}
                            onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea
                          value={editForm.description}
                          onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                          <input
                            type="color"
                            value={editForm.color}
                            onChange={(e) => setEditForm({ ...editForm, color: e.target.value })}
                            className="w-full h-10 px-2 border border-gray-300 rounded-lg"
                          />
                        </div>
                        <div className="flex items-end gap-2">
                          <button
                            onClick={handleSave}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-coral-500 text-white rounded-lg hover:bg-coral-600 transition-colors"
                          >
                            <Save className="w-4 h-4" />
                            Save
                          </button>
                          <button
                            onClick={handleCancel}
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // View Mode
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-lg flex items-center justify-center text-white"
                          style={{ backgroundColor: collection.color }}
                        >
                          <Book className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{collection.display_name}</h3>
                          <p className="text-sm text-gray-600">{collection.description}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleEdit(collection)}
                        className="flex items-center gap-2 px-4 py-2 text-coral-600 hover:bg-coral-50 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
