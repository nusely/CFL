# CFL Hymnal Admin Panel - Feature Documentation

## 🎯 Overview
The CFL Hymnal Admin Panel is a comprehensive content management system designed specifically for managing the CFL Hymnal application. It provides powerful tools for hymn management, user administration, and analytics.

---

## 🔐 Authentication System

### Login Credentials
- **Admin Email:** `admin@cflhymnal.com`
- **Password:** `@Cimon$1tista`
- **Access URL:** `http://localhost:3000/login`

### Security Features
- ✅ Session-based authentication using localStorage
- ✅ Auto-redirect to login for unauthorized access
- ✅ Logout functionality in header
- ✅ No public signup - admin-only access
- ❌ No email verification required
- ❌ No password reset functionality (by design)

---

## 👥 User Management

### Roles
1. **Super Administrator** (You)
   - Full access to all features
   - Can create/delete moderators
   - Manages all content

2. **Moderators** (Created by Admin)
   - Can edit hymns
   - Can manage content
   - Cannot manage other users
   - Cannot access settings

### Adding Moderators
1. Navigate to **Users** page
2. Click **"Add Moderator"** button
3. Fill in:
   - Full Name
   - Email Address
   - Default Password (moderator can change later)
4. Click **"Add Moderator"**

### Managing Moderators
- View all moderators in a list
- Edit moderator details
- Remove moderators
- See creation date and status

---

## 📊 Advanced Analytics Dashboard

### Key Metrics
1. **Total Hymns** - Complete collection count
2. **Audio Coverage** - Percentage of hymns with audio
3. **Collections** - Number of active collections
4. **Users** - Total app users count

### Visualizations

#### 1. Collection Distribution
- Bar chart showing hymns per collection (LIS, TAB, HYMN B, OTHERS)
- Percentage breakdown
- Actual counts

#### 2. Audio Coverage
- Visual breakdown of hymns with/without audio
- Color-coded (Green = With Audio, Red = Without Audio)
- Percentage calculations

#### 3. Top 10 Themes
- Most popular themes across all hymns
- Ranked by frequency
- Count display for each theme

---

## 📖 Hymns Management

### Collections
- **LIS** - Life in the Son hymns
- **TAB** - Ewe language hymns
- **HYMN B** - Additional hymnal
- **OTHERS** - Miscellaneous hymns (400+ hymns)

### Features
✅ **Pagination** - 50 hymns per page
✅ **Search** - Search by title, number, author, composer, themes
✅ **Filtering** - Filter by collection
✅ **Sorting** - Sort by number, title, or date added
✅ **Collection Tabs** - Quick filter by collection with counts
✅ **Add Single Hymn** - Form-based hymn creation
✅ **Bulk Upload** - JSON-based bulk import
✅ **Edit Hymns** - Full editing capabilities
✅ **Delete Hymns** - Remove individual hymns

### Bulk Upload Format (JSON)
```json
[
  {
    "number": "1",
    "title": "Hymn Title",
    "collection": "LIS",
    "author": "Author Name",
    "composer": "Composer Name",
    "key": "D",
    "verses": [
      {
        "number": 1,
        "text": "Verse text here..."
      }
    ],
    "chorus": {
      "text": "Chorus text here..."
    },
    "themes": ["Faith", "Hope"],
    "hasAudio": true,
    "audioFile": "LIS_001_Hymn_Title.mp3"
  }
]
```

---

## 🎵 Audio Management

### Features
- View audio statistics
- Upload single audio files
- Bulk audio upload
- Audio analytics
- Storage management

### Stats Tracked
- Hymns with audio
- Missing audio count
- Audio coverage percentage
- Total storage used

---

## 🎨 Design System

### Color Scheme
- **Primary:** Coral Red (#FF6B6B / coral-600)
- **Accent:** Pink gradient
- **Success:** Green (#22c55e)
- **Warning:** Yellow
- **Danger:** Red (#ef4444)
- **Neutral:** Gray scale

### UI Components
- Modern cards with hover effects
- Smooth transitions
- Responsive grid layouts
- Modal dialogs
- Progress bars
- Status badges

---

## 🔧 Technical Details

### Tech Stack
- **Framework:** Next.js 14
- **UI:** Tailwind CSS 3.4.x
- **Database:** Supabase (PostgreSQL)
- **Icons:** Lucide React
- **Charts:** Recharts (for future enhancements)

### File Structure
```
admin-panel/
├── pages/
│   ├── index.js          # Main dashboard
│   ├── login.js          # Login page
│   ├── _app.js           # App wrapper
│   └── hymns.js          # Dedicated hymns page
├── components/
│   ├── AddHymnModal.js
│   ├── BulkUploadModal.js
│   └── HymnEditor.js
├── lib/
│   └── supabase.js       # Supabase client
└── styles/
    └── globals.css       # Global styles
```

---

## 🚀 Running the Admin Panel

### Development
```bash
cd hymn-app/admin-panel
npm install
npm run dev
```

### Build for Production
```bash
npm run build
npm start
```

### Access
- Development: `http://localhost:3000`
- Production: `https://admin.cflhymnal.com` (when configured)

---

## ✅ Completed Features

1. ✅ **Authentication & Login System**
2. ✅ **Moderator Management**
3. ✅ **Advanced Analytics with Charts**
4. ✅ **Hymns Management (CRUD)**
5. ✅ **Bulk Upload with JSON**
6. ✅ **Collection Management**
7. ✅ **Search & Filter System**
8. ✅ **Pagination**
9. ✅ **Audio Management Section**
10. ✅ **Coral Red Theme**
11. ✅ **Fixed OTHERS Collection Count**
12. ✅ **Responsive Design**
13. ✅ **Logout Functionality**

---

## 📋 Pending Features

1. ⏳ **Domain Configuration** (cflhymnal.com)
2. ⏳ **Moderator Login Integration**
3. ⏳ **Password Change Functionality**
4. ⏳ **Email Notifications**
5. ⏳ **Activity Logs**
6. ⏳ **Advanced Audio Upload**

---

## 📝 Notes

### Important Points
- No email verification required for moderators
- Admin sets default passwords for moderators
- Moderators can change their password after first login
- No public signup functionality
- OTHERS collection supports case-insensitive matching
- All data syncs with Supabase in real-time

### Browser Support
- Chrome (recommended)
- Firefox
- Safari
- Edge

---

## 🆘 Support & Issues

If you encounter any issues:
1. Check browser console for errors
2. Verify Supabase connection
3. Clear localStorage and login again
4. Restart the development server

---

**Last Updated:** October 6, 2025
**Version:** 1.0.0
**Maintained by:** CFL Hymnal Development Team

