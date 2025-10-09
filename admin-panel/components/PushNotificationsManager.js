import { useState, useEffect } from 'react';
import { Bell, Send, Clock, Users, Target, Plus, Edit, Trash2, Eye, Calendar, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

const PushNotificationsManager = ({ isOpen, onClose }) => {
  const [campaigns, setCampaigns] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('campaigns');
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [newCampaign, setNewCampaign] = useState({
    title: '',
    message: '',
    notification_type: 'general',
    target_audience: 'all',
    target_user_ids: [],
    scheduled_at: null
  });
  const [newTemplate, setNewTemplate] = useState({
    template_name: '',
    title_template: '',
    message_template: '',
    notification_type: 'general',
    variables: {}
  });

  // Load campaigns and templates
  useEffect(() => {
    if (isOpen) {
      loadCampaigns();
      loadTemplates();
    }
  }, [isOpen]);

  const loadCampaigns = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_campaigns')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCampaigns(data || []);
    } catch (error) {
      console.error('Error loading campaigns:', error);
    }
  };

  const loadTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error) {
      console.error('Error loading templates:', error);
    }
  };

  const handleCreateCampaign = async () => {
    if (!newCampaign.title || !newCampaign.message) {
      alert('Please fill in title and message');
      return;
    }

    try {
      const { error } = await supabase
        .from('notification_campaigns')
        .insert([{
          ...newCampaign,
          status: newCampaign.scheduled_at ? 'scheduled' : 'draft'
        }]);

      if (error) throw error;
      
      await loadCampaigns();
      setShowCreateCampaign(false);
      setNewCampaign({
        title: '',
        message: '',
        notification_type: 'general',
        target_audience: 'all',
        target_user_ids: [],
        scheduled_at: null
      });
      alert('Campaign created successfully!');
    } catch (error) {
      console.error('Error creating campaign:', error);
      alert('Failed to create campaign: ' + error.message);
    }
  };

  const handleSendCampaign = async (campaignId) => {
    const campaign = campaigns.find(c => c.id === campaignId);
    if (!confirm(`Are you sure you want to send "${campaign?.title}" to all targeted users? This action cannot be undone.`)) {
      return;
    }

    try {
      // Get the current session token
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        alert('Session expired. Please log in again.');
        return;
      }

      // Show loading state
      alert('Sending notification... This may take a moment for large audiences.');

      // Call the secure API endpoint
      const response = await fetch('/api/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ campaignId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send notification');
      }

      // Show success with details
      alert(
        `✅ Notification Sent Successfully!\n\n` +
        `Campaign: ${result.campaign.title}\n` +
        `Total Recipients: ${result.results.total}\n` +
        `Successfully Sent: ${result.results.sent}\n` +
        `Failed: ${result.results.failed}\n` +
        `Success Rate: ${result.results.successRate}`
      );
      
      await loadCampaigns();
    } catch (error) {
      console.error('Error sending campaign:', error);
      alert(`❌ Failed to send notification:\n${error.message}\n\nPlease check the console for details.`);
    }
  };

  const handleDeleteCampaign = async (campaignId) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;

    try {
      const { error } = await supabase
        .from('notification_campaigns')
        .delete()
        .eq('id', campaignId);

      if (error) throw error;
      await loadCampaigns();
    } catch (error) {
      console.error('Error deleting campaign:', error);
      alert('Failed to delete campaign');
    }
  };

  const handleCreateTemplate = async () => {
    if (!newTemplate.template_name || !newTemplate.title_template || !newTemplate.message_template) {
      alert('Please fill in all template fields');
      return;
    }

    try {
      const { error } = await supabase
        .from('notification_templates')
        .insert([newTemplate]);

      if (error) throw error;
      
      await loadTemplates();
      setShowCreateTemplate(false);
      setNewTemplate({
        template_name: '',
        title_template: '',
        message_template: '',
        notification_type: 'general',
        variables: {}
      });
      alert('Template created successfully!');
    } catch (error) {
      console.error('Error creating template:', error);
      alert('Failed to create template: ' + error.message);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'sent': return 'bg-green-100 text-green-800';
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTargetAudienceText = (audience) => {
    switch (audience) {
      case 'all': return 'All Users';
      case 'logged_in': return 'Logged-in Users';
      case 'specific_users': return 'Specific Users';
      default: return audience;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-6xl h-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <Bell className="h-6 w-6 text-coral-600 mr-3" />
            <h2 className="text-2xl font-bold text-gray-900">Push Notifications Manager</h2>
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
            onClick={() => setActiveTab('campaigns')}
            className={`px-6 py-3 font-medium ${
              activeTab === 'campaigns'
                ? 'text-coral-600 border-b-2 border-coral-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Send className="h-4 w-4 inline mr-2" />
            Campaigns
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-6 py-3 font-medium ${
              activeTab === 'templates'
                ? 'text-coral-600 border-b-2 border-coral-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Target className="h-4 w-4 inline mr-2" />
            Templates
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto h-full">
          {activeTab === 'campaigns' && (
            <div className="space-y-6">
              {/* Actions */}
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setShowCreateCampaign(true)}
                  className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                >
                  <Plus className="h-4 w-4 inline mr-2" />
                  Create Campaign
                </button>
                <div className="text-sm text-gray-500">
                  {campaigns.length} campaigns
                </div>
              </div>

              {/* Campaigns List */}
              <div className="space-y-3">
                {campaigns.map((campaign) => (
                  <div key={campaign.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-semibold text-gray-900">{campaign.title}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(campaign.status)}`}>
                            {campaign.status}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm mb-2">{campaign.message}</p>
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span className="flex items-center">
                            <Target className="h-3 w-3 mr-1" />
                            {getTargetAudienceText(campaign.target_audience)}
                          </span>
                          <span className="flex items-center">
                            <Bell className="h-3 w-3 mr-1" />
                            {campaign.notification_type}
                          </span>
                          {campaign.scheduled_at && (
                            <span className="flex items-center">
                              <Calendar className="h-3 w-3 mr-1" />
                              {formatDate(campaign.scheduled_at)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {campaign.status === 'draft' && (
                          <button
                            onClick={() => handleSendCampaign(campaign.id)}
                            className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                          >
                            <Send className="h-3 w-3 inline mr-1" />
                            Send
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteCampaign(campaign.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {campaigns.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Bell className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No campaigns yet</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="space-y-6">
              {/* Actions */}
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setShowCreateTemplate(true)}
                  className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                >
                  <Plus className="h-4 w-4 inline mr-2" />
                  Create Template
                </button>
                <div className="text-sm text-gray-500">
                  {templates.length} templates
                </div>
              </div>

              {/* Templates List */}
              <div className="space-y-3">
                {templates.map((template) => (
                  <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{template.template_name}</h3>
                        <p className="text-gray-600 text-sm mb-1">
                          <strong>Title:</strong> {template.title_template}
                        </p>
                        <p className="text-gray-600 text-sm">
                          <strong>Message:</strong> {template.message_template}
                        </p>
                        <div className="flex items-center space-x-4 text-xs text-gray-500 mt-2">
                          <span className="flex items-center">
                            <Bell className="h-3 w-3 mr-1" />
                            {template.notification_type}
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs ${template.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {template.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {templates.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Target className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No templates yet</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Create Campaign Modal */}
        {showCreateCampaign && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
            <div className="bg-white rounded-lg p-6 w-96 max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Campaign</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={newCampaign.title}
                    onChange={(e) => setNewCampaign({...newCampaign, title: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="Notification title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message
                  </label>
                  <textarea
                    value={newCampaign.message}
                    onChange={(e) => setNewCampaign({...newCampaign, message: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    rows="3"
                    placeholder="Notification message"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Target Audience
                  </label>
                  <select
                    value={newCampaign.target_audience}
                    onChange={(e) => setNewCampaign({...newCampaign, target_audience: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  >
                    <option value="all">All Users</option>
                    <option value="logged_in">Logged-in Users Only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Schedule (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={newCampaign.scheduled_at || ''}
                    onChange={(e) => setNewCampaign({...newCampaign, scheduled_at: e.target.value || null})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateCampaign(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateCampaign}
                  className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create Template Modal */}
        {showCreateTemplate && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
            <div className="bg-white rounded-lg p-6 w-96 max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Template</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Template Name
                  </label>
                  <input
                    type="text"
                    value={newTemplate.template_name}
                    onChange={(e) => setNewTemplate({...newTemplate, template_name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="e.g., hymn_of_day"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title Template
                  </label>
                  <input
                    type="text"
                    value={newTemplate.title_template}
                    onChange={(e) => setNewTemplate({...newTemplate, title_template: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="e.g., 🎵 Hymn of the Day"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message Template
                  </label>
                  <textarea
                    value={newTemplate.message_template}
                    onChange={(e) => setNewTemplate({...newTemplate, message_template: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    rows="3"
                    placeholder="e.g., Today's featured hymn: {hymn_title} (#{hymn_number})"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateTemplate(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateTemplate}
                  className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PushNotificationsManager;
