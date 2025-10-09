import AsyncStorage from '@react-native-async-storage/async-storage';

class HymnOfTheDayService {
  constructor() {
    this.HYMN_OF_THE_DAY_KEY = 'hymn_of_the_day';
    this.LAST_UPDATE_KEY = 'hymn_of_the_day_last_update';
  }

  // Generate a consistent hymn of the day based on the current date
  async getHymnOfTheDay(hymns) {
    try {
      // Safety check - return null if no hymns or empty array
      if (!hymns || hymns.length === 0) {
        console.log('No hymns available for hymn of the day');
        return null;
      }

      const today = new Date().toDateString();
      const storedDate = await AsyncStorage.getItem(this.LAST_UPDATE_KEY);
      
      // If we already have today's hymn, return it
      if (storedDate === today) {
        const storedHymnId = await AsyncStorage.getItem(this.HYMN_OF_THE_DAY_KEY);
        const hymn = hymns.find(h => h && h.id && h.id.toString() === storedHymnId);
        if (hymn) {
          return hymn;
        }
      }

      // Generate new hymn of the day
      const hymnOfTheDay = this.generateHymnOfTheDay(hymns, today);
      
      // Store for today (only if hymn has valid ID)
      if (hymnOfTheDay && hymnOfTheDay.id) {
        await AsyncStorage.setItem(this.HYMN_OF_THE_DAY_KEY, hymnOfTheDay.id.toString());
        await AsyncStorage.setItem(this.LAST_UPDATE_KEY, today);
      }
      
      return hymnOfTheDay;
    } catch (error) {
      console.error('Error getting hymn of the day:', error);
      // Fallback to random hymn
      return this.getRandomHymn(hymns);
    }
  }

  // Generate a consistent hymn based on date
  generateHymnOfTheDay(hymns, dateString) {
    // Safety check
    if (!hymns || hymns.length === 0) {
      return null;
    }
    
    // Use date string as seed for consistent selection
    const seed = this.stringToSeed(dateString);
    const randomIndex = seed % hymns.length;
    return hymns[randomIndex];
  }

  // Convert string to number for consistent seeding
  stringToSeed(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Get a completely random hymn (for shuffle button)
  getRandomHymn(hymns) {
    if (!hymns || hymns.length === 0) {
      return null;
    }
    const randomIndex = Math.floor(Math.random() * hymns.length);
    return hymns[randomIndex];
  }

  // Get multiple random hymns for suggestions
  getRandomHymns(hymns, count = 5) {
    if (!hymns || hymns.length === 0) {
      return [];
    }
    const shuffled = [...hymns].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  // Get hymns by specific theme (for theme-based suggestions)
  getHymnsByTheme(hymns, theme) {
    return hymns.filter(hymn => 
      hymn.themes && hymn.themes.includes(theme)
    );
  }

  // Get hymns with audio (for audio-focused suggestions)
  getHymnsWithAudio(hymns) {
    return hymns.filter(hymn => hymn.hasAudio);
  }

  // Get popular hymns (based on themes that appear most frequently)
  getPopularHymns(hymns, count = 10) {
    const themeCounts = {};
    
    // Count theme occurrences
    hymns.forEach(hymn => {
      if (hymn.themes) {
        hymn.themes.forEach(theme => {
          themeCounts[theme] = (themeCounts[theme] || 0) + 1;
        });
      }
    });

    // Sort themes by popularity
    const popularThemes = Object.entries(themeCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([theme]) => theme);

    // Get hymns from popular themes
    const popularHymns = hymns.filter(hymn =>
      hymn.themes && hymn.themes.some(theme => popularThemes.includes(theme))
    );

    return popularHymns.slice(0, count);
  }

  // Format hymn of the day for sharing
  formatHymnOfTheDayForSharing(hymn) {
    const today = new Date();
    const dateString = today.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });

    return `**${hymn.title}** - Hymn of the Day\n${hymn.collection} #${hymn.number}\n\nToday, ${dateString}\n\nVerse 1:\n${hymn.verses?.[0]?.text || ''}\n\n${hymn.chorus?.text ? `Chorus:\n${hymn.chorus.text}\n\n` : ''}Themes: ${hymn.themes?.join(', ') || 'N/A'}\n\nShared from CFL Hymnal App - Hymn of the Day`;
  }

  // Get hymn of the day history (last 7 days)
  async getHymnOfTheDayHistory(hymns) {
    try {
      const history = [];
      const today = new Date();
      
      for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);
        const dateString = date.toDateString();
        
        const hymn = this.generateHymnOfTheDay(hymns, dateString);
        history.push({
          date: dateString,
          hymn: hymn,
          isToday: i === 0,
        });
      }
      
      return history;
    } catch (error) {
      console.error('Error getting hymn of the day history:', error);
      return [];
    }
  }
}

// Export singleton instance
export default new HymnOfTheDayService();
