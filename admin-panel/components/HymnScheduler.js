import { useState, useEffect } from 'react';
import { Calendar, Clock, Music, Star, Settings, Plus, Edit, Trash2, Play, RotateCcw, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

const HymnScheduler = ({ hymns, isOpen, onClose }) => {
  const [schedules, setSchedules] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('schedule');
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [showAddRule, setShowAddRule] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedHymn, setSelectedHymn] = useState(null);
  const [newRule, setNewRule] = useState({
    rule_name: '',
    rule_type: 'auto_rotation',
    collection_preference: [],
    theme_preference: [],
    rotation_interval: 30,
    is_active: true
  });

  // Load schedules and rules
  useEffect(() => {
    if (isOpen) {
      loadSchedules();
      loadRules();
    }
  }, [isOpen]);

  const loadSchedules = async () => {
    try {
      const { data, error } = await supabase
        .from('hymn_schedule')
        .select(`
          *,
          hymns:hymn_id (
            id,
            title,
            number,
            collection,
            featured,
            has_audio
          )
        `)
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      setSchedules(data || []);
    } catch (error) {
      console.error('Error loading schedules:', error);
    }
  };

  const loadRules = async () => {
    try {
      const { data, error } = await supabase
        .from('schedule_rules')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRules(data || []);
    } catch (error) {
      console.error('Error loading rules:', error);
    }
  };

  const handleScheduleHymn = async () => {
    if (!selectedDate || !selectedHymn) {
      alert('Please select a date and hymn');
      return;
    }

    try {
      const { error } = await supabase
        .from('hymn_schedule')
        .insert([{
          hymn_id: selectedHymn.id,
          scheduled_date: selectedDate,
          is_featured: true,
          notes: `Scheduled by admin`
        }]);

      if (error) throw error;
      
      await loadSchedules();
      setShowAddSchedule(false);
      setSelectedDate('');
      setSelectedHymn(null);
    } catch (error) {
      console.error('Error scheduling hymn:', error);
      alert('Failed to schedule hymn: ' + error.message);
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    if (!confirm('Are you sure you want to delete this schedule?')) return;

    try {
      const { error } = await supabase
        .from('hymn_schedule')
        .delete()
        .eq('id', scheduleId);

      if (error) throw error;
      await loadSchedules();
    } catch (error) {
      console.error('Error deleting schedule:', error);
      alert('Failed to delete schedule');
    }
  };

  const handleAutoSchedule = async () => {
    if (!confirm('This will auto-schedule hymns for the next 30 days. Continue?')) return;

    try {
      // Get featured hymns
      const featuredHymns = hymns.filter(h => h.featured);
      
      if (featuredHymns.length === 0) {
        alert('No featured hymns found. Please mark some hymns as featured first.');
        return;
      }

      // Generate schedule for next 30 days
      const schedules = [];
      const today = new Date();
      
      for (let i = 0; i < 30; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        
        // Rotate through featured hymns
        const hymnIndex = i % featuredHymns.length;
        const selectedHymn = featuredHymns[hymnIndex];
        
        schedules.push({
          hymn_id: selectedHymn.id,
          scheduled_date: date.toISOString().split('T')[0],
          is_featured: true,
          notes: `Auto-generated schedule`
        });
      }

      // Insert all schedules (upsert to handle duplicates)
      const { error } = await supabase
        .from('hymn_schedule')
        .upsert(schedules, { 
          onConflict: 'scheduled_date',
          ignoreDuplicates: false 
        });

      if (error) throw error;
      
      await loadSchedules();
      alert('Successfully scheduled 30 hymns!');
    } catch (error) {
      console.error('Error auto-scheduling:', error);
      alert('Failed to auto-schedule hymns: ' + error.message);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getUpcomingSchedules = () => {
    const today = new Date().toISOString().split('T')[0];
    return schedules.filter(s => s.scheduled_date >= today).slice(0, 10);
  };

  const getPastSchedules = () => {
    const today = new Date().toISOString().split('T')[0];
    return schedules.filter(s => s.scheduled_date < today).slice(0, 10);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-6xl h-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <Calendar className="h-6 w-6 text-coral-600 mr-3" />
            <h2 className="text-2xl font-bold text-gray-900">Hymn of the Day Scheduler</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-6 py-3 font-medium ${
              activeTab === 'schedule'
                ? 'text-coral-600 border-b-2 border-coral-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Calendar className="h-4 w-4 inline mr-2" />
            Schedule
          </button>
          <button
            onClick={() => setActiveTab('rules')}
            className={`px-6 py-3 font-medium ${
              activeTab === 'rules'
                ? 'text-coral-600 border-b-2 border-coral-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Settings className="h-4 w-4 inline mr-2" />
            Rules
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto h-full">
          {activeTab === 'schedule' && (
            <div className="space-y-6">
              {/* Actions */}
              <div className="flex justify-between items-center">
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowAddSchedule(true)}
                    className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                  >
                    <Plus className="h-4 w-4 inline mr-2" />
                    Schedule Hymn
                  </button>
                  <button
                    onClick={handleAutoSchedule}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <RotateCcw className="h-4 w-4 inline mr-2" />
                    Auto-Schedule (30 days)
                  </button>
                </div>
                <div className="text-sm text-gray-500">
                  {schedules.length} scheduled hymns
                </div>
              </div>

              {/* Upcoming Schedules */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Upcoming Schedules
                </h3>
                <div className="space-y-3">
                  {getUpcomingSchedules().map((schedule) => (
                    <div key={schedule.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <div className="flex items-center space-x-4">
                        <div className="text-sm font-medium text-gray-900">
                          {formatDate(schedule.scheduled_date)}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">
                            {schedule.hymns?.title || 'Unknown Hymn'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {schedule.hymns?.collection} #{schedule.hymns?.number}
                            {schedule.hymns?.featured && (
                              <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                <Star className="h-3 w-3 mr-1" />
                                Featured
                              </span>
                            )}
                            {schedule.hymns?.has_audio && (
                              <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <Music className="h-3 w-3 mr-1" />
                                Audio
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteSchedule(schedule.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {getUpcomingSchedules().length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p>No upcoming schedules</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rules' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Rotation Rules
              </h3>
              <div className="space-y-3">
                {rules.map((rule) => (
                  <div key={rule.id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-gray-900">{rule.rule_name}</h4>
                        <p className="text-sm text-gray-500">
                          Type: {rule.rule_type} | Interval: {rule.rotation_interval} days
                        </p>
                        <p className="text-sm text-gray-500">
                          Collections: {rule.collection_preference?.join(', ') || 'All'}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          rule.is_active 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {rule.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Add Schedule Modal */}
        {showAddSchedule && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
            <div className="bg-white rounded-lg p-6 w-96 max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Schedule Hymn</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Hymn
                  </label>
                  <select
                    value={selectedHymn?.id || ''}
                    onChange={(e) => {
                      const hymn = hymns.find(h => h.id === parseInt(e.target.value));
                      setSelectedHymn(hymn);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  >
                    <option value="">Choose a hymn...</option>
                    {hymns.map((hymn) => (
                      <option key={hymn.id} value={hymn.id}>
                        {hymn.collection} #{hymn.number} - {hymn.title}
                        {hymn.featured && ' ⭐'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowAddSchedule(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleScheduleHymn}
                  className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700"
                >
                  Schedule
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HymnScheduler;
