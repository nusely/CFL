import { useState } from 'react';
import { X, Plus } from 'lucide-react';

export default function AddHymnModal({ isOpen, onClose, onSave }) {
  const [hymn, setHymn] = useState({
    title: '',
    number: '',
    collection: 'LIS',
    language: 'English',
    author: '',
    composer: '',
    year: '',
    themes: [],
    key_signature: '',
    meter: '',
    has_audio: false,
    audio_file_name: '',
    verses: [{ number: '1', text: '' }],
    chorus: { text: '' }
  });

  const [currentTheme, setCurrentTheme] = useState('');

  if (!isOpen) return null;

  const addVerse = () => {
    setHymn({
      ...hymn,
      verses: [...hymn.verses, { number: (hymn.verses.length + 1).toString(), text: '' }]
    });
  };

  const updateVerse = (index, text) => {
    const newVerses = [...hymn.verses];
    newVerses[index].text = text;
    setHymn({ ...hymn, verses: newVerses });
  };

  const removeVerse = (index) => {
    const newVerses = hymn.verses.filter((_, i) => i !== index);
    setHymn({ ...hymn, verses: newVerses });
  };

  const addTheme = () => {
    if (currentTheme && !hymn.themes.includes(currentTheme)) {
      setHymn({ ...hymn, themes: [...hymn.themes, currentTheme] });
      setCurrentTheme('');
    }
  };

  const removeTheme = (theme) => {
    setHymn({ ...hymn, themes: hymn.themes.filter(t => t !== theme) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prepare hymn data
    const hymnData = {
      ...hymn,
      year: hymn.year ? parseInt(hymn.year) : null,
      audio_url: hymn.audio_file_name ? `https://audio.cflhymns.batistasimons.com/${hymn.audio_file_name}` : null,
    };

    await onSave(hymnData);
    onClose();
    
    // Reset form
    setHymn({
      title: '',
      number: '',
      collection: 'LIS',
      language: 'English',
      author: '',
      composer: '',
      year: '',
      themes: [],
      key_signature: '',
      meter: '',
      has_audio: false,
      audio_file_name: '',
      verses: [{ number: '1', text: '' }],
      chorus: { text: '' }
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Add New Hymn</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
              <input
                type="text"
                required
                value={hymn.title}
                onChange={(e) => setHymn({ ...hymn, title: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Hymn title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Number *</label>
              <input
                type="text"
                required
                value={hymn.number}
                onChange={(e) => setHymn({ ...hymn, number: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., 148"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Collection *</label>
              <select
                value={hymn.collection}
                onChange={(e) => setHymn({ ...hymn, collection: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="LIS">LIS</option>
                <option value="TAB">TAB</option>
                <option value="HYMN_B">HYMN_B</option>
                <option value="OTHERS">OTHERS</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
              <select
                value={hymn.language}
                onChange={(e) => setHymn({ ...hymn, language: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="English">English</option>
                <option value="Ewe">Ewe</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Author</label>
              <input
                type="text"
                value={hymn.author}
                onChange={(e) => setHymn({ ...hymn, author: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Author name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Composer</label>
              <input
                type="text"
                value={hymn.composer}
                onChange={(e) => setHymn({ ...hymn, composer: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Composer name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
              <input
                type="number"
                value={hymn.year}
                onChange={(e) => setHymn({ ...hymn, year: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., 2024"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Key</label>
              <input
                type="text"
                value={hymn.key_signature}
                onChange={(e) => setHymn({ ...hymn, key_signature: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., G Major"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Meter</label>
              <input
                type="text"
                value={hymn.meter}
                onChange={(e) => setHymn({ ...hymn, meter: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., 8.7.8.7"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Audio File</label>
              <input
                type="text"
                value={hymn.audio_file_name}
                onChange={(e) => setHymn({ ...hymn, audio_file_name: e.target.value, has_audio: !!e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., LIS_148_Song_Name.mp3"
              />
            </div>
          </div>

          {/* Themes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Themes (multiple allowed)</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={currentTheme}
                onChange={(e) => setCurrentTheme(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTheme())}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Add a theme (e.g., Worship, Praise)"
              />
              <button
                type="button"
                onClick={addTheme}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {hymn.themes.map((theme, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm"
                >
                  {theme}
                  <button
                    type="button"
                    onClick={() => removeTheme(theme)}
                    className="hover:text-primary-900"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Verses */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Verses *</label>
              <button
                type="button"
                onClick={addVerse}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                Add Verse
              </button>
            </div>
            <div className="space-y-3">
              {hymn.verses.map((verse, idx) => (
                <div key={idx} className="flex gap-2">
                  <div className="flex-shrink-0 w-20">
                    <input
                      type="text"
                      value={verse.number}
                      onChange={(e) => {
                        const newVerses = [...hymn.verses];
                        newVerses[idx].number = e.target.value;
                        setHymn({ ...hymn, verses: newVerses });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-center"
                      placeholder="#"
                    />
                  </div>
                  <textarea
                    value={verse.text}
                    onChange={(e) => updateVerse(idx, e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    rows="3"
                    placeholder="Verse text..."
                  />
                  {hymn.verses.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeVerse(idx)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Chorus */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Chorus (optional)</label>
            <textarea
              value={hymn.chorus.text}
              onChange={(e) => setHymn({ ...hymn, chorus: { text: e.target.value } })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows="4"
              placeholder="Chorus text..."
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Add Hymn
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
