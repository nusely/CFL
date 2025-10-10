import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabase';
import { Upload, Database, Users, Music, Home, Settings, BarChart3, FileText, Plus, Search, Bell, Edit, Trash2, Filter, Eye, UserCheck, CheckCircle, Heart, Activity, Globe, BookOpen, Volume2, LogOut, Play, Pause, Download, TrendingUp, Book, Tag, Star, Calendar, X, ChevronLeft, ChevronRight } from 'lucide-react';
import AudioUploader from '../components/AudioUploader';
import Head from 'next/head';
import AddHymnModal from '../components/AddHymnModal';
import BulkUploadModal from '../components/BulkUploadModal';
import HymnEditor from '../components/HymnEditor';
import CollectionsManager from '../components/CollectionsManager';
import ThemesManager from '../components/ThemesManager';
import HymnScheduler from '../components/HymnScheduler';
import PushNotificationsManager from '../components/PushNotificationsManager';
import { AuthService } from '../lib/authService';
import UserDetailModal from '../components/UserDetailModal';

// Helper function to get action color
const getActionColor = (action) => {
  switch (action) {
    case 'login':
      return 'bg-green-100 text-green-800';
    case 'logout':
      return 'bg-red-100 text-red-800';
    case 'create_admin':
    case 'create_moderator':
      return 'bg-blue-100 text-blue-800';
    case 'delete_moderator':
      return 'bg-red-100 text-red-800';
    case 'change_password':
      return 'bg-yellow-100 text-yellow-800';
    case 'update_profile':
      return 'bg-purple-100 text-purple-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export default function AdminPanel() {
  const router = useRouter();
  const [hymns, setHymns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [showAddHymnModal, setShowAddHymnModal] = useState(false);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [showHymnEditor, setShowHymnEditor] = useState(false);
  const [editingHymn, setEditingHymn] = useState(null);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editProfileName, setEditProfileName] = useState('');
  const [editProfileEmail, setEditProfileEmail] = useState('');
  const [showCollectionsManager, setShowCollectionsManager] = useState(false);
  const [showThemesManager, setShowThemesManager] = useState(false);
  const [showHymnScheduler, setShowHymnScheduler] = useState(false);
  const [showPushNotifications, setShowPushNotifications] = useState(false);
  const [dbThemes, setDbThemes] = useState([]);
  const [hymnOfTheDay, setHymnOfTheDay] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [stats, setStats] = useState({
    totalHymns: 0,
    totalUsers: 0,
    totalFavorites: 0,
    collections: {},
    hymnsWithAudio: 0,
    hymnsWithoutAudio: 0,
    audioPercentage: 0,
    totalAudioFiles: 0  // New: track individual audio files
  });
  const [currentUser, setCurrentUser] = useState(null);

  // Hymns page state
  const [hymnsPage, setHymnsPage] = useState(1);
  const [hymnsPerPage] = useState(50);
  const [hymnsSearch, setHymnsSearch] = useState('');
  const [hymnsFilter, setHymnsFilter] = useState('all');
  const [hymnsSort, setHymnsSort] = useState('number');
  const [audioFilter, setAudioFilter] = useState('all'); // all, with-audio, without-audio
  const [filteredHymns, setFilteredHymns] = useState([]);
  const [activeCollection, setActiveCollection] = useState('LIS');

  // Users page state
  const [moderators, setModerators] = useState([]);
  const [showAddModeratorModal, setShowAddModeratorModal] = useState(false);
  const [newModeratorEmail, setNewModeratorEmail] = useState('');
  const [newModeratorPassword, setNewModeratorPassword] = useState('');
  const [newModeratorName, setNewModeratorName] = useState('');
  const [newUserRole, setNewUserRole] = useState('moderator');
  const [usersPage, setUsersPage] = useState(1);
  const [usersPerPage] = useState(10);
  const [selectedUserForDetail, setSelectedUserForDetail] = useState(null);
  const [showUserDetailModal, setShowUserDetailModal] = useState(false);
  const [usersSearchQuery, setUsersSearchQuery] = useState('');
  const [usersSubscriptionFilter, setUsersSubscriptionFilter] = useState('all');
  const [usersSortBy, setUsersSortBy] = useState('created_at');

  // Password change state
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Activity logs state
  const [activityLogs, setActivityLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  // Audio upload state
  const [showAudioUploadModal, setShowAudioUploadModal] = useState(false);
  const [selectedHymnForAudio, setSelectedHymnForAudio] = useState(null);
  const [hymnAudioFiles, setHymnAudioFiles] = useState([]);
  const [hymnSearchQuery, setHymnSearchQuery] = useState('');
  
  // Analytics state
  const [comprehensiveStats, setComprehensiveStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    newUsersToday: 0,
    totalPlays: 0,
    totalDownloads: 0,
    audioPlayRate: 0,
    downloadRate: 0
  });
  const [mostPlayedHymns, setMostPlayedHymns] = useState([]);
  const [mostActiveUsers, setMostActiveUsers] = useState([]);
  const [dailyActivity, setDailyActivity] = useState([]);
  const [recentAudioUploads, setRecentAudioUploads] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Helper function for time formatting
  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} days ago`;
    
    const diffInWeeks = Math.floor(diffInDays / 7);
    return `${diffInWeeks} weeks ago`;
  };

  // Audio player state
  const [currentlyPlaying, setCurrentlyPlaying] = useState(null);
  const [audioRef, setAudioRef] = useState(null);

  // Check authentication
  useEffect(() => {
    const session = localStorage.getItem('cfl_admin_session');
    if (!session) {
      router.push('/login');
    } else {
      setCurrentUser(JSON.parse(session));
    }
  }, [router]);

  const loadModerators = async () => {
    try {
      const result = await AuthService.getAllUsers();
      if (result.success) {
        setModerators(result.users);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  // Load themes from database
  const loadThemes = async () => {
    try {
      const { data, error } = await supabase
        .from('themes')
        .select('*')
        .eq('is_active', true)
        .order('order_index', { ascending: true });

      if (error) {
        console.error('❌ Error loading themes:', error);
        // If table doesn't exist, just continue without themes
        return;
      }

      console.log('✅ Loaded themes from database:', data?.length || 0, 'themes');
      setDbThemes(data || []);
    } catch (error) {
      console.error('❌ Failed to load themes:', error);
    }
  };

  // Load hymn of the day
  const loadHymnOfTheDay = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data: scheduledHymn, error } = await supabase
        .from('hymn_schedule')
        .select(`
          hymn_id,
          scheduled_date,
          hymns (*)
        `)
        .eq('scheduled_date', today)
        .maybeSingle();
      
      if (error) {
        console.error('❌ Error loading hymn of the day:', error);
        return;
      }
      
      if (scheduledHymn && scheduledHymn.hymns) {
        setHymnOfTheDay(scheduledHymn.hymns);
        console.log(`✅ Loaded hymn of the day:`, scheduledHymn.hymns.title);
      } else {
        setHymnOfTheDay(null);
        console.log('ℹ️ No hymn of the day scheduled for today');
      }
    } catch (error) {
      console.error('❌ Error loading hymn of the day:', error);
    }
  };

  // Load audio files for a specific hymn
  const loadAudioFilesForHymn = async (hymnId) => {
    if (!hymnId) {
      setHymnAudioFiles([]);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('hymn_audio_files')
        .select('*')
        .eq('hymn_id', hymnId)
        .eq('is_active', true)
        .order('audio_order', { ascending: true });

      if (error) {
        console.error('❌ Error loading audio files:', error);
        setHymnAudioFiles([]);
        return;
      }

      console.log(`✅ Loaded ${data?.length || 0} audio files for hymn ${hymnId}`);
      setHymnAudioFiles(data || []);
    } catch (error) {
      console.error('❌ Error loading audio files:', error);
      setHymnAudioFiles([]);
    }
  };

  useEffect(() => {
    loadData();
    loadThemes(); // Load themes from database
    loadHymnOfTheDay(); // Load hymn of the day
    initializeDarkMode(); // Initialize dark mode
    
    // Load moderators from database
    if (currentUser?.role === 'admin') {
      loadModerators();
    }
  }, [currentUser]);

  const initializeDarkMode = () => {
    // Check for saved dark mode preference
    const savedTheme = localStorage.getItem('cfl_admin_theme');
    const prefersDark = savedTheme === 'dark' || 
                       (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    setIsDarkMode(prefersDark);
    document.documentElement.classList.toggle('dark', prefersDark);
  };

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    document.documentElement.classList.toggle('dark', newMode);
    localStorage.setItem('cfl_admin_theme', newMode ? 'dark' : 'light');
  };

  // Load activity logs when activity page is active
  useEffect(() => {
    const loadLogs = async () => {
      if (activeMenu === 'activity' && currentUser?.role === 'admin') {
        setLoadingLogs(true);
        try {
          const result = await AuthService.getActivityLogs(100);
          if (result.success) {
            setActivityLogs(result.logs);
          }
        } catch (error) {
          console.error('Error loading activity logs:', error);
        } finally {
          setLoadingLogs(false);
        }
      }
    };
    loadLogs();
  }, [activeMenu, currentUser]);

  // Load analytics data when analytics page OR audio page is active
  useEffect(() => {
    const loadAnalyticsData = async () => {
      if ((activeMenu === 'analytics' || activeMenu === 'audio') && currentUser?.role === 'admin') {
        try {
          setAnalyticsLoading(true);
          
          // Load comprehensive stats using existing app tables
          const [
            { count: totalUsers },
            { data: playsData },
            { data: downloadsData },
            { data: activeUsersData }
          ] = await Promise.all([
            supabase.from('users').select('*', { count: 'exact', head: true }),
            supabase.from('user_hymn_interactions').select('*').eq('action_type', 'play'),
            supabase.from('user_hymn_interactions').select('*').eq('action_type', 'download'),
            supabase.from('user_hymn_interactions').select('user_id').gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
          ]);

          const activeUsers = new Set(activeUsersData?.map(activity => activity.user_id) || []).size;
          const newUsersToday = activeUsersData?.filter(activity => 
            new Date(activity.created_at).toDateString() === new Date().toDateString()
          ).length || 0;

          const totalPlays = playsData?.length || 0;
          const totalDownloads = downloadsData?.length || 0;

          setComprehensiveStats({
            totalUsers: totalUsers || 0,
            activeUsers,
            newUsersToday,
            totalPlays,
            totalDownloads,
            audioPlayRate: totalPlays > 0 ? ((totalPlays / (totalUsers || 1)) * 100).toFixed(1) : 0,
            downloadRate: totalPlays > 0 ? ((totalDownloads / totalPlays) * 100).toFixed(1) : 0
          });

          // Load most played hymns using user_hymn_interactions
          const { data: allHymnInteractions, error: hymnsError } = await supabase
            .from('user_hymn_interactions')
            .select(`
              hymn_id,
              action_type,
              hymns (
                title,
                collection,
                number
              )
            `)
            .in('action_type', ['play', 'download'])
            .limit(100); // Get more to account for grouping

          if (hymnsError) {
            console.error('❌ Could not load hymn interactions:', hymnsError);
            // Show empty state instead of fake data
            setMostPlayedHymns([{
              title: 'No data yet',
              collection: 'N/A',
              number: 'N/A',
              plays: 0,
              downloads: 0,
              note: 'Start using the app to see analytics'
            }]);
          } else if (!allHymnInteractions || allHymnInteractions.length === 0) {
            console.log('ℹ️ No hymn interactions found yet');
            setMostPlayedHymns([{
              title: 'No hymns played yet',
              collection: 'N/A',
              number: 'N/A',
              plays: 0,
              downloads: 0,
              note: 'Users haven\'t played any hymns yet'
            }]);
          } else {
            // Group by hymn_id and count plays & downloads
            const hymnStats = {};
            allHymnInteractions?.forEach(item => {
              if (!hymnStats[item.hymn_id]) {
                hymnStats[item.hymn_id] = {
                  title: item.hymns?.title || 'Unknown',
                  collection: item.hymns?.collection || 'Unknown',
                  number: item.hymns?.number || 'N/A',
                  plays: 0,
                  downloads: 0
                };
              }
              
              if (item.action_type === 'play') {
                hymnStats[item.hymn_id].plays++;
              } else if (item.action_type === 'download') {
                hymnStats[item.hymn_id].downloads++;
              }
            });

            // Convert to array, sort by plays, and take top 5
            const topHymns = Object.values(hymnStats)
              .sort((a, b) => b.plays - a.plays)
              .slice(0, 5);
            
            console.log(`✅ Loaded ${topHymns.length} most played hymns`);
            setMostPlayedHymns(topHymns.length > 0 ? topHymns : [{
              title: 'No data available',
              collection: 'N/A',
              number: 'N/A',
              plays: 0,
              downloads: 0
            }]);
          }

          // Load most active users using user_hymn_interactions
          const { data: activeUsersList, error: usersError } = await supabase
            .from('user_hymn_interactions')
            .select(`
              user_id,
              action_type,
              created_at,
              users (
                email,
                created_at
              )
            `)
            .limit(500); // Get more to account for grouping

          if (usersError) {
            console.error('❌ Could not load user activity:', usersError);
            setMostActiveUsers([{
              email: 'Error loading data',
              plays: 0,
              downloads: 0,
              lastActive: 'N/A'
            }]);
          } else if (!activeUsersList || activeUsersList.length === 0) {
            console.log('ℹ️ No user interactions found yet');
            setMostActiveUsers([{
              email: 'No activity yet',
              plays: 0,
              downloads: 0,
              lastActive: 'N/A'
            }]);
          } else {
            console.log(`✅ Loaded ${activeUsersList.length} user interactions`);

            // Group by user_id and count activities
            const userActivity = {};
            activeUsersList?.forEach(item => {
              if (!userActivity[item.user_id]) {
                userActivity[item.user_id] = {
                  email: item.users?.email || 'Unknown',
                  plays: 0,
                  downloads: 0,
                  lastActive: item.created_at
                };
              }
              
              if (item.action_type === 'play') {
                userActivity[item.user_id].plays++;
              } else if (item.action_type === 'download') {
                userActivity[item.user_id].downloads++;
              }
              
              // Update last active time
              if (new Date(item.created_at) > new Date(userActivity[item.user_id].lastActive)) {
                userActivity[item.user_id].lastActive = item.created_at;
              }
            });

            // Convert to array, format last active, sort by plays, and take top 5
            const topUsers = Object.values(userActivity)
              .map(user => ({
                ...user,
                lastActive: formatTimeAgo(user.lastActive)
              }))
              .sort((a, b) => b.plays - a.plays)
              .slice(0, 5);
            
            setMostActiveUsers(topUsers);
          }

          // Load daily activity using user_hymn_interactions (with user_id for counting unique users)
          const { data: activityData, error: activityError } = await supabase
            .from('user_hymn_interactions')
            .select('created_at, action_type, user_id')
            .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
            .order('created_at', { ascending: true });

          if (activityError) {
            console.error('❌ Could not load daily activity:', activityError);
            setDailyActivity([]);
          } else {
            console.log(`✅ Loaded ${activityData?.length || 0} activity records for daily stats`);
            
            // Group by date
            const dailyStats = {};
            activityData?.forEach(activity => {
              const date = new Date(activity.created_at).toISOString().split('T')[0];
              if (!dailyStats[date]) {
                dailyStats[date] = { date, plays: 0, downloads: 0, users: new Set() };
              }
              
              if (activity.action_type === 'play') {
                dailyStats[date].plays++;
              } else if (activity.action_type === 'download') {
                dailyStats[date].downloads++;
              }
              
              // Count unique users per day
              if (activity.user_id) {
                dailyStats[date].users.add(activity.user_id);
              }
            });

            setDailyActivity(Object.values(dailyStats).map(day => ({
              date: day.date,
              plays: day.plays,
              downloads: day.downloads,
              users: day.users.size // Convert Set to count
            })));
          }

          // Load recent audio uploads from hymn_audio_files table
          const { data: recentUploads, error: uploadsError } = await supabase
            .from('hymn_audio_files')
            .select(`
              id,
              audio_type,
              audio_label,
              created_at,
              hymns (
                title,
                collection,
                number
              )
            `)
            .order('created_at', { ascending: false })
            .limit(5);

          if (uploadsError) {
            console.error('❌ Could not load recent uploads:', uploadsError);
            setRecentAudioUploads([]);
          } else {
            console.log(`✅ Loaded ${recentUploads?.length || 0} recent audio uploads`);
            setRecentAudioUploads(recentUploads || []);
          }

        } catch (error) {
          console.error('Error loading analytics data:', error);
        } finally {
          setAnalyticsLoading(false);
        }
      }
    };

    loadAnalyticsData();
  }, [activeMenu, currentUser]);

  // Filter and sort hymns
  useEffect(() => {
    let filtered = [...hymns];

    // Collection tab filter
    if (activeCollection) {
      if (activeCollection === 'OTHER') {
        filtered = filtered.filter(hymn => hymn.collection === 'OTHERS');
      } else {
        filtered = filtered.filter(hymn => hymn.collection === activeCollection);
      }
    }

    // Search filter
    if (hymnsSearch) {
      const searchTerm = hymnsSearch.toLowerCase();
      filtered = filtered.filter(hymn => 
        hymn.title?.toLowerCase().includes(searchTerm) ||
        hymn.number?.toString().includes(searchTerm) ||
        hymn.composer?.toLowerCase().includes(searchTerm) ||
        hymn.author?.toLowerCase().includes(searchTerm) ||
        hymn.themes?.some(theme => theme.toLowerCase().includes(searchTerm))
      );
    }

    // Additional collection filter (for dropdown)
    if (hymnsFilter !== 'all') {
      filtered = filtered.filter(hymn => hymn.collection === hymnsFilter);
    }

    // Filter by audio
    if (audioFilter === 'with-audio') {
      filtered = filtered.filter(hymn => hymn.hasAudio);
    } else if (audioFilter === 'without-audio') {
      filtered = filtered.filter(hymn => !hymn.hasAudio);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (hymnsSort) {
        case 'title':
          return (a.title || '').localeCompare(b.title || '');
        case 'composer':
          return (a.composer || '').localeCompare(b.composer || '');
        case 'collection':
          return (a.collection || '').localeCompare(b.collection || '');
        case 'number':
        default:
          return parseInt(a.number || 0) - parseInt(b.number || 0);
      }
    });

    setFilteredHymns(filtered);
    setHymnsPage(1); // Reset to first page when filters change
  }, [hymns, hymnsSearch, hymnsFilter, hymnsSort, audioFilter, activeCollection]);

  const loadData = async () => {
    try {
      setLoading(true);
      console.log('Starting to load data...');
      
      // Load hymns
      const { data: hymnsData, error: hymnsError } = await supabase
        .from('hymns')
        .select('*')
        .order('collection', { ascending: true })
        .order('number', { ascending: true });

      console.log('Hymns data loaded:', hymnsData?.length || 0, 'hymns');
      if (hymnsError) {
        console.error('Hymns error:', hymnsError);
        throw hymnsError;
      }

      // Normalize data: convert snake_case to camelCase for consistency
      const normalizedHymns = hymnsData?.map(hymn => ({
        ...hymn,
        hasAudio: hymn.has_audio || false,
        audioFile: hymn.audio_file || null,
        audioUrl: hymn.audio_url || null,
      })) || [];

      // Load stats
      const { count: usersCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      const { count: favoritesCount } = await supabase
        .from('user_favorites')
        .select('*', { count: 'exact', head: true });

      // Calculate collections and audio stats
      const collections = {};
      let hymnsWithAudio = 0;
      
      normalizedHymns.forEach(hymn => {
        collections[hymn.collection] = (collections[hymn.collection] || 0) + 1;
      });

      // Calculate audio statistics from hymn_audio_files table
      let totalAudioFiles = 0;
      let uniqueHymnsWithAudio = new Set();
      
      try {
        // Get all active audio files with their hymn IDs
        const { data: audioFiles, error: audioError } = await supabase
          .from('hymn_audio_files')
          .select('hymn_id')
          .eq('is_active', true);
        
        if (audioError) throw audioError;
        
        if (audioFiles && audioFiles.length > 0) {
          totalAudioFiles = audioFiles.length;
          // Count unique hymn IDs that have audio
          audioFiles.forEach(file => {
            if (file.hymn_id) {
              uniqueHymnsWithAudio.add(file.hymn_id);
            }
          });
          hymnsWithAudio = uniqueHymnsWithAudio.size;
          console.log(`📊 Total audio files: ${totalAudioFiles}`);
          console.log(`📊 Unique hymns with audio: ${hymnsWithAudio} out of ${normalizedHymns.length}`);
        }
      } catch (error) {
        console.warn('⚠️ Could not fetch audio files:', error);
      }

      const hymnsWithoutAudio = normalizedHymns.length - hymnsWithAudio;
      const audioPercentage = normalizedHymns.length > 0 
        ? ((hymnsWithAudio / normalizedHymns.length) * 100).toFixed(1)
        : 0;

      setHymns(normalizedHymns);
      setStats({
        totalHymns: normalizedHymns.length || 0,
        totalUsers: usersCount || 0,
        totalFavorites: favoritesCount || 0,
        collections,
        hymnsWithAudio,
        hymnsWithoutAudio,
        audioPercentage,
        totalAudioFiles
      });
    } catch (error) {
      console.error('Error loading data:', error);
      // Set some default data so the page can still render
      setHymns([]);
      setStats({
        totalHymns: 0,
        totalUsers: 0,
        totalFavorites: 0,
        collections: {}
      });
    } finally {
      setLoading(false);
    }
  };

  const saveHymn = async (hymnData) => {
    try {
      const { data, error } = await supabase
        .from('hymns')
        .insert([hymnData])
        .select();

      if (error) throw error;
      
      setHymns(prev => [...prev, data[0]]);
      setShowAddHymnModal(false);
      return { success: true };
    } catch (error) {
      console.error('Error saving hymn:', error);
      return { success: false, error: error.message };
    }
  };

  const updateHymn = async (hymnData) => {
    try {
      // Debug: Log the incoming hymn data
      console.log('🎵 Updating hymn with data:', {
        hasChorus: hymnData.hasChorus,
        chorus: hymnData.chorus,
        chorusText: hymnData.chorus?.text
      });

      // Map the fields to database schema (including all hymn fields)
      const updateData = {
        title: hymnData.title,
        number: hymnData.number,
        collection: hymnData.collection,
        author: hymnData.author || null,
        composer: hymnData.composer || null,
        key: hymnData.key || null,
        meter: hymnData.meter || null,
        scripture: hymnData.scripture || null,
        language: hymnData.language || 'English',
        year: hymnData.year ? parseInt(hymnData.year) : null,
        themes: hymnData.themes || [],
        verses: hymnData.verses || [],
        chorus: hymnData.hasChorus ? hymnData.chorus : null,
        has_chorus: hymnData.hasChorus || false,
        has_audio: hymnData.hasAudio || false,
        audio_file: hymnData.audioFile || null,
        audio_url: hymnData.audioUrl || null,
        featured: hymnData.featured || false,
        updated_at: new Date().toISOString()
      };

      // Debug: Log the update data being sent to database
      console.log('🎵 Database update data:', {
        has_chorus: updateData.has_chorus,
        chorus: updateData.chorus,
        featured: updateData.featured,
        chorusText: updateData.chorus?.text,
        author: updateData.author,
        composer: updateData.composer,
        key: updateData.key,
        meter: updateData.meter,
        scripture: updateData.scripture,
        language: updateData.language,
        year: updateData.year,
        fullUpdateData: updateData
      });

      const { data, error } = await supabase
        .from('hymns')
        .update(updateData)
        .eq('id', editingHymn.id)
        .select();

      if (error) {
        console.error('🎵 Database update error:', error);
        throw error;
      }
      
      // Debug: Log the returned data from database
      console.log('🎵 Database returned data:', {
        has_chorus: data[0]?.has_chorus,
        chorus: data[0]?.chorus,
        chorusText: data[0]?.chorus?.text,
        author: data[0]?.author,
        composer: data[0]?.composer,
        key: data[0]?.key,
        meter: data[0]?.meter,
        scripture: data[0]?.scripture,
        language: data[0]?.language,
        year: data[0]?.year,
        fullReturnedData: data[0]
      });
      
      setHymns(prev => prev.map(h => h.id === editingHymn.id ? data[0] : h));
      setShowHymnEditor(false);
      setEditingHymn(null);
      return { success: true };
    } catch (error) {
      console.error('Error updating hymn:', error);
      return { success: false, error: error.message };
    }
  };

  const deleteHymn = async (hymnId) => {
    try {
      const { error } = await supabase
        .from('hymns')
        .delete()
        .eq('id', hymnId);

      if (error) throw error;
      
      setHymns(prev => prev.filter(h => h.id !== hymnId));
      return { success: true };
    } catch (error) {
      console.error('Error deleting hymn:', error);
      return { success: false, error: error.message };
    }
  };

  const uploadHymns = async (hymnsData) => {
    try {
      // Transform camelCase to snake_case for database
      const transformedHymns = hymnsData.map(hymn => ({
        id: parseInt(hymn.id), // Use integer ID from JSON
        title: hymn.title,
        number: hymn.number.toString(),
        collection: hymn.collection,
        language: hymn.language || 'English',
        author: hymn.author || null,
        composer: hymn.composer || null,
        key: hymn.key || null,
        meter: hymn.meter || null,
        scripture: hymn.scripture || null,
        year: hymn.year ? parseInt(hymn.year) : null,
        themes: hymn.themes || [],
        verses: hymn.verses || [],
        chorus: hymn.chorus || null,
        has_chorus: hymn.hasChorus || false,
        has_audio: hymn.hasAudio || false,
        audio_file: hymn.audioFile || null,
        audio_url: hymn.audioUrl || null,
      }));

      const { data, error } = await supabase
        .from('hymns')
        .insert(transformedHymns)
        .select();

      if (error) {
        // Check for duplicate key error
        if (error.code === '23505') {
          throw new Error('Duplicate hymn number in collection. A hymn with this number already exists.');
        }
        throw error;
      }
      
      // Reload all data to ensure stats are recalculated
      await loadData();
      
      setShowBulkUploadModal(false);
      alert(`Successfully uploaded ${data.length} hymn(s)!`);
      return { success: true };
    } catch (error) {
      console.error('Error uploading hymns:', error);
      alert(`Upload failed: ${error.message}`);
      return { success: false, error: error.message };
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('cfl_admin_session');
    router.push('/login');
  };

  // Audio player functions
  const playAudio = (hymn) => {
    if (currentlyPlaying === hymn.id) {
      // Pause if already playing
      if (audioRef) {
        audioRef.pause();
        setCurrentlyPlaying(null);
      }
    } else {
      // Stop previous audio if any
      if (audioRef) {
        audioRef.pause();
      }
      
      // Create new audio instance
      const audio = new Audio(hymn.audioUrl || hymn.audio_url);
      audio.play();
      
      audio.onended = () => {
        setCurrentlyPlaying(null);
      };
      
      audio.onerror = () => {
        alert(`Failed to load audio for ${hymn.title}. Please check the audio URL.`);
        setCurrentlyPlaying(null);
      };
      
      setAudioRef(audio);
      setCurrentlyPlaying(hymn.id);
    }
  };

  const stopAudio = () => {
    if (audioRef) {
      audioRef.pause();
      setCurrentlyPlaying(null);
    }
  };

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef) {
        audioRef.pause();
      }
    };
  }, [audioRef]);

  const handleAddModerator = async () => {
    if (!newModeratorEmail || !newModeratorPassword || !newModeratorName) {
      alert('Please fill in all fields');
      return;
    }

    if (newModeratorPassword.length < 8) {
      alert('Password must be at least 8 characters');
      return;
    }

    try {
      const result = await AuthService.createUser(
        newModeratorName,
        newModeratorEmail,
        newModeratorPassword,
        newUserRole,
        currentUser?.id
      );

      if (result.success) {
        // Refresh users list
        await loadModerators();
        
        setShowAddModeratorModal(false);
        setNewModeratorEmail('');
        setNewModeratorPassword('');
        setNewModeratorName('');
        setNewUserRole('moderator');
        alert(`${newUserRole === 'admin' ? 'Admin' : 'Moderator'} added successfully! Default credentials:\nEmail: ${newModeratorEmail}\nPassword: ${newModeratorPassword}\n\nThey will be required to change their password on first login.`);
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error creating user:', error);
      alert('Failed to create user');
    }
  };

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      alert('Please fill in all fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      alert('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      alert('New password must be at least 8 characters');
      return;
    }

    try {
      const result = await AuthService.changePassword(
        currentUser.id,
        currentPassword,
        newPassword
      );

      if (result.success) {
        // Update session
        const updatedSession = { ...currentUser, passwordChangeRequired: false };
        localStorage.setItem('cfl_admin_session', JSON.stringify(updatedSession));
        setCurrentUser(updatedSession);

        alert('Password changed successfully!');
        setShowPasswordChange(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error changing password:', error);
      alert('Failed to change password');
    }
  };

  const handleEditProfile = async () => {
    try {
      const result = await AuthService.updateUser(
        currentUser.id,
        {
          name: editProfileName,
          email: editProfileEmail
        },
        currentUser.id
      );

      if (result.success) {
        // Update localStorage with new user data
        const updatedSession = { ...currentUser, ...result.user };
        localStorage.setItem('cfl_admin_session', JSON.stringify(updatedSession));
        
        setCurrentUser(result.user);
        setShowEditProfileModal(false);
        alert('Profile updated successfully!');
      } else {
        alert('Failed to update profile: ' + result.error);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile');
    }
  };

  // Export hymns by collection
  const exportHymnsByCollection = (collectionName) => {
    const filteredHymns = hymns.filter(h => h.collection === collectionName);
    
    if (filteredHymns.length === 0) {
      alert(`No hymns found in ${collectionName} collection`);
      return;
    }

    const exportData = {
      collection: collectionName,
      exportDate: new Date().toISOString(),
      totalHymns: filteredHymns.length,
      hymns: filteredHymns.map(hymn => ({
        id: hymn.id,
        number: hymn.number,
        title: hymn.title,
        collection: hymn.collection,
        verses: hymn.verses,
        chorus: hymn.chorus,
        hasAudio: hymn.hasAudio,
        audioUrl: hymn.audioUrl
      }))
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${collectionName}_hymns_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    alert(`Successfully exported ${filteredHymns.length} hymns from ${collectionName} collection`);
  };

  const openEditProfileModal = () => {
    setEditProfileName(currentUser?.name || '');
    setEditProfileEmail(currentUser?.email || '');
    setShowEditProfileModal(true);
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, allowedRoles: ['admin', 'moderator'] },
    { id: 'hymns', label: 'Hymns', icon: Music, allowedRoles: ['admin', 'moderator'] },
    { id: 'audio', label: 'Audios', icon: Volume2, allowedRoles: ['admin', 'moderator'] },
    { id: 'users', label: 'Users', icon: Users, allowedRoles: ['admin'] },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, allowedRoles: ['admin'] },
    { id: 'activity', label: 'Activity Logs', icon: Activity, allowedRoles: ['admin'] },
    { id: 'admin', label: 'Profile', icon: Settings, allowedRoles: ['admin', 'moderator'] },
    { id: 'settings', label: 'Settings', icon: Settings, allowedRoles: ['admin'] },
  ].filter(item => !currentUser || item.allowedRoles.includes(currentUser.role));

  const renderPageContent = () => {
    switch (activeMenu) {
      case 'hymns':
        return renderHymnsPage();
      case 'audio':
        return renderAudioPage();
      case 'users':
        return renderUsersPage();
      case 'analytics':
        return renderAnalyticsPage();
      case 'activity':
        return renderActivityLogsPage();
      case 'admin':
        return renderAdminPage();
      case 'settings':
        return renderSettingsPage();
      default:
        return renderDashboardContent();
    }
  };

  const renderDashboardContent = () => (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className={`text-3xl font-bold mb-2 transition-colors duration-200 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Welcome to CFL Hymnal Admin</h1>
        <p className={`transition-colors duration-200 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Manage your hymn collection, users, and analytics from this dashboard.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-all duration-200 ${isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Hymns</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalHymns}</p>
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Across 3 collections</p>
            </div>
            <div className={`p-3 rounded-full ${isDarkMode ? 'bg-coral-900' : 'bg-coral-50'}`}>
              <Database className="h-8 w-8 text-coral-600" />
            </div>
          </div>
        </div>
        
        <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-all duration-200 ${isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Users</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalUsers}</p>
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Registered app users</p>
            </div>
            <div className={`p-3 rounded-full ${isDarkMode ? 'bg-green-900' : 'bg-green-50'}`}>
              <Users className="h-8 w-8 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-all duration-200 ${isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Favorites</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalFavorites}</p>
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>User favorites</p>
            </div>
            <div className={`p-3 rounded-full ${isDarkMode ? 'bg-red-900' : 'bg-red-50'}`}>
              <Heart className="h-8 w-8 text-red-600" />
            </div>
          </div>
        </div>
        
        <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-all duration-200 ${isDarkMode ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Collections</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{Object.keys(stats.collections).length}</p>
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Active collections</p>
            </div>
            <div className={`p-3 rounded-full ${isDarkMode ? 'bg-purple-900' : 'bg-purple-50'}`}>
              <Music className="h-8 w-8 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Featured Hymns & Hymn of the Day */}
      <div className={`rounded-lg shadow mb-8 transition-colors duration-200 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className={`px-4 sm:px-6 py-4 border-b transition-colors duration-200 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center">
              <Star className="h-5 w-5 text-yellow-500 mr-2" />
              <h3 className={`text-lg font-medium transition-colors duration-200 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Featured Hymns & Hymn of the Day</h3>
            </div>
            <span className={`text-sm transition-colors duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              {hymns.filter(h => h.featured).length} featured {hymnOfTheDay && '+ 1 scheduled'}
            </span>
          </div>
          <p className={`text-sm mt-1 transition-colors duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Highlighted hymns and today's scheduled hymn</p>
        </div>
        <div className="p-4 sm:p-6">
          {/* Side-by-side layout for Hymn of the Day and Featured Hymns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Hymn of the Day */}
            {hymnOfTheDay && (
              <div>
                <div className="flex items-center mb-3">
                  <Calendar className="h-5 w-5 text-purple-500 mr-2" />
                  <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Hymn of the Day</h4>
                  <span className={`ml-2 px-2 py-1 text-xs font-medium rounded-full ${isDarkMode ? 'bg-purple-900 text-purple-200' : 'bg-purple-100 text-purple-800'}`}>
                    {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <div className={`rounded-lg p-4 border-2 ${isDarkMode ? 'bg-gradient-to-r from-purple-900 to-blue-900 border-purple-700' : 'bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200'}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-sm font-medium text-purple-600">{hymnOfTheDay.collection}</span>
                        <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>#{hymnOfTheDay.number}</span>
                      </div>
                      <h4 className={`font-bold text-xl mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymnOfTheDay.title}</h4>
                      {hymnOfTheDay.author && (
                        <p className={`text-sm mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          <span className="font-medium">Author:</span> {hymnOfTheDay.author}
                        </p>
                      )}
                      {hymnOfTheDay.composer && (
                        <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          <span className="font-medium">Composer:</span> {hymnOfTheDay.composer}
                        </p>
                      )}
                    </div>
                    {hymnOfTheDay.hasAudio && (
                      <div className="ml-4">
                        <button className="p-3 bg-purple-600 text-white rounded-full hover:bg-purple-700 transition-colors">
                          <Volume2 className="h-5 w-5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Featured Hymns */}
            <div className="flex flex-col h-full">
              <div className="flex items-center mb-3">
                <Star className="h-5 w-5 text-yellow-500 mr-2" />
                <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Featured Hymns</h4>
                <span className={`ml-2 px-2 py-1 text-xs font-medium rounded-full ${isDarkMode ? 'bg-yellow-900 text-yellow-200' : 'bg-yellow-100 text-yellow-800'}`}>
                  {hymns.filter(h => h.featured).length} total
                </span>
              </div>
              <div className={`rounded-lg p-4 flex-1 overflow-y-auto border-2 ${isDarkMode ? 'bg-yellow-900/20 border-yellow-700' : 'bg-yellow-50 border-yellow-200'}`}>
                <div className="space-y-3">
                  {hymns.filter(h => h.featured).slice(0, 3).map((hymn) => (
                    <div key={hymn.id} className={`p-3 border rounded-lg hover:border-coral-300 transition-colors ${isDarkMode ? 'bg-gray-800 border-gray-700 hover:bg-gray-750' : 'bg-white border-gray-200 hover:bg-coral-50'}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymn.title}</h4>
                          <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{hymn.collection} #{hymn.number}</p>
                          {hymn.hasAudio && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 mt-1">
                              🎵 Has Audio
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            setEditingHymn(hymn);
                            setShowHymnEditor(true);
                          }}
                          className="ml-3 p-2 text-coral-600 hover:text-coral-700 hover:bg-coral-50 rounded-lg transition-colors"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {hymns.filter(h => h.featured).length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Star className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-lg font-medium">No featured hymns yet</p>
                      <p className="text-sm">Edit hymns to mark them as featured</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Audio Management Overview */}
      <div className={`rounded-lg shadow mb-8 transition-colors duration-200 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className={`px-4 sm:px-6 py-4 border-b transition-colors duration-200 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-medium transition-colors duration-200 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Audio Management</h3>
          <p className={`text-sm transition-colors duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Manage audio files and track audio coverage</p>
        </div>
        <div className="p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
            <div className="text-center">
              <div className={`p-3 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center ${isDarkMode ? 'bg-blue-900' : 'bg-blue-50'}`}>
                <Volume2 className="h-8 w-8 text-blue-600" />
              </div>
              <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.hymnsWithAudio}</h4>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Hymns with Audio</p>
            </div>
            <div className="text-center">
              <div className={`p-3 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center ${isDarkMode ? 'bg-green-900' : 'bg-green-50'}`}>
                <Music className="h-8 w-8 text-green-600" />
              </div>
              <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalAudioFiles}</h4>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Audio Files</p>
            </div>
            <div className="text-center">
              <div className={`p-3 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center ${isDarkMode ? 'bg-orange-900' : 'bg-orange-50'}`}>
                <Music className="h-8 w-8 text-orange-600" />
              </div>
              <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.hymnsWithoutAudio}</h4>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Missing Audio</p>
            </div>
            <div className="text-center">
              <div className={`p-3 rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center ${isDarkMode ? 'bg-purple-900' : 'bg-purple-50'}`}>
                <BarChart3 className="h-8 w-8 text-purple-600" />
              </div>
              <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                {stats.audioPercentage}%
              </h4>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Audio Coverage</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <button 
              onClick={() => setShowAudioUploadModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Upload className="h-4 w-4 inline mr-2" />
              Upload Audio
            </button>
            <button 
              onClick={() => alert('Bulk Audio Upload feature coming soon! This will allow you to upload multiple audio files at once.')}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Volume2 className="h-4 w-4 inline mr-2" />
              Bulk Audio Upload
            </button>
            <button 
              onClick={() => setActivePage('analytics')}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Audio Analytics
            </button>
          </div>
        </div>
      </div>

      {/* Collections Overview */}
      <div className={`rounded-lg shadow transition-colors duration-200 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className={`px-4 sm:px-6 py-4 border-b transition-colors duration-200 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-medium transition-colors duration-200 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Collections Overview</h3>
          <p className={`text-sm transition-colors duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Distribution of hymns across collections</p>
        </div>
        <div className="p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Object.entries(stats.collections).map(([collection, count]) => (
              <div key={collection} className={`p-4 border rounded-lg transition-colors duration-200 ${isDarkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{collection}</h4>
                  <span className="text-2xl font-bold text-coral-600">{count}</span>
                </div>
                <div className={`w-full rounded-full h-2 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                  <div 
                    className="bg-coral-600 h-2 rounded-full" 
                    style={{ width: `${(count / stats.totalHymns) * 100}%` }}
                  ></div>
                </div>
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {((count / stats.totalHymns) * 100).toFixed(1)}% of total hymns
                </p>
                <button
                  onClick={() => exportHymnsByCollection(collection)}
                  className="mt-3 w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export {collection}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderHymnsPage = () => {
    const totalPages = Math.ceil(filteredHymns.length / hymnsPerPage);
    const startIndex = (hymnsPage - 1) * hymnsPerPage;
    const endIndex = startIndex + hymnsPerPage;
    const currentHymns = filteredHymns.slice(startIndex, endIndex);

    const collections = [
      { id: 'LIS', label: 'LIS', count: hymns.filter(h => h.collection === 'LIS').length },
      { id: 'TAB', label: 'TAB', count: hymns.filter(h => h.collection === 'TAB').length },
      { id: 'HYMN B', label: 'HYMN B', count: hymns.filter(h => h.collection === 'HYMN B').length },
      { id: 'OTHER', label: 'OTHERS', count: hymns.filter(h => h.collection === 'OTHERS').length },
    ];

    return (
      <div className="p-8">
        {/* Now Playing Indicator */}
        {currentlyPlaying && (
          <div className="mb-6 bg-coral-50 border-l-4 border-coral-600 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="animate-pulse">
                  <Volume2 className="h-5 w-5 text-coral-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-coral-900">Now Playing</p>
                  <p className="text-xs text-coral-700">
                    {hymns.find(h => h.id === currentlyPlaying)?.collection} #{hymns.find(h => h.id === currentlyPlaying)?.number} - {hymns.find(h => h.id === currentlyPlaying)?.title}
                  </p>
                </div>
              </div>
              <button
                onClick={stopAudio}
                className="px-3 py-1.5 text-sm bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
              >
                Stop
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Hymns Management</h1>
              <p className={`mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Manage your hymn collection with advanced tools
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setShowAddHymnModal(true)}
                className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Hymn
              </button>
              <button
                onClick={() => setShowBulkUploadModal(true)}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center"
              >
                <Upload className="w-4 h-4 mr-2" />
                Bulk Upload
              </button>
              <div className="relative group">
                <button
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                  onClick={() => {
                    const menu = document.getElementById('export-menu');
                    menu.classList.toggle('hidden');
                  }}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export Collection
                </button>
                <div 
                  id="export-menu"
                  className={`hidden absolute right-0 mt-2 w-48 rounded-lg shadow-lg border z-50 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                >
                  <div className="py-1">
                    <button
                      onClick={() => {
                        exportHymnsByCollection('LIS');
                        document.getElementById('export-menu').classList.add('hidden');
                      }}
                      className={`block w-full text-left px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'}`}
                    >
                      Export LIS
                    </button>
                    <button
                      onClick={() => {
                        exportHymnsByCollection('TAB');
                        document.getElementById('export-menu').classList.add('hidden');
                      }}
                      className={`block w-full text-left px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'}`}
                    >
                      Export TAB
                    </button>
                    <button
                      onClick={() => {
                        exportHymnsByCollection('HYMN B');
                        document.getElementById('export-menu').classList.add('hidden');
                      }}
                      className={`block w-full text-left px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'}`}
                    >
                      Export HYMN B
                    </button>
                    <button
                      onClick={() => {
                        exportHymnsByCollection('OTHERS');
                        document.getElementById('export-menu').classList.add('hidden');
                      }}
                      className={`block w-full text-left px-4 py-2 text-sm ${isDarkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'}`}
                    >
                      Export OTHERS
                    </button>
                    <button
                      onClick={() => {
                        // Export all hymns
                        const exportData = {
                          collection: 'ALL',
                          exportDate: new Date().toISOString(),
                          totalHymns: hymns.length,
                          hymns: hymns.map(hymn => ({
                            id: hymn.id,
                            number: hymn.number,
                            title: hymn.title,
                            collection: hymn.collection,
                            verses: hymn.verses,
                            chorus: hymn.chorus,
                            hasAudio: hymn.hasAudio,
                            audioUrl: hymn.audioUrl
                          }))
                        };
                        const dataStr = JSON.stringify(exportData, null, 2);
                        const dataBlob = new Blob([dataStr], { type: 'application/json' });
                        const url = URL.createObjectURL(dataBlob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = `ALL_hymns_export_${new Date().toISOString().split('T')[0]}.json`;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        URL.revokeObjectURL(url);
                        document.getElementById('export-menu').classList.add('hidden');
                        alert(`Successfully exported all ${hymns.length} hymns`);
                      }}
                      className={`block w-full text-left px-4 py-2 text-sm font-semibold border-t ${isDarkMode ? 'text-blue-400 hover:bg-gray-700 border-gray-700' : 'text-blue-700 hover:bg-blue-50 border-gray-200'}`}
                    >
                      Export ALL Hymns
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Management Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <button 
            onClick={() => setShowCollectionsManager(true)}
            className={`p-4 border-2 rounded-lg transition-all text-left group ${isDarkMode ? 'border-gray-700 bg-gray-800 hover:bg-gray-750 hover:border-blue-600' : 'border-gray-200 bg-white hover:bg-blue-50 hover:border-blue-300'}`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-blue-900 group-hover:bg-blue-800' : 'bg-blue-100 group-hover:bg-blue-200'}`}>
                <Book className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Manage Collections</h4>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Edit LIS, TAB, HYMN B, OTHERS</p>
              </div>
            </div>
          </button>

          <button 
            onClick={() => setShowThemesManager(true)}
            className={`p-4 border-2 rounded-lg transition-all text-left group ${isDarkMode ? 'border-gray-700 bg-gray-800 hover:bg-gray-750 hover:border-indigo-600' : 'border-gray-200 bg-white hover:bg-indigo-50 hover:border-indigo-300'}`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-indigo-900 group-hover:bg-indigo-800' : 'bg-indigo-100 group-hover:bg-indigo-200'}`}>
                <Tag className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Manage Themes</h4>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Edit worship, prayer, Christmas, etc.</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setShowHymnScheduler(true)}
            className={`flex-1 p-4 border rounded-lg transition-all text-left group ${isDarkMode ? 'border-gray-700 bg-gray-800 hover:bg-gray-750 hover:border-coral-500' : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-coral-300'}`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-blue-900 group-hover:bg-blue-800' : 'bg-blue-100 group-hover:bg-blue-200'}`}>
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Hymn Scheduler</h4>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Schedule featured hymns for specific dates</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setShowPushNotifications(true)}
            className={`flex-1 p-4 border rounded-lg transition-all text-left group ${isDarkMode ? 'border-gray-700 bg-gray-800 hover:bg-gray-750 hover:border-green-500' : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-coral-300'}`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-green-900 group-hover:bg-green-800' : 'bg-green-100 group-hover:bg-green-200'}`}>
                <Bell className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Push Notifications</h4>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Send notifications to app users</p>
              </div>
            </div>
          </button>
        </div>

        {/* Collection Tabs */}
        <div className="mb-6">
          <div className={`border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <nav className="-mb-px flex space-x-8 overflow-x-auto">
              {collections.map((collection) => (
                <button
                  key={collection.id}
                  onClick={() => setActiveCollection(collection.id)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                    activeCollection === collection.id
                      ? 'border-coral-500 text-coral-600'
                      : isDarkMode
                        ? 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {collection.label}
                  <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                    activeCollection === collection.id
                      ? isDarkMode
                        ? 'bg-coral-900 text-coral-300'
                        : 'bg-coral-100 text-coral-600'
                      : isDarkMode
                        ? 'bg-gray-700 text-gray-300'
                        : 'bg-gray-100 text-gray-600'
                  }`}>
                    {collection.count}
                  </span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Search and Filters */}
        <div className={`rounded-lg shadow mb-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {/* Search */}
              <div className="md:col-span-2">
                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Search Hymns
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by title, number, composer, author, or themes..."
                    value={hymnsSearch}
                    onChange={(e) => setHymnsSearch(e.target.value)}
                    className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                  />
                </div>
              </div>

              {/* Collection Filter */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Collection
                </label>
                <select
                  value={hymnsFilter}
                  onChange={(e) => setHymnsFilter(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                >
                  <option value="all">All Collections</option>
                  <option value="LIS">LIS</option>
                  <option value="TAB">TAB</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Audio Filter */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Audio
                </label>
                <select
                  value={audioFilter}
                  onChange={(e) => setAudioFilter(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                >
                  <option value="all">All Hymns</option>
                  <option value="with-audio">✓ With Audio</option>
                  <option value="without-audio">✗ Without Audio</option>
                </select>
              </div>

              {/* Sort */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Sort By
                </label>
                <select
                  value={hymnsSort}
                  onChange={(e) => setHymnsSort(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                >
                  <option value="number">Number</option>
                  <option value="title">Title</option>
                  <option value="composer">Composer</option>
                  <option value="collection">Collection</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center">
              <Music className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Hymns</p>
                <p className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymns.length}</p>
              </div>
            </div>
          </div>
          <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center">
              <FileText className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>With Audio</p>
                <p className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {hymns.filter(h => h.hasAudio).length}
                </p>
              </div>
            </div>
          </div>
          <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center">
              <Filter className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Filtered Results</p>
                <p className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{filteredHymns.length}</p>
              </div>
            </div>
          </div>
          <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center">
              <Eye className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Current Page</p>
                <p className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymnsPage} of {totalPages}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Hymns Table */}
        <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex justify-between items-center">
              <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Hymns List</h3>
              <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Showing {startIndex + 1}-{Math.min(endIndex, filteredHymns.length)} of {filteredHymns.length} hymns
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className={`min-w-full divide-y ${isDarkMode ? 'divide-gray-700' : 'divide-gray-200'}`}>
              <thead className={isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}>
                <tr>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Number
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Title
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Collection
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Composer
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Audio
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Themes
                  </th>
                  <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDarkMode ? 'bg-gray-800 divide-gray-700' : 'bg-white divide-gray-200'}`}>
                {currentHymns.map((hymn) => (
                  <tr key={hymn.id} className={isDarkMode ? 'hover:bg-gray-750' : 'hover:bg-gray-50'}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-blue-600">
                        #{hymn.number}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                        {hymn.title}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800'}`}>
                        {hymn.collection}
                      </span>
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {hymn.composer || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {hymn.hasAudio ? (
                          <>
                            <button
                              onClick={() => playAudio(hymn)}
                              className={`p-1.5 rounded-full transition-colors ${
                                currentlyPlaying === hymn.id
                                  ? 'bg-coral-100 text-coral-600 hover:bg-coral-200'
                                  : 'bg-green-100 text-green-600 hover:bg-green-200'
                              }`}
                              title={currentlyPlaying === hymn.id ? 'Pause audio' : 'Play audio'}
                            >
                              {currentlyPlaying === hymn.id ? (
                                <Pause className="h-4 w-4" />
                              ) : (
                                <Play className="h-4 w-4" />
                              )}
                            </button>
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${isDarkMode ? 'bg-green-900 text-green-300' : 'bg-green-100 text-green-800'}`}>
                              ✓ Yes
                            </span>
                          </>
                        ) : (
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${isDarkMode ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-800'}`}>
                            ✗ No
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {hymn.themes?.slice(0, 2).map((theme, idx) => (
                          <span key={idx} className={`inline-flex px-2 py-1 text-xs font-medium rounded-md ${isDarkMode ? 'bg-blue-900 text-blue-300' : 'bg-blue-100 text-blue-800'}`}>
                            {theme}
                          </span>
                        ))}
                        {hymn.themes?.length > 2 && (
                          <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-md ${isDarkMode ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-600'}`}>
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
                          className={isDarkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-900'}
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this hymn?')) {
                              deleteHymn(hymn.id);
                            }
                          }}
                          className={isDarkMode ? 'text-red-400 hover:text-red-300' : 'text-red-600 hover:text-red-900'}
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
            <div className={`px-4 py-3 flex items-center justify-between border-t sm:px-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setHymnsPage(Math.max(1, hymnsPage - 1))}
                  disabled={hymnsPage === 1}
                  className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-md disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'border-gray-600 text-gray-300 bg-gray-700 hover:bg-gray-600' : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'}`}
                >
                  Previous
                </button>
                <button
                  onClick={() => setHymnsPage(Math.min(totalPages, hymnsPage + 1))}
                  disabled={hymnsPage === totalPages}
                  className={`ml-3 relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-md disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'border-gray-600 text-gray-300 bg-gray-700 hover:bg-gray-600' : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'}`}
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(endIndex, filteredHymns.length)}</span> of{' '}
                    <span className="font-medium">{filteredHymns.length}</span> results
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                    <button
                      onClick={() => setHymnsPage(Math.max(1, hymnsPage - 1))}
                      disabled={hymnsPage === 1}
                      className={`relative inline-flex items-center px-2 py-2 rounded-l-md border text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'border-gray-600 bg-gray-700 text-gray-400 hover:bg-gray-600' : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50'}`}
                    >
                      Previous
                    </button>
                    
                    {/* Page numbers */}
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const pageNum = Math.max(1, Math.min(totalPages - 4, hymnsPage - 2)) + i;
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setHymnsPage(pageNum)}
                          className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                            pageNum === hymnsPage
                              ? isDarkMode ? 'z-10 bg-blue-900 border-blue-600 text-blue-300' : 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                              : isDarkMode ? 'bg-gray-700 border-gray-600 text-gray-400 hover:bg-gray-600' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    
                    <button
                      onClick={() => setHymnsPage(Math.min(totalPages, hymnsPage + 1))}
                      disabled={hymnsPage === totalPages}
                      className={`relative inline-flex items-center px-2 py-2 rounded-r-md border text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'border-gray-600 bg-gray-700 text-gray-400 hover:bg-gray-600' : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50'}`}
                    >
                      Next
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderUsersPage = () => {
    // Separate admin users from app users
    const adminUsers = moderators.filter(u => u.user_type === 'admin' || u.role === 'admin' || u.role === 'moderator');
    let appUsers = moderators.filter(u => u.user_type === 'app_user' || (!u.role && !u.user_type));
    
    // Search filter
    if (usersSearchQuery.trim()) {
      const query = usersSearchQuery.toLowerCase();
      appUsers = appUsers.filter(user => {
        const name = (user.display_name || '').toLowerCase();
        const email = (user.email || '').toLowerCase();
        const firstName = (user.first_name || '').toLowerCase();
        const lastName = (user.last_name || '').toLowerCase();
        return name.includes(query) || email.includes(query) || firstName.includes(query) || lastName.includes(query);
      });
    }
    
    // Subscription filter
    if (usersSubscriptionFilter !== 'all') {
      appUsers = appUsers.filter(user => user.subscription_status === usersSubscriptionFilter);
    }
    
    // Sort
    appUsers.sort((a, b) => {
      switch (usersSortBy) {
        case 'name':
          return (a.display_name || '').localeCompare(b.display_name || '');
        case 'email':
          return (a.email || '').localeCompare(b.email || '');
        case 'subscription':
          return (a.subscription_status || '').localeCompare(b.subscription_status || '');
        case 'created_at':
        default:
          return new Date(b.created_at) - new Date(a.created_at); // Newest first
      }
    });
    
    // Pagination for app users
    const totalPages = Math.ceil(appUsers.length / usersPerPage);
    const startIndex = (usersPage - 1) * usersPerPage;
    const endIndex = startIndex + usersPerPage;
    const paginatedAppUsers = appUsers.slice(startIndex, endIndex);
    
    // Export to CSV function
    const exportToCSV = () => {
      const csvData = [];
      csvData.push(['Name', 'Email', 'Subscription', 'Joined', 'Status', 'Email Verified']);
      
      appUsers.forEach(user => {
        csvData.push([
          user.display_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Anonymous',
          user.email || '',
          user.subscription_status || 'individual',
          new Date(user.created_at).toLocaleDateString(),
          'Active',
          user.email_confirmed_at ? 'Yes' : 'No'
        ]);
      });
      
      const csvContent = csvData.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `cfl-users-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    
    return (
      <div className="p-4 sm:p-8">
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Users Management</h1>
              <p className={`mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Manage admin accounts and view app users</p>
            </div>
            <button
              onClick={() => setShowAddModeratorModal(true)}
              className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors flex items-center"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Admin/Moderator
            </button>
          </div>
        </div>
        
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Admin</p>
                <p className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{moderators.filter(u => u.role === 'admin').length}</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-coral-900' : 'bg-coral-50'}`}>
                <Settings className="h-8 w-8 text-coral-600" />
              </div>
            </div>
          </div>
          <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Moderators</p>
                <p className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{moderators.filter(u => u.role === 'moderator').length}</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-green-900' : 'bg-green-50'}`}>
                <UserCheck className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>
          <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>App Users</p>
                <p className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{appUsers.length}</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-blue-900' : 'bg-blue-50'}`}>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>
          <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Users</p>
                <p className={`text-2xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{moderators.length}</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-purple-900' : 'bg-purple-50'}`}>
                <Heart className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* App Users Section - Comprehensive Table */}
        <div className={`rounded-lg shadow mb-8 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
              <div>
                <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>App Users ({appUsers.length})</h3>
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Search, filter, and export user data</p>
              </div>
              <button
                onClick={exportToCSV}
                disabled={appUsers.length === 0}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>
            
            {/* Search and Filters */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Search Box */}
              <div className="relative">
                <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={usersSearchQuery}
                  onChange={(e) => {
                    setUsersSearchQuery(e.target.value);
                    setUsersPage(1); // Reset to first page on search
                  }}
                  className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                    isDarkMode 
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  } focus:ring-2 focus:ring-coral-500 focus:border-transparent`}
                />
              </div>
              
              {/* Subscription Filter */}
              <div className="relative">
                <Filter className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                <select
                  value={usersSubscriptionFilter}
                  onChange={(e) => {
                    setUsersSubscriptionFilter(e.target.value);
                    setUsersPage(1); // Reset to first page on filter
                  }}
                  className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                    isDarkMode 
                      ? 'bg-gray-700 border-gray-600 text-white' 
                      : 'bg-white border-gray-300 text-gray-900'
                  } focus:ring-2 focus:ring-coral-500 focus:border-transparent`}
                >
                  <option value="all">All Subscriptions</option>
                  <option value="individual">Individual</option>
                  <option value="family">Family</option>
                  <option value="premium">Premium</option>
                </select>
              </div>
              
              {/* Sort Dropdown */}
              <div className="relative">
                <TrendingUp className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                <select
                  value={usersSortBy}
                  onChange={(e) => setUsersSortBy(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                    isDarkMode 
                      ? 'bg-gray-700 border-gray-600 text-white' 
                      : 'bg-white border-gray-300 text-gray-900'
                  } focus:ring-2 focus:ring-coral-500 focus:border-transparent`}
                >
                  <option value="created_at">Sort by: Newest First</option>
                  <option value="name">Sort by: Name</option>
                  <option value="email">Sort by: Email</option>
                  <option value="subscription">Sort by: Subscription</option>
                </select>
              </div>
            </div>
            
            {/* Results Count */}
            {(usersSearchQuery || usersSubscriptionFilter !== 'all') && (
              <div className="mt-3">
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  {appUsers.length === 1 ? '1 result found' : `${appUsers.length} results found`}
                  {usersSearchQuery && ` for "${usersSearchQuery}"`}
                  {usersSubscriptionFilter !== 'all' && ` with ${usersSubscriptionFilter} subscription`}
                </p>
              </div>
            )}
          </div>
          {appUsers.length === 0 ? (
            <div className="p-8 text-center">
              <Users className={`h-12 w-12 mx-auto mb-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
              <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No app users yet</p>
              <p className={`text-xs mt-2 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>Users will appear here when they sign up in the mobile app</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className={`min-w-full divide-y ${isDarkMode ? 'divide-gray-700' : 'divide-gray-200'}`}>
                  <thead className={isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}>
                    <tr>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        User
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Email
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Subscription
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Joined
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Status
                      </th>
                      <th className={`px-6 py-3 text-right text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDarkMode ? 'bg-gray-800 divide-gray-700' : 'bg-white divide-gray-200'}`}>
                    {paginatedAppUsers.map((user) => (
                      <tr key={user.id} className={isDarkMode ? 'hover:bg-gray-750' : 'hover:bg-gray-50'}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              <div className={`h-10 w-10 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-blue-900' : 'bg-blue-100'}`}>
                                <span className={`text-sm font-medium ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>
                                  {user.display_name?.charAt(0).toUpperCase() || 'U'}
                                </span>
                              </div>
                            </div>
                            <div className="ml-4">
                              <div className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                {user.display_name || 'Anonymous User'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-900'}`}>{user.email}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800'}`}>
                            {user.subscription_status || 'Free'}
                          </span>
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          {new Date(user.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${isDarkMode ? 'bg-green-900 text-green-300' : 'bg-green-100 text-green-800'}`}>
                            Active
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => {
                              setSelectedUserForDetail(user);
                              setShowUserDetailModal(true);
                            }}
                            className={`text-blue-600 hover:text-blue-900 ${isDarkMode ? 'hover:text-blue-400' : ''}`}
                          >
                            <Eye className="w-5 h-5 inline mr-1" />
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className={`px-4 py-3 flex items-center justify-between border-t sm:px-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => setUsersPage(Math.max(1, usersPage - 1))}
                      disabled={usersPage === 1}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-md disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'border-gray-600 text-gray-300 bg-gray-700 hover:bg-gray-600' : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'}`}
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setUsersPage(Math.min(totalPages, usersPage + 1))}
                      disabled={usersPage === totalPages}
                      className={`ml-3 relative inline-flex items-center px-4 py-2 border text-sm font-medium rounded-md disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'border-gray-600 text-gray-300 bg-gray-700 hover:bg-gray-600' : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'}`}
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        Showing <span className="font-medium">{startIndex + 1}</span> to <span className="font-medium">{Math.min(endIndex, appUsers.length)}</span> of{' '}
                        <span className="font-medium">{appUsers.length}</span> results
                      </p>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <button
                          onClick={() => setUsersPage(Math.max(1, usersPage - 1))}
                          disabled={usersPage === 1}
                          className={`relative inline-flex items-center px-2 py-2 rounded-l-md border text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'border-gray-600 bg-gray-700 text-gray-400 hover:bg-gray-600' : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50'}`}
                        >
                          <span className="sr-only">Previous</span>
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        {[...Array(totalPages)].map((_, i) => {
                          const pageNum = i + 1;
                          // Show first page, last page, current page, and pages around current
                          if (
                            pageNum === 1 ||
                            pageNum === totalPages ||
                            (pageNum >= usersPage - 1 && pageNum <= usersPage + 1)
                          ) {
                            return (
                              <button
                                key={pageNum}
                                onClick={() => setUsersPage(pageNum)}
                                className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                  usersPage === pageNum
                                    ? isDarkMode ? 'z-10 bg-coral-900 border-coral-600 text-coral-300' : 'z-10 bg-coral-50 border-coral-500 text-coral-600'
                                    : isDarkMode ? 'bg-gray-700 border-gray-600 text-gray-400 hover:bg-gray-600' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          } else if (
                            pageNum === usersPage - 2 ||
                            pageNum === usersPage + 2
                          ) {
                            return <span key={pageNum} className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${isDarkMode ? 'border-gray-600 bg-gray-700 text-gray-400' : 'border-gray-300 bg-white text-gray-700'}`}>...</span>;
                          }
                          return null;
                        })}
                        <button
                          onClick={() => setUsersPage(Math.min(totalPages, usersPage + 1))}
                          disabled={usersPage === totalPages}
                          className={`relative inline-flex items-center px-2 py-2 rounded-r-md border text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed ${isDarkMode ? 'border-gray-600 bg-gray-700 text-gray-400 hover:bg-gray-600' : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50'}`}
                        >
                          <span className="sr-only">Next</span>
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Admin Section */}
        <div className={`rounded-lg shadow mb-8 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Administrator</h3>
          </div>
          <div className="p-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-coral-500 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white text-lg font-bold">
                  {currentUser?.name?.charAt(0)?.toUpperCase() || currentUser?.email?.charAt(0)?.toUpperCase() || 'A'}
                </span>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {currentUser?.name || 'Admin User'}
                </h4>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{currentUser?.email || 'admin@cflhymnal.com'}</p>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mt-1 ${isDarkMode ? 'bg-coral-900 text-coral-300' : 'bg-coral-100 text-coral-800'}`}>
                  {currentUser?.role === 'admin' ? 'Super Administrator' : 'Moderator'}
                </span>
              </div>
              <span className="text-sm text-green-600 font-medium">Active</span>
            </div>
          </div>
        </div>

        {/* Admin/Moderators Section */}
        <div className={`rounded-lg shadow mb-8 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Admin & Moderators ({adminUsers.length})</h3>
            <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Users with admin panel access</p>
          </div>
          {adminUsers.length === 0 ? (
            <div className="p-8 text-center">
              <Users className={`h-12 w-12 mx-auto mb-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
              <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No admin users found</p>
              <button
                onClick={() => setShowAddModeratorModal(true)}
                className="mt-4 px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
              >
                Add First Moderator
              </button>
            </div>
          ) : (
            <div className={`divide-y ${isDarkMode ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {adminUsers.map((user) => (
                <div key={user.id} className={`p-6 ${isDarkMode ? 'hover:bg-gray-750' : 'hover:bg-gray-50'}`}>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                        user.role === 'admin' 
                          ? 'bg-gradient-to-br from-coral-500 to-pink-600' 
                          : 'bg-gradient-to-br from-green-500 to-teal-600'
                      }`}>
                        <span className="text-white text-lg font-bold">
                          {user.display_name?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </div>
                      <div>
                        <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{user.display_name}</h4>
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{user.email}</p>
                        <div className="flex items-center mt-1 space-x-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            user.role === 'admin' 
                              ? isDarkMode ? 'bg-coral-900 text-coral-300' : 'bg-coral-100 text-coral-800'
                              : isDarkMode ? 'bg-green-900 text-green-300' : 'bg-green-100 text-green-800'
                          }`}>
                            {user.role === 'admin' ? 'Super Administrator' : 'Moderator'}
                          </span>
                          <span className={`text-xs ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                            Added {new Date(user.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-green-600 font-medium">Active</span>
                      {user.id !== currentUser?.id && (
                        <>
                          <button className={`p-2 transition-colors ${isDarkMode ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}`}>
                            <Edit className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => {
                              if (confirm(`Remove ${user.display_name} as ${user.role}?`)) {
                                setModerators(moderators.filter(m => m.id !== user.id));
                              }
                            }}
                            className={`p-2 transition-colors ${isDarkMode ? 'text-red-400 hover:text-red-300' : 'text-red-400 hover:text-red-600'}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add User Modal */}
        {showAddModeratorModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Add User</h2>
              <p className="text-sm text-gray-600 mb-6">
                Create a new admin or moderator account. No email verification required.
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Role
                  </label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  >
                    <option value="moderator">Moderator</option>
                    <option value="admin">Admin</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {newUserRole === 'admin' ? 'Admins have full access to all features' : 'Moderators have limited access'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={newModeratorName}
                    onChange={(e) => setNewModeratorName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="John Doe"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={newModeratorEmail}
                    onChange={(e) => setNewModeratorEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="user@cflhymnal.com"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Default Password
                  </label>
                  <input
                    type="text"
                    value={newModeratorPassword}
                    onChange={(e) => setNewModeratorPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                    placeholder="Set a default password (min 8 characters)"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    User will be required to change this password on first login
                  </p>
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={handleAddModerator}
                  className="flex-1 px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                >
                  Add User
                </button>
                <button
                  onClick={() => {
                    setShowAddModeratorModal(false);
                    setNewModeratorEmail('');
                    setNewModeratorPassword('');
                    setNewModeratorName('');
                  }}
                  className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderAnalyticsPage = () => {
    // Enhanced analytics data with comprehensive metrics
    const collectionData = Object.entries(stats.collections).map(([name, count]) => ({
      name,
      count,
      percentage: ((count / stats.totalHymns) * 100).toFixed(1)
    }));

    const audioData = [
      { name: 'With Audio', value: stats.hymnsWithAudio, color: '#22c55e' },
      { name: 'Without Audio', value: stats.hymnsWithoutAudio, color: '#ef4444' }
    ];

    // Calculate theme usage from hymn data and match with database themes
    const themeData = {};
    hymns.forEach(hymn => {
      if (hymn.themes) {
        // Handle both array and comma-separated string formats
        const themes = Array.isArray(hymn.themes) 
          ? hymn.themes 
          : hymn.themes.split(',').map(t => t.trim().toLowerCase());
        
        themes.forEach(theme => {
          if (theme) {
            themeData[theme] = (themeData[theme] || 0) + 1;
          }
        });
      }
    });

    // Themes are now clean and consolidated from database normalization
    // No need for complex mapping - themes are already in database format

    // Match with database themes to get proper display names and colors
    const topThemes = Object.entries(themeData)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([themeName, count]) => {
        // Normalize theme name for matching (lowercase, replace spaces with underscores)
        const normalizedThemeName = themeName.toLowerCase().replace(/\s+/g, '_');
        
        // Find matching theme in database (case-insensitive, handle spaces/underscores)
        const dbTheme = dbThemes.find(t => 
          t.name.toLowerCase() === normalizedThemeName || 
          t.name.toLowerCase() === themeName.toLowerCase() ||
          t.name.toLowerCase().replace(/_/g, ' ') === themeName.toLowerCase()
        );
        
        // Debug logging
        if (!dbTheme) {
          console.log('⚠️ Theme not found in database:', themeName, '(Normalized:', normalizedThemeName, ')');
        } else {
          console.log('✅ Theme matched:', themeName, '→', dbTheme.display_name, 'Color:', dbTheme.color);
        }
        
        return {
          name: dbTheme ? dbTheme.display_name : themeName.charAt(0).toUpperCase() + themeName.slice(1).replace(/_/g, ' '),
          count,
          color: dbTheme ? dbTheme.color : '#6B7280' // Default gray if not found
        };
      });

    // Analytics data is now managed at component level

    if (analyticsLoading) {
      return (
        <div className="p-4 sm:p-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-coral-500 mx-auto"></div>
              <p className={`mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Loading analytics data...</p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="p-4 sm:p-8">
        <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Analytics Dashboard</h1>
            <p className={`mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Real-time insights and metrics from your hymn collection</p>
          </div>
          <button
            onClick={() => router.push('/analytics')}
            className="flex items-center gap-2 px-6 py-3 bg-coral-500 text-white rounded-lg hover:bg-coral-600 transition-colors shadow-lg hover:shadow-xl"
          >
            <BarChart3 className="w-5 h-5" />
            View Enhanced Analytics
          </button>
        </div>
        
        {/* Enhanced Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8">
          <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-coral-500 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Users</p>
                <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{comprehensiveStats.totalUsers.toLocaleString()}</p>
                <p className="text-sm text-green-600 mt-1">{comprehensiveStats.newUsersToday} new today</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-coral-900' : 'bg-coral-50'}`}>
                <Users className="h-8 w-8 text-coral-600" />
              </div>
            </div>
          </div>
          
          <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-blue-500 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Hymns</p>
                <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalHymns}</p>
                <p className="text-sm text-blue-600 mt-1">{stats.audioStats?.totalAudioHymns || 0} with audio</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-blue-900' : 'bg-blue-50'}`}>
                <Music className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-green-500 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Plays</p>
                <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{comprehensiveStats.totalPlays.toLocaleString()}</p>
                <p className="text-sm text-green-600 mt-1">{comprehensiveStats.activeUsers} active users</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-green-900' : 'bg-green-50'}`}>
                <Play className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>
          
          <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-orange-500 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Downloads</p>
                <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{comprehensiveStats.totalDownloads.toLocaleString()}</p>
                <p className="text-sm text-orange-600 mt-1">{comprehensiveStats.downloadRate}% download rate</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-orange-900' : 'bg-orange-50'}`}>
                <Download className="h-8 w-8 text-orange-600" />
              </div>
            </div>
          </div>
          
          <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-purple-500 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Active Users</p>
                <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{comprehensiveStats.activeUsers}</p>
                <p className="text-sm text-purple-600 mt-1">Currently online</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-purple-900' : 'bg-purple-50'}`}>
                <Activity className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>
          
          <div className={`p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-pink-500 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Audio Play Rate</p>
                <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{comprehensiveStats.audioPlayRate}%</p>
                <p className="text-sm text-pink-600 mt-1">3.2min avg play time</p>
              </div>
              <div className={`p-3 rounded-full ${isDarkMode ? 'bg-pink-900' : 'bg-pink-50'}`}>
                <TrendingUp className="h-8 w-8 text-pink-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 mb-8">
          {/* Collection Distribution */}
          <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
              <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Collection Distribution</h3>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Hymns by collection</p>
            </div>
            <div className="p-6">
              {collectionData.map((item, index) => (
                <div key={index} className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.name}</span>
                    <div className="flex items-center">
                      <span className="text-sm font-semibold text-coral-600 mr-2">{item.count}</span>
                      <span className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>({item.percentage}%)</span>
                    </div>
                  </div>
                  <div className={`w-full rounded-full h-3 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                    <div
                      className="bg-coral-600 h-3 rounded-full transition-all"
                      style={{ width: `${item.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audio Coverage */}
          <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
              <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Audio Coverage</h3>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Hymns with/without audio</p>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {audioData.map((item, index) => (
                  <div key={index}>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center">
                        <div
                          className="w-4 h-4 rounded-full mr-2"
                          style={{ backgroundColor: item.color }}
                        ></div>
                        <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{item.name}</span>
                      </div>
                      <div className="flex items-center">
                        <span className="text-sm font-semibold mr-2" style={{ color: item.color }}>
                          {item.value}
                        </span>
                        <span className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          ({((item.value / stats.totalHymns) * 100).toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                    <div className={`w-full rounded-full h-3 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                      <div
                        className="h-3 rounded-full transition-all"
                        style={{
                          width: `${(item.value / stats.totalHymns) * 100}%`,
                          backgroundColor: item.color
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Top Themes */}
        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Top 10 Themes</h3>
            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Most popular hymn themes</p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {topThemes.map((theme, index) => (
                <div key={index} className={`flex items-center justify-between p-4 rounded-lg hover:shadow-md transition-shadow ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs"
                         style={{ backgroundColor: theme.color || '#FF6347' }}>
                      #{index + 1}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: theme.color || '#FF6347' }}></div>
                      <span className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{theme.name}</span>
                    </div>
                  </div>
                  <span className="text-lg font-bold" style={{ color: theme.color || '#FF6347' }}>{theme.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAudioPage = () => (
    <div className="p-4 sm:p-8">
      <div className="mb-8">
        <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Audio Management</h1>
        <p className={`mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Manage audio files and track audio coverage</p>
      </div>
      
      {/* Audio Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Hymns with Audio</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.hymnsWithAudio}</p>
              <p className="text-sm text-green-600 mt-1">{stats.audioPercentage}% of total hymns</p>
            </div>
            <div className={`p-3 rounded-full ${isDarkMode ? 'bg-coral-900' : 'bg-coral-50'}`}>
              <Volume2 className="h-8 w-8 text-coral-600" />
            </div>
          </div>
        </div>
        
        <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Missing Audio</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.hymnsWithoutAudio}</p>
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{(100 - stats.audioPercentage).toFixed(1)}% remaining</p>
            </div>
            <div className={`p-3 rounded-full ${isDarkMode ? 'bg-red-900' : 'bg-red-50'}`}>
              <Music className="h-8 w-8 text-red-600" />
            </div>
          </div>
        </div>
        
        <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Audio Coverage</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                {stats.audioPercentage}%
              </p>
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                {stats.audioPercentage >= 75 ? 'Excellent progress!' : 
                 stats.audioPercentage >= 50 ? 'Good progress' : 
                 stats.audioPercentage >= 25 ? 'Making progress' : 
                 'Just getting started'}
              </p>
            </div>
            <div className={`p-3 rounded-full ${isDarkMode ? 'bg-green-900' : 'bg-green-50'}`}>
              <BarChart3 className="h-8 w-8 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className={`p-6 rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Audio Files</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalAudioFiles || 0}</p>
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                {stats.totalAudioFiles > stats.hymnsWithAudio 
                  ? `${stats.totalAudioFiles - stats.hymnsWithAudio} secondary versions` 
                  : 'Individual files'}
              </p>
            </div>
            <div className={`p-3 rounded-full ${isDarkMode ? 'bg-purple-900' : 'bg-purple-50'}`}>
              <Music className="h-8 w-8 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Audio Actions */}
      <div className={`rounded-lg shadow mb-8 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Audio Actions</h3>
          <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Upload and manage audio files</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button 
              onClick={() => setShowAudioUploadModal(true)}
              className={`p-6 border rounded-lg transition-all text-left group ${isDarkMode ? 'border-gray-700 hover:bg-gray-750 hover:border-coral-500' : 'border-gray-200 hover:bg-gray-50 hover:border-coral-300'}`}
            >
              <div className="flex items-center mb-3">
                <div className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-coral-900 group-hover:bg-coral-800' : 'bg-coral-100 group-hover:bg-coral-200'}`}>
                  <Upload className="h-6 w-6 text-coral-600" />
                </div>
              </div>
              <h4 className={`font-semibold mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Upload to Cloudflare R2</h4>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Upload audio file directly to R2 storage</p>
            </button>
            
            <button className={`p-6 border rounded-lg transition-all text-left group ${isDarkMode ? 'border-gray-700 hover:bg-gray-750 hover:border-green-500' : 'border-gray-200 hover:bg-gray-50 hover:border-green-300'}`}>
              <div className="flex items-center mb-3">
                <div className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-green-900 group-hover:bg-green-800' : 'bg-green-100 group-hover:bg-green-200'}`}>
                  <Volume2 className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <h4 className={`font-semibold mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Bulk Audio Upload</h4>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Upload multiple audio files at once</p>
            </button>
            
            <button className={`p-6 border rounded-lg transition-all text-left group ${isDarkMode ? 'border-gray-700 hover:bg-gray-750 hover:border-purple-500' : 'border-gray-200 hover:bg-gray-50 hover:border-purple-300'}`}>
              <div className="flex items-center mb-3">
                <div className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-purple-900 group-hover:bg-purple-800' : 'bg-purple-100 group-hover:bg-purple-200'}`}>
                  <BarChart3 className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <h4 className={`font-semibold mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Audio Analytics</h4>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>View detailed audio statistics</p>
            </button>
          </div>
        </div>
      </div>

      {/* Comprehensive Analytics Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Most Active Users */}
        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Most Active Users</h3>
            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Top users by engagement</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className={`border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>User</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Plays</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Downloads</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Last Active</th>
                </tr>
              </thead>
              <tbody>
                {mostActiveUsers.map((user, index) => (
                  <tr key={index} className={`border-b ${isDarkMode ? 'border-gray-700 hover:bg-gray-750' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{user.email}</td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{user.plays}</td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{user.downloads}</td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{user.lastActive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Most Played Hymns */}
        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Most Played Hymns</h3>
            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Top hymns by play count</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className={`border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Hymn</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Collection</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Plays</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Downloads</th>
                </tr>
              </thead>
              <tbody>
                {mostPlayedHymns.map((hymn, index) => (
                  <tr key={index} className={`border-b ${isDarkMode ? 'border-gray-700 hover:bg-gray-750' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymn.title}</td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymn.collection}</td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymn.plays}</td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{hymn.downloads}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Daily Activity Chart */}
      <div className={`rounded-lg shadow mb-8 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Daily Activity</h3>
          <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>User engagement over the last 7 days</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-7 gap-4">
            {dailyActivity.map((day, index) => (
              <div key={index} className="text-center">
                <div className={`text-sm mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
                <div className={`rounded-lg p-3 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <div className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{day.plays}</div>
                  <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>plays</div>
                </div>
                <div className={`mt-2 text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {day.users} users
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Audio Uploads */}
      <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Recent Audio Uploads</h3>
          <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Last 5 audio files uploaded</p>
        </div>
        {recentAudioUploads.length === 0 ? (
          <div className="p-8 text-center">
            <Volume2 className={`h-12 w-12 mx-auto mb-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
            <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No recent audio uploads</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className={`border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Hymn</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Collection</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Type</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Label</th>
                  <th className={`text-left py-3 px-6 text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {recentAudioUploads.map((upload, index) => (
                  <tr key={index} className={`border-b ${isDarkMode ? 'border-gray-700 hover:bg-gray-750' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      {upload.hymns?.title || 'Unknown'}
                    </td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      {upload.hymns?.collection} #{upload.hymns?.number}
                    </td>
                    <td className="py-3 px-6 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        upload.audio_type === 'primary' 
                          ? isDarkMode ? 'bg-green-900 text-green-300' : 'bg-green-100 text-green-800'
                          : isDarkMode ? 'bg-blue-900 text-blue-300' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {upload.audio_type === 'primary' ? '🎵 Primary' : '🎼 Secondary'}
                      </span>
                    </td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {upload.audio_label || 'Original'}
                    </td>
                    <td className={`py-3 px-6 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {formatTimeAgo(upload.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audio Upload Modal */}
      {showAudioUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">🎵 Audio Management</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Upload primary & secondary audio files to Cloudflare R2
                </p>
              </div>
              <button
                onClick={() => {
                  setShowAudioUploadModal(false);
                  setSelectedHymnForAudio(null);
                  setHymnSearchQuery('');
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              {/* Hymn Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Hymn (Optional)
                </label>
                
                {/* Search Input */}
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by title, number, or collection..."
                    value={hymnSearchQuery}
                    onChange={(e) => setHymnSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  />
                </div>

                {/* Dropdown */}
                <select
                  value={selectedHymnForAudio?.id || ''}
                  onChange={(e) => {
                    const hymn = hymns.find(h => h.id === parseInt(e.target.value));
                    setSelectedHymnForAudio(hymn);
                    loadAudioFilesForHymn(hymn?.id);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent"
                  size="8"
                >
                  <option value="">-- Select a hymn to link audio --</option>
                  {hymns
                    .filter(h => {
                      if (!hymnSearchQuery) return true;
                      const query = hymnSearchQuery.toLowerCase();
                      return (
                        h.title.toLowerCase().includes(query) ||
                        h.number.toString().includes(query) ||
                        h.collection.toLowerCase().includes(query)
                      );
                    })
                    .sort((a, b) => {
                      // Sort: collection first, then by number
                      if (a.collection !== b.collection) {
                        return a.collection.localeCompare(b.collection);
                      }
                      return parseInt(a.number) - parseInt(b.number);
                    })
                    .map(hymn => (
                      <option key={hymn.id} value={hymn.id}>
                        {hymn.collection} #{hymn.number} - {hymn.title} {hymn.hasAudio ? '🎵' : ''}
                      </option>
                    ))}
                </select>
                
                {selectedHymnForAudio && (
                  <p className="text-sm text-gray-500 mt-2">
                    Suggested filename: <code className="bg-gray-100 px-2 py-1 rounded">{selectedHymnForAudio.collection}_{selectedHymnForAudio.number.toString().padStart(3, '0')}_{selectedHymnForAudio.title.replace(/[^a-zA-Z0-9]/g, '_')}.mp3</code>
                  </p>
                )}
              </div>

              {/* File Uploader */}
              <AudioUploader
                hymnId={selectedHymnForAudio?.id}
                collection={selectedHymnForAudio?.collection}
                selectedHymn={selectedHymnForAudio}
                existingAudioFiles={hymnAudioFiles}
                onUploadSuccess={(result) => {
                  console.log('Upload success:', result);
                  // Reload audio files for this hymn
                  loadAudioFilesForHymn(selectedHymnForAudio?.id);
                  // Refresh hymns data immediately
                  loadData();
                  // Auto-close modal after 2 seconds
                  setTimeout(() => {
                    setShowAudioUploadModal(false);
                    setSelectedHymnForAudio(null);
                    setHymnAudioFiles([]);
                    setHymnSearchQuery('');
                    // Force another refresh to update stats
                    loadData();
                  }, 2000);
                }}
              />

              {/* Info Box */}
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-blue-800">Naming Convention</h3>
                    <div className="mt-2 text-sm text-blue-700">
                      <p>Use this format: <code className="bg-blue-100 px-2 py-1 rounded">COLLECTION_NUMBER_Title.mp3</code></p>
                      <p className="mt-1">Example: <code className="bg-blue-100 px-2 py-1 rounded">LIS_001_God_Is_Here.mp3</code></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderAdminPage = () => (
      <div className="p-4 sm:p-8">
        <div className="mb-8">
          <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            {currentUser?.role === 'admin' ? 'Admin Profile' : 'My Profile'}
          </h1>
          <p className={`mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Manage your profile and account settings</p>
        </div>
      
      <div className="space-y-6 sm:space-y-8">
        {/* User Profile */}
        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center">
              <Settings className="h-5 w-5 text-coral-600 mr-2" />
              <h2 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Profile Information</h2>
            </div>
          </div>
          <div className="p-6">
            <div className="flex flex-col sm:flex-row items-center sm:space-x-6 space-y-4 sm:space-y-0">
              <div className={`w-20 h-20 bg-gradient-to-br ${currentUser?.role === 'admin' ? 'from-coral-500 to-pink-600' : 'from-blue-500 to-purple-600'} rounded-full flex items-center justify-center flex-shrink-0`}>
                <span className="text-white text-2xl font-bold">
                  {currentUser?.email?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h3 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{currentUser?.name || currentUser?.email || 'User'}</h3>
                <p className={`text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{currentUser?.email || 'email@example.com'}</p>
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                  {currentUser?.role === 'admin' ? 'Super Administrator' : 'Moderator'}
                </p>
                <div className="flex items-center mt-2 space-x-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Active
                  </span>
                  {currentUser?.passwordChangeRequired && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      Password Change Required
                    </span>
                  )}
                </div>
              </div>
              {currentUser?.role === 'moderator' && (
                <div className="flex space-x-3">
                  <button 
                    onClick={() => setShowPasswordChange(true)}
                    className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                  >
                    Change Password
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Password Change Modal */}
        {showPasswordChange && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className={`rounded-lg p-8 max-w-md w-full ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
              <h2 className={`text-2xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Change Password</h2>
              {currentUser?.passwordChangeRequired && (
                <div className={`mb-4 p-3 border rounded-lg text-sm ${isDarkMode ? 'bg-yellow-900/30 border-yellow-700 text-yellow-300' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}>
                  You must change your password before continuing.
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                  />
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                  />
                  <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Must be at least 8 characters</p>
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                  />
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={handlePasswordChange}
                  className="flex-1 px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                >
                  Change Password
                </button>
                {!currentUser?.passwordChangeRequired && (
                  <button
                    onClick={() => {
                      setShowPasswordChange(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                    className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Account Information */}
        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center">
              <Database className="h-5 w-5 text-blue-600 mr-2" />
              <h2 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Account Information</h2>
            </div>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={currentUser?.name || currentUser?.email || ''}
                  disabled
                  className={`w-full px-3 py-2 border rounded-lg ${isDarkMode ? 'bg-gray-700 border-gray-600 text-gray-400' : 'bg-gray-50 border-gray-300 text-gray-500'}`}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={currentUser?.email || ''}
                  disabled
                  className={`w-full px-3 py-2 border rounded-lg ${isDarkMode ? 'bg-gray-700 border-gray-600 text-gray-400' : 'bg-gray-50 border-gray-300 text-gray-500'}`}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Role
                </label>
                <input
                  type="text"
                  value={currentUser?.role === 'admin' ? 'Super Administrator' : 'Moderator'}
                  disabled
                  className={`w-full px-3 py-2 border rounded-lg ${isDarkMode ? 'bg-gray-700 border-gray-600 text-gray-400' : 'bg-gray-50 border-gray-300 text-gray-500'}`}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Last Login
                </label>
                <input
                  type="text"
                  value={currentUser?.timestamp ? new Date(currentUser.timestamp).toLocaleString() : 'Just now'}
                  disabled
                  className={`w-full px-3 py-2 border rounded-lg ${isDarkMode ? 'bg-gray-700 border-gray-600 text-gray-400' : 'bg-gray-50 border-gray-300 text-gray-500'}`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Security Settings */}
        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center">
              <Settings className="h-5 w-5 text-green-600 mr-2" />
              <h2 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Security Settings</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Two-Factor Authentication</h3>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Add an extra layer of security to your account</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" />
                <div className={`w-11 h-6 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-coral-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-coral-600 ${isDarkMode ? 'bg-gray-700 after:border-gray-600' : 'bg-gray-200 after:border-gray-300'}`}></div>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Email Notifications</h3>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Receive notifications about system updates</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className={`w-11 h-6 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-coral-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-coral-600 ${isDarkMode ? 'bg-gray-700 after:border-gray-600' : 'bg-gray-200 after:border-gray-300'}`}></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderActivityLogsPage = () => {
    const getActionColor = (action) => {
      if (action.includes('login')) return 'text-green-600 bg-green-50';
      if (action.includes('create')) return 'text-blue-600 bg-blue-50';
      if (action.includes('update')) return 'text-yellow-600 bg-yellow-50';
      if (action.includes('delete')) return 'text-red-600 bg-red-50';
      return 'text-gray-600 bg-gray-50';
    };

    return (
      <div className="p-4 sm:p-8">
        <div className="mb-8">
          <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Activity Logs</h1>
          <p className={`mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Monitor all administrative actions and changes</p>
        </div>

        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Activity className="h-5 w-5 text-coral-600 mr-2" />
                <h2 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Recent Activity</h2>
              </div>
              <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Last 100 actions</span>
            </div>
          </div>

          {loadingLogs ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-coral-600 mx-auto"></div>
              <p className={`mt-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Loading activity logs...</p>
            </div>
          ) : activityLogs.length === 0 ? (
            <div className="p-8 text-center">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>No activity logs yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className={isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}>
                  <tr>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Timestamp
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      User
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Action
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Entity
                    </th>
                    <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'bg-gray-800 divide-gray-700' : 'bg-white divide-gray-200'}`}>
                  {activityLogs.map((log) => (
                    <tr key={log.id} className={isDarkMode ? 'hover:bg-gray-750' : 'hover:bg-gray-50'}>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                          {log.admin_users?.name || log.admin_users?.email || 'Unknown'}
                        </div>
                        <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          {log.admin_users?.email || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        {log.table_name}
                      </td>
                      <td className={`px-6 py-4 text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        <details className="cursor-pointer">
                          <summary className="hover:text-coral-600">View details</summary>
                          <div className={`mt-2 text-xs p-2 rounded ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
                            <div><strong>Old Values:</strong></div>
                            <pre className="mb-2 overflow-x-auto">{JSON.stringify(log.old_values, null, 2)}</pre>
                            <div><strong>New Values:</strong></div>
                            <pre className="overflow-x-auto">{JSON.stringify(log.new_values, null, 2)}</pre>
                          </div>
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSettingsPage = () => (
    <div className="p-4 sm:p-8">
      <div className="mb-8">
        <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Settings</h1>
        <p className={`mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Configure your CFL Hymnal admin panel</p>
      </div>
      
      <div className="space-y-6 sm:space-y-8">
        {/* Admin User Section */}
        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center">
              <Settings className="h-5 w-5 text-coral-600 mr-2" />
              <h2 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Admin User</h2>
            </div>
          </div>
          <div className="p-6">
            <div className="flex flex-col sm:flex-row items-center sm:space-x-4 space-y-4 sm:space-y-0">
              <div className="w-16 h-16 bg-gradient-to-br from-coral-500 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xl font-bold">
                  {currentUser?.name?.charAt(0)?.toUpperCase() || currentUser?.email?.charAt(0)?.toUpperCase() || 'A'}
                </span>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {currentUser?.name || 'Admin User'}
                </h3>
                <p className={isDarkMode ? 'text-gray-400' : 'text-gray-500'}>{currentUser?.email || 'admin@cflhymnal.com'}</p>
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                  {currentUser?.role === 'admin' ? 'Super Administrator' : 'Moderator'}
                </p>
              </div>
              <button 
                onClick={openEditProfileModal}
                className="px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>

        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center">
              <Globe className="h-5 w-5 text-blue-600 mr-2" />
              <h2 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>General Settings</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Site Name
                </label>
                <input
                  type="text"
                  defaultValue="CFL Hymnal"
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  Admin Email
                </label>
                <input
                  type="email"
                  defaultValue={currentUser?.email || "admin@cflhymnal.com"}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-transparent ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                  readOnly
                />
              </div>
            </div>
          </div>
        </div>

        <div className={`rounded-lg shadow ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`px-6 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center">
              <Settings className="h-5 w-5 text-green-600 mr-2" />
              <h2 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Feature Settings</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>User Registration</h3>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Allow new users to register</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className={`w-11 h-6 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-coral-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-coral-600 ${isDarkMode ? 'bg-gray-700 after:border-gray-600' : 'bg-gray-200 after:border-gray-300'}`}></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <>
        <Head>
          <title>CFL Hymnal Admin</title>
          <meta name="description" content="CFL Hymnal Admin Panel" />
        </Head>
        <div className="min-h-screen bg-gradient-to-br from-primary-50 to-gray-100 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="mt-4 text-gray-600 font-medium">Loading admin panel...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>CFL Hymnal Admin</title>
        <meta name="description" content="CFL Hymnal Admin Panel" />
      </Head>
      
      <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        {/* Header */}
        <header className={`shadow-sm border-b transition-colors duration-200 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center">
                {/* Mobile Menu Toggle */}
                <button
                  onClick={() => setActiveMenu(activeMenu ? null : 'dashboard')}
                  className="lg:hidden p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg mr-3"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                
                <Music className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <h1 className={`text-2xl font-bold transition-colors duration-200 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>CFL Hymnal</h1>
                  <p className={`text-sm transition-colors duration-200 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Admin Panel</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                {/* Dark Mode Toggle */}
                <button
                  onClick={toggleDarkMode}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                >
                  {isDarkMode ? (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                  )}
                </button>
                
                <div className="flex items-center space-x-2">
                  <Bell className="h-5 w-5 text-gray-400" />
                  <span className="text-sm text-gray-600">Notifications</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="text-sm font-medium">Logout</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="flex flex-col lg:flex-row">
          {/* Sidebar */}
          <nav className={`w-full lg:w-64 shadow-lg min-h-screen lg:min-h-0 flex flex-col transition-colors duration-200 border-r ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} ${activeMenu ? 'lg:block' : 'hidden lg:flex'}`}>
            <div className="p-4 flex-1 overflow-y-auto">
              <ul className="space-y-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id}>
                      <button
                        onClick={() => setActiveMenu(item.id)}
                        className={`w-full flex items-center px-4 py-3 text-left rounded-lg transition-all duration-200 ${
                          activeMenu === item.id
                            ? isDarkMode 
                              ? 'bg-coral-900 text-coral-300 border-l-4 border-coral-500 font-semibold shadow-md'
                              : 'bg-coral-50 text-coral-700 border-l-4 border-coral-600 font-semibold'
                            : isDarkMode
                              ? 'text-gray-300 hover:bg-gray-700 hover:text-coral-400'
                              : 'text-gray-600 hover:bg-gray-50 hover:text-coral-600'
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
          <main className={`flex-1 overflow-y-auto transition-colors duration-200 ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} w-full`}>
            {renderPageContent()}
          </main>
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

      {/* Edit Profile Modal */}
      {showEditProfileModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-md mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Edit Profile</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={editProfileName}
                  onChange={(e) => setEditProfileName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-coral-500"
                  placeholder="Enter your name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editProfileEmail}
                  onChange={(e) => setEditProfileEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-coral-500"
                  placeholder="Enter your email"
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowEditProfileModal(false)}
                className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleEditProfile}
                className="px-4 py-2 bg-coral-600 text-white rounded-md hover:bg-coral-700 transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collections Manager Modal */}
      <CollectionsManager
        isOpen={showCollectionsManager}
        onClose={() => setShowCollectionsManager(false)}
        supabase={supabase}
      />

      {/* Themes Manager Modal */}
      <ThemesManager
        isOpen={showThemesManager}
        onClose={() => setShowThemesManager(false)}
        supabase={supabase}
      />

      <HymnScheduler
        hymns={hymns}
        isOpen={showHymnScheduler}
        onClose={() => setShowHymnScheduler(false)}
      />

      <PushNotificationsManager
        isOpen={showPushNotifications}
        onClose={() => setShowPushNotifications(false)}
      />

      {/* User Detail Modal */}
      {showUserDetailModal && selectedUserForDetail && (
        <UserDetailModal
          user={selectedUserForDetail}
          onClose={() => {
            setShowUserDetailModal(false);
            setSelectedUserForDetail(null);
          }}
          onUpdate={loadModerators}
        />
      )}
    </>
  );
}
