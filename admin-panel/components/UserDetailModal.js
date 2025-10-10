import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const UserDetailModal = ({ user, onClose, onUpdate }) => {
  const [loading, setLoading] = useState(true);
  const [userDetails, setUserDetails] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (user) {
      loadUserDetails();
    }
  }, [user]);

  const loadUserDetails = async () => {
    setLoading(true);
    try {
      // Fetch user profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      // Fetch user interactions (from user_hymn_interactions table)
      const { data: interactions } = await supabase
        .from('user_hymn_interactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Fetch favorites
      const { data: favorites } = await supabase
        .from('user_hymn_interactions')
        .select(`
          *,
          hymn:hymns(*)
        `)
        .eq('user_id', user.id)
        .eq('action_type', 'favorite')
        .order('created_at', { ascending: false })
        .limit(10);

      // Fetch audio plays
      const { data: audioPlays } = await supabase
        .from('user_hymn_interactions')
        .select(`
          *,
          hymn:hymns(*)
        `)
        .eq('user_id', user.id)
        .eq('action_type', 'play')
        .order('created_at', { ascending: false });

      // Fetch recent views
      const { data: recentViews } = await supabase
        .from('user_hymn_interactions')
        .select(`
          *,
          hymn:hymns(*)
        `)
        .eq('user_id', user.id)
        .eq('action_type', 'view')
        .order('created_at', { ascending: false })
        .limit(10);

      // Check family membership
      const { data: familyMembership } = await supabase
        .from('family_members')
        .select(`
          *,
          family:families(*)
        `)
        .eq('user_id', user.id)
        .single();

      // Calculate analytics
      const mostPlayedAudio = calculateMostPlayed(audioPlays);
      const totalInteractions = interactions?.length || 0;
      const totalFavorites = favorites?.length || 0;
      const totalAudioPlays = audioPlays?.length || 0;

      setUserDetails({
        profile,
        familyMembership,
      });

      setAnalytics({
        totalInteractions,
        totalFavorites,
        totalAudioPlays,
        mostPlayedAudio,
        favorites: favorites || [],
        recentViews: recentViews || [],
      });

    } catch (error) {
      console.error('Error loading user details:', error);
      alert('Failed to load user details');
    } finally {
      setLoading(false);
    }
  };

  const calculateMostPlayed = (audioPlays) => {
    if (!audioPlays || audioPlays.length === 0) return [];

    const hymnCounts = {};
    audioPlays.forEach(play => {
      if (play.hymn) {
        const hymnId = play.hymn_id;
        if (!hymnCounts[hymnId]) {
          hymnCounts[hymnId] = {
            hymn: play.hymn,
            count: 0
          };
        }
        hymnCounts[hymnId].count++;
      }
    });

    return Object.values(hymnCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const handleResetPassword = async () => {
    if (!confirm(`Reset password for ${user.email}?\n\nA password reset email will be sent to the user.`)) {
      return;
    }

    setResettingPassword(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/admin/user-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify({
          action: 'reset_password',
          email: user.email,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send password reset email');
      }

      alert('✅ Password reset email sent successfully!');
    } catch (error) {
      console.error('Error resetting password:', error);
      alert('❌ Failed to send password reset email: ' + error.message);
    } finally {
      setResettingPassword(false);
    }
  };

  const handleUpdateSubscription = async (newStatus) => {
    const currentStatus = userDetails?.profile?.subscription_status || 'individual';
    const isInFamily = !!userDetails?.familyMembership;
    
    // BLOCK: Same status (no change needed)
    if (currentStatus === newStatus) {
      alert(`User already has ${newStatus.toUpperCase()} status.\n\nNo change needed.`);
      return;
    }
    
    // BLOCK: Individual/Premium → Family (must use proper invitation flow)
    if ((currentStatus === 'individual' || currentStatus === 'premium') && newStatus === 'family') {
      alert(
        `❌ BLOCKED: Cannot change to family status directly!\n\n` +
        `Reason:\n` +
        `- User must join via family invitation\n` +
        `- Or create their own family in the mobile app\n` +
        `- Prevents orphaned family subscriptions\n\n` +
        `What you CAN do:\n` +
        `✅ Grant Premium (free VIP access)\n` +
        `✅ Remove from families (support)\n\n` +
        `What you CANNOT do:\n` +
        `❌ Create family status without actual family membership\n\n` +
        `Proper Flow:\n` +
        `1. User creates family in mobile app (becomes family admin)\n` +
        `2. Or user receives family invitation\n` +
        `3. System automatically sets subscription_status to 'family'\n` +
        `4. User is added to families and family_members tables\n\n` +
        `This ensures data consistency and prevents billing issues.`
      );
      return;
    }
    
    // Build warning message
    let warningMessage = `⚠️ SUBSCRIPTION CHANGE WARNING\n\n`;
    warningMessage += `Current: ${currentStatus.toUpperCase()}\n`;
    warningMessage += `New: ${newStatus.toUpperCase()}\n\n`;
    
    if (isInFamily && newStatus === 'individual') {
      warningMessage += `⚠️ User is currently in family: ${userDetails.familyMembership.family.name}\n\n`;
      warningMessage += `This will:\n`;
      warningMessage += `- Remove them from the family_members table\n`;
      warningMessage += `- They'll lose family premium access\n`;
      warningMessage += `- They'll need to subscribe individually via Google Play\n`;
      warningMessage += `- If they're family admin, consider who will take over\n\n`;
      warningMessage += `⚠️ IMPORTANT: Verify they want to leave the family first!\n\n`;
    }
    
    if (newStatus === 'premium') {
      warningMessage += `ℹ️ Granting FREE premium access\n\n`;
      warningMessage += `Use cases:\n`;
      warningMessage += `- VIP / Influencer\n`;
      warningMessage += `- Staff member\n`;
      warningMessage += `- Testing\n\n`;
    }
    
    warningMessage += `This action will be logged for audit.\n\n`;
    
    // Require admin to type reason
    const reason = prompt(`${warningMessage}Enter reason for this change (required):`);
    
    if (!reason || reason.trim() === '') {
      alert('❌ Subscription change cancelled. Reason is required.');
      return;
    }
    
    // Final confirmation
    if (!confirm(`Confirm subscription change?\n\nFrom: ${currentStatus}\nTo: ${newStatus}\nReason: ${reason}\n\nThis cannot be undone.`)) {
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/admin/user-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify({
          action: 'update_subscription',
          userId: user.id,
          newSubscription: newStatus,
          oldSubscription: currentStatus,
          reason: reason,
          adminEmail: session?.user?.email || 'unknown',
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update subscription');
      }

      alert(`✅ Subscription updated successfully!\n\nFrom: ${currentStatus}\nTo: ${newStatus}\n\nThis change has been logged.`);
      loadUserDetails();
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error updating subscription:', error);
      alert('❌ Failed to update subscription: ' + error.message);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!user) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header - Coral Red Gradient */}
        <div className="bg-gradient-to-r from-coral-500 to-coral-700 text-white p-6" style={{ background: 'linear-gradient(to right, #FF6B6B, #EE5A6F)' }}>
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold mb-2">
                {userDetails?.profile?.first_name} {userDetails?.profile?.last_name}
              </h2>
              <p className="text-coral-100" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>{user.email}</p>
              <div className="flex gap-2 mt-3">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  userDetails?.profile?.subscription_status === 'premium' ? 'bg-yellow-400 text-yellow-900' :
                  userDetails?.profile?.subscription_status === 'family' ? 'bg-purple-400 text-purple-900' :
                  'bg-white text-coral-700'
                }`} style={userDetails?.profile?.subscription_status === 'individual' ? { backgroundColor: 'white', color: '#EE5A6F' } : {}}>
                  {userDetails?.profile?.subscription_status || 'individual'}
                </span>
                {user.email_confirmed_at && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-400 text-green-900">
                    ✓ Verified
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {['overview', 'activity', 'family', 'admin'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab
                    ? 'text-coral-600 hover:text-coral-700'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
                style={activeTab === tab ? { borderBottomColor: '#FF6B6B', color: '#FF6B6B' } : {}}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 200px)' }}>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Stats Cards */}
                  <div className="grid grid-cols-4 gap-4">
                    <div className="p-4 rounded-lg" style={{ backgroundColor: '#FFE5E5' }}>
                      <p className="text-sm text-gray-600">Total Interactions</p>
                      <p className="text-2xl font-bold" style={{ color: '#FF6B6B' }}>{analytics?.totalInteractions}</p>
                    </div>
                    <div className="p-4 rounded-lg" style={{ backgroundColor: '#FFF0E5' }}>
                      <p className="text-sm text-gray-600">Favorites</p>
                      <p className="text-2xl font-bold" style={{ color: '#FF8C42' }}>{analytics?.totalFavorites}</p>
                    </div>
                    <div className="p-4 rounded-lg" style={{ backgroundColor: '#E5FFF0' }}>
                      <p className="text-sm text-gray-600">Audio Plays</p>
                      <p className="text-2xl font-bold" style={{ color: '#00B894' }}>{analytics?.totalAudioPlays}</p>
                    </div>
                    <div className="p-4 rounded-lg" style={{ backgroundColor: '#FFE5F5' }}>
                      <p className="text-sm text-gray-600">Member Since</p>
                      <p className="text-sm font-bold mt-2" style={{ color: '#EE5A6F' }}>
                        {formatDate(user.created_at).split(',')[0]}
                      </p>
                    </div>
                  </div>

                  {/* User Info */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="font-semibold mb-3">Account Information</h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="text-gray-600">User ID:</span>
                        <span className="ml-2 font-mono text-xs">{user.id.slice(0, 8)}...</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Email Confirmed:</span>
                        <span className="ml-2">{user.email_confirmed_at ? '✅ Yes' : '❌ No'}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Created:</span>
                        <span className="ml-2">{formatDate(user.created_at)}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Last Sign In:</span>
                        <span className="ml-2">{formatDate(user.last_sign_in_at)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Most Played Hymns */}
                  {analytics?.mostPlayedAudio && analytics.mostPlayedAudio.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-3">Most Played Audio Hymns</h3>
                      <div className="space-y-2">
                        {analytics.mostPlayedAudio.map((item, index) => (
                          <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl font-bold text-gray-300">#{index + 1}</span>
                              <div>
                                <p className="font-medium">{item.hymn.title}</p>
                                <p className="text-sm text-gray-600">{item.hymn.collection} #{item.hymn.number}</p>
                              </div>
                            </div>
                            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
                              {item.count} plays
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Activity Tab */}
              {activeTab === 'activity' && (
                <div className="space-y-6">
                  {/* Favorites */}
                  <div>
                    <h3 className="font-semibold mb-3">Favorite Hymns ({analytics?.favorites.length})</h3>
                    {analytics?.favorites.length > 0 ? (
                      <div className="space-y-2">
                        {analytics.favorites.map((fav, index) => (
                          <div key={index} className="flex items-center justify-between bg-yellow-50 p-3 rounded-lg">
                            <div>
                              <p className="font-medium">{fav.hymn.title}</p>
                              <p className="text-sm text-gray-600">{fav.hymn.collection} #{fav.hymn.number}</p>
                            </div>
                            <span className="text-xs text-gray-500">{formatDate(fav.interacted_at)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center py-6">No favorites yet</p>
                    )}
                  </div>

                  {/* Recent Views */}
                  <div>
                    <h3 className="font-semibold mb-3">Recent Activity</h3>
                    {analytics?.recentViews.length > 0 ? (
                      <div className="space-y-2">
                        {analytics.recentViews.map((view, index) => (
                          <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                            <div>
                              <p className="font-medium">{view.hymn.title}</p>
                              <p className="text-sm text-gray-600">{view.hymn.collection} #{view.hymn.number}</p>
                            </div>
                            <span className="text-xs text-gray-500">{formatDate(view.interacted_at)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center py-6">No recent activity</p>
                    )}
                  </div>
                </div>
              )}

              {/* Family Tab */}
              {activeTab === 'family' && (
                <div>
                  {userDetails?.familyMembership ? (
                    <div className="bg-purple-50 rounded-lg p-6">
                      <h3 className="font-semibold mb-4 text-purple-900">Family Plan Membership</h3>
                      <div className="space-y-3">
                        <div>
                          <span className="text-gray-600">Family Name:</span>
                          <span className="ml-2 font-semibold">{userDetails.familyMembership.family.name}</span>
                        </div>
                        <div>
                          <span className="text-gray-600">Role:</span>
                          <span className={`ml-2 font-semibold ${
                            userDetails.familyMembership.role === 'admin' ? 'text-yellow-600' : 'text-purple-600'
                          }`}>
                            {userDetails.familyMembership.role === 'admin' ? '👑 Admin' : '👤 Member'}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600">Joined Family:</span>
                          <span className="ml-2">{formatDate(userDetails.familyMembership.joined_at)}</span>
                        </div>
                        <div>
                          <span className="text-gray-600">Subscription:</span>
                          <span className="ml-2">{userDetails.familyMembership.family.subscription_status}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-gray-500 mb-2">👤 Individual Account</p>
                      <p className="text-sm text-gray-400">Not part of a family plan</p>
                    </div>
                  )}
                </div>
              )}

              {/* Admin Tab */}
              {activeTab === 'admin' && (
                <div className="space-y-4">
                  <h3 className="font-semibold mb-4">Admin Actions</h3>

                  {/* Reset Password */}
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h4 className="font-medium mb-2">Reset Password</h4>
                    <p className="text-sm text-gray-600 mb-3">Send a password reset email to the user.</p>
                    <button
                      onClick={handleResetPassword}
                      disabled={resettingPassword}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {resettingPassword ? 'Sending...' : '🔑 Send Password Reset Email'}
                    </button>
                  </div>

                  {/* Update Subscription */}
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h4 className="font-medium mb-2">Update Subscription</h4>
                    <p className="text-sm text-gray-600 mb-3">
                      Current Status: <strong className="text-blue-600 uppercase">{userDetails?.profile?.subscription_status || 'individual'}</strong>
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {/* Individual Button */}
                      <button
                        onClick={() => handleUpdateSubscription('individual')}
                        disabled={userDetails?.profile?.subscription_status === 'individual'}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                          userDetails?.profile?.subscription_status === 'individual'
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer'
                        }`}
                        title={userDetails?.profile?.subscription_status === 'individual' ? 'User already has individual status' : ''}
                      >
                        Individual {userDetails?.profile?.subscription_status === 'individual' && '✓'}
                      </button>
                      
                      {/* Family Button */}
                      <div className="relative group">
                        <button
                          onClick={() => handleUpdateSubscription('family')}
                          disabled={userDetails?.profile?.subscription_status !== 'family'}
                          className={`px-4 py-2 rounded-lg transition-colors ${
                            userDetails?.profile?.subscription_status === 'family'
                              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          }`}
                          title={userDetails?.profile?.subscription_status === 'family' ? 'User already has family status' : 'Cannot set family status directly - use family invitation flow'}
                        >
                          Family {userDetails?.profile?.subscription_status === 'family' ? '✓' : '🔒'}
                        </button>
                        {userDetails?.profile?.subscription_status !== 'family' && (
                          <div className="hidden group-hover:block absolute bottom-full left-0 mb-2 w-64 bg-gray-800 text-white text-xs rounded p-2 z-10">
                            ❌ Blocked: User must join via family invitation or create family in mobile app
                          </div>
                        )}
                      </div>
                      
                      {/* Premium Button */}
                      <button
                        onClick={() => handleUpdateSubscription('premium')}
                        disabled={userDetails?.profile?.subscription_status === 'premium'}
                        className={`px-4 py-2 rounded-lg transition-colors ${
                          userDetails?.profile?.subscription_status === 'premium'
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200 cursor-pointer'
                        }`}
                        title={userDetails?.profile?.subscription_status === 'premium' ? 'User already has premium status' : ''}
                      >
                        Premium {userDetails?.profile?.subscription_status === 'premium' && '✓'}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-3">
                      💡 <strong>Note:</strong> Family status can only be set via proper invitation flow to ensure data consistency.
                    </p>
                  </div>

                  {/* Danger Zone */}
                  <div className="border border-red-200 rounded-lg p-4 bg-red-50">
                    <h4 className="font-medium text-red-900 mb-2">⚠️ Danger Zone</h4>
                    <p className="text-sm text-red-700 mb-3">Irreversible actions - use with caution.</p>
                    <button
                      onClick={() => {
                        if (confirm(`Delete user ${user.email}?\n\nThis action CANNOT be undone!`)) {
                          alert('User deletion not implemented yet. Please use Supabase dashboard.');
                        }
                      }}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                    >
                      🗑️ Delete User Account
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex justify-end border-t border-gray-200">
          <button
            onClick={onClose}
            className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserDetailModal;

