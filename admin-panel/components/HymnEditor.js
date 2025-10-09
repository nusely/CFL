import { useState, useEffect } from 'react';
import { Save, X, Plus, Trash2, Music, FileText } from 'lucide-react';

const HymnEditor = ({ hymn, isOpen, onClose, onSave, dbThemes = [] }) => {
  const [editedHymn, setEditedHymn] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [showThemeDropdown, setShowThemeDropdown] = useState(false);

  useEffect(() => {
    if (hymn) {
      // Ensure proper field mapping from database
      const mappedHymn = {
        ...hymn,
        // Map database fields to expected format
        audioFile: hymn.audioFile || hymn.audio_file || hymn.audio_file_name || '',
        hasAudio: hymn.hasAudio || hymn.has_audio || false,
        hasChorus: hymn.hasChorus || hymn.has_chorus || false,
        featured: hymn.featured || false,
        // Ensure chorus object exists if hasChorus is true
        chorus: (hymn.hasChorus || hymn.has_chorus) ? (hymn.chorus || { text: '' }) : null,
        // Ensure themes is an array
        themes: Array.isArray(hymn.themes) ? hymn.themes : (hymn.themes ? hymn.themes.split(',').map(t => t.trim()) : [])
      };
      
      // Debug: Log the mapped hymn data
          console.log('🎵 Mapped hymn data:', {
            hasChorus: mappedHymn.hasChorus,
            chorus: mappedHymn.chorus,
            chorusText: mappedHymn.chorus?.text,
            author: mappedHymn.author,
            composer: mappedHymn.composer,
            key: mappedHymn.key,
            meter: mappedHymn.meter,
            scripture: mappedHymn.scripture,
            language: mappedHymn.language,
            year: mappedHymn.year,
            fullMappedHymn: mappedHymn
          });
      
      setEditedHymn(mappedHymn);
      setErrors({});
    }
  }, [hymn]);

  const validateField = (field, value) => {
    const newErrors = { ...errors };
    
    switch (field) {
      case 'title':
        if (!value || value.trim() === '') {
          newErrors.title = 'Title is required';
        } else {
          delete newErrors.title;
        }
        break;
      case 'number':
        if (!value || value.toString().trim() === '') {
          newErrors.number = 'Number is required';
        } else if (isNaN(parseInt(value))) {
          newErrors.number = 'Number must be a valid integer';
        } else {
          delete newErrors.number;
        }
        break;
      case 'collection':
        const validCollections = ['LIS', 'TAB', 'HYMN_B', 'OTHERS'];
        if (!value || value.trim() === '') {
          newErrors.collection = 'Collection is required';
        } else if (!validCollections.includes(value)) {
          newErrors.collection = `Must be one of: ${validCollections.join(', ')}`;
        } else {
          delete newErrors.collection;
        }
        break;
      default:
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFieldChange = (field, value) => {
    setEditedHymn(prev => {
      const updated = { ...prev, [field]: value };
      
      // Handle hasChorus changes
      if (field === 'hasChorus') {
        if (value && !updated.chorus) {
          // If hasChorus is being set to true, ensure chorus object exists
          updated.chorus = { text: '' };
        } else if (!value) {
          // If hasChorus is being set to false, clear the chorus
          updated.chorus = null;
        }
      }
      
      // Auto-generate audio file name when hasAudio is checked
      if (field === 'hasAudio' && value && !updated.audioFile) {
        const collection = updated.collection || 'LIS';
        const number = updated.number || '001';
        const title = updated.title ? updated.title.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_') : 'Unknown';
        updated.audioFile = `${collection}_${number.padStart(3, '0')}_${title}.mp3`;
        console.log('🎵 Auto-generated audio file name:', updated.audioFile);
      }
      
      return updated;
    });
    validateField(field, value);
  };

  const handleVerseChange = (index, field, value) => {
    setEditedHymn(prev => ({
      ...prev,
      verses: prev.verses.map((verse, i) => 
        i === index ? { ...verse, [field]: value } : verse
      )
    }));
  };

  const addVerse = () => {
    setEditedHymn(prev => ({
      ...prev,
      verses: [
        ...prev.verses,
        { number: (prev.verses.length + 1).toString(), text: '' }
      ]
    }));
  };

  const removeVerse = (index) => {
    setEditedHymn(prev => ({
      ...prev,
      verses: prev.verses.filter((_, i) => i !== index)
    }));
  };

  const handleChorusChange = (field, value) => {
    setEditedHymn(prev => ({
      ...prev,
      chorus: { ...(prev.chorus || {}), [field]: value }
    }));
  };

  const handleThemeChange = (themes) => {
    // Handle both string input and array input
    let themeArray;
    if (typeof themes === 'string') {
      // Split by comma and clean up
      themeArray = themes.split(',').map(t => t.trim()).filter(t => t.length > 0);
    } else {
      themeArray = themes;
    }
    setEditedHymn(prev => ({ ...prev, themes: themeArray }));
  };

  const handleSave = async () => {
    // Validate all required fields
    const requiredFields = ['title', 'number', 'collection'];
    let isValid = true;
    
    requiredFields.forEach(field => {
      if (!validateField(field, editedHymn[field])) {
        isValid = false;
      }
    });

    if (!isValid) {
      alert('Please fix all validation errors before saving');
      return;
    }

    // Debug: Log the chorus data before saving
        console.log('🎵 Saving hymn with all data:', {
          hasChorus: editedHymn.hasChorus,
          chorus: editedHymn.chorus,
          chorusText: editedHymn.chorus?.text,
          author: editedHymn.author,
          composer: editedHymn.composer,
          key: editedHymn.key,
          meter: editedHymn.meter,
          scripture: editedHymn.scripture,
          language: editedHymn.language,
          year: editedHymn.year,
          fullEditedHymn: editedHymn
        });

    setIsSaving(true);
    try {
      await onSave(editedHymn);
      onClose();
    } catch (error) {
      alert('Failed to save hymn: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !editedHymn) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Edit Hymn</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={editedHymn.title || ''}
                  onChange={(e) => handleFieldChange('title', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.title ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.title && (
                  <p className="text-red-500 text-sm mt-1">{errors.title}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Number *
                </label>
                <input
                  type="text"
                  value={editedHymn.number || ''}
                  onChange={(e) => handleFieldChange('number', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.number ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.number && (
                  <p className="text-red-500 text-sm mt-1">{errors.number}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Collection *
                </label>
                <select
                  value={editedHymn.collection || ''}
                  onChange={(e) => handleFieldChange('collection', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.collection ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select Collection</option>
                  <option value="LIS">LIS (Lamb's Inspiring Hymns)</option>
                  <option value="TAB">TAB (Tabernacle Hymns)</option>
                  <option value="HYMN_B">HYMN_B (Hymn B Collection)</option>
                  <option value="OTHERS">OTHERS (Other Hymns)</option>
                </select>
                {errors.collection && (
                  <p className="text-red-500 text-sm mt-1">{errors.collection}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Language
                </label>
                <input
                  type="text"
                  value={editedHymn.language || ''}
                  onChange={(e) => handleFieldChange('language', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Composer
                </label>
                <input
                  type="text"
                  value={editedHymn.composer || ''}
                  onChange={(e) => handleFieldChange('composer', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Year
                </label>
                <input
                  type="text"
                  value={editedHymn.year || ''}
                  onChange={(e) => handleFieldChange('year', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Author
                </label>
                <input
                  type="text"
                  value={editedHymn.author || ''}
                  onChange={(e) => handleFieldChange('author', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Author of the hymn text"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Key
                </label>
                <input
                  type="text"
                  value={editedHymn.key || ''}
                  onChange={(e) => handleFieldChange('key', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Musical key (e.g., C, G, F#)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Meter
                </label>
                <input
                  type="text"
                  value={editedHymn.meter || ''}
                  onChange={(e) => handleFieldChange('meter', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Musical meter (e.g., 4/4, 3/4, 6/8)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Scripture
                </label>
                <input
                  type="text"
                  value={editedHymn.scripture || ''}
                  onChange={(e) => handleFieldChange('scripture', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Bible references (e.g., John 3:16, Psalm 23)"
                />
              </div>
            </div>

            {/* Themes and Audio */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Themes & Audio</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Themes {dbThemes.length > 0 && <span className="text-xs text-gray-500">({dbThemes.length} available)</span>}
                </label>
                
                {/* Selected Themes */}
                <div className="flex flex-wrap gap-2 mb-2">
                  {editedHymn.themes && editedHymn.themes.length > 0 ? (
                    editedHymn.themes.map((theme, index) => {
                      const dbTheme = dbThemes.find(t => t.name === theme);
                      return (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium text-white"
                          style={{ backgroundColor: dbTheme?.color || '#6B7280' }}
                        >
                          {dbTheme?.display_name || theme}
                          <button
                            type="button"
                            onClick={() => {
                              const newThemes = editedHymn.themes.filter((_, i) => i !== index);
                              handleThemeChange(newThemes);
                            }}
                            className="ml-1 hover:bg-white/20 rounded-full p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-sm text-gray-400 italic">No themes selected</span>
                  )}
                </div>

                {/* Theme Dropdown */}
                {dbThemes.length > 0 ? (
                  <select
                    onChange={(e) => {
                      if (e.target.value && !editedHymn.themes?.includes(e.target.value)) {
                        const newThemes = [...(editedHymn.themes || []), e.target.value];
                        handleThemeChange(newThemes);
                      }
                      e.target.value = ''; // Reset selection
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">+ Add theme...</option>
                    {dbThemes
                      .filter(theme => !editedHymn.themes?.includes(theme.name))
                      .map(theme => (
                        <option key={theme.id} value={theme.name}>
                          {theme.display_name}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={Array.isArray(editedHymn.themes) ? editedHymn.themes.join(', ') : ''}
                    onChange={(e) => handleThemeChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="worship, prayer, love (comma-separated)"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mood
                </label>
                <select
                  value={editedHymn.mood || ''}
                  onChange={(e) => handleFieldChange('mood', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Mood</option>
                  <option value="worship">Worship</option>
                  <option value="praise">Praise</option>
                  <option value="joy">Joy</option>
                  <option value="peace">Peace</option>
                  <option value="comfort">Comfort</option>
                  <option value="strength">Strength</option>
                  <option value="hope">Hope</option>
                  <option value="love">Love</option>
                </select>
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={editedHymn.hasChorus || false}
                    onChange={(e) => handleFieldChange('hasChorus', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium text-gray-700">Has Chorus</span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={editedHymn.hasAudio || false}
                    onChange={(e) => handleFieldChange('hasAudio', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium text-gray-700">Has Audio</span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={editedHymn.featured || false}
                    onChange={(e) => handleFieldChange('featured', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium text-gray-700">⭐ Featured</span>
                </label>
              </div>

              {editedHymn.hasAudio && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Audio File
                  </label>
                  <input
                    type="text"
                    value={editedHymn.audioFile || ''}
                    onChange={(e) => handleFieldChange('audioFile', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="LIS_001_God_Is_Here.mp3"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Verses */}
          <div className="mt-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Verses</h3>
              <button
                onClick={addVerse}
                className="flex items-center px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Plus size={16} className="mr-1" />
                Add Verse
              </button>
            </div>

            <div className="space-y-4">
              {editedHymn.verses?.map((verse, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-gray-700">Verse {verse.number}</span>
                    <button
                      onClick={() => removeVerse(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <textarea
                    value={verse.text || ''}
                    onChange={(e) => handleVerseChange(index, 'text', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={4}
                    placeholder="Enter verse text..."
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Chorus */}
          {editedHymn.hasChorus && (
            <div className="mt-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Chorus</h3>
              <textarea
                value={editedHymn.chorus?.text || ''}
                onChange={(e) => handleChorusChange('text', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={4}
                placeholder="Enter chorus text..."
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 mt-8">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || Object.keys(errors).length > 0}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center"
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} className="mr-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HymnEditor;
