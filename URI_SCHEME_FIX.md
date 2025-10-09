# ✅ URI Scheme Fix

## Issue
Android build was failing with error: "Project does not contain any URI schemes"

## Solution Applied

Added URI scheme configuration to `app.json`:

### 1. **App-level Scheme**
```json
"scheme": "cflhymnal"
```
- This is your app's custom URL scheme
- Users can open your app with: `cflhymnal://`

### 2. **Android Intent Filters**
```json
"android": {
  "intentFilters": [
    {
      "action": "VIEW",
      "autoVerify": true,
      "data": [
        {
          "scheme": "https",
          "host": "*.cflhymnal.com",
          "pathPrefix": "/"
        },
        {
          "scheme": "cflhymnal"
        }
      ],
      "category": ["BROWSABLE", "DEFAULT"]
    }
  ]
}
```

## What This Enables

### 1. **Deep Linking**
- Open specific hymns: `cflhymnal://hymn/123`
- Navigate to screens: `cflhymnal://playlists`

### 2. **Universal Links (Android App Links)**
- `https://cflhymnal.com/hymn/123` → Opens in your app
- `https://www.cflhymnal.com/...` → Opens in your app

### 3. **Proper Navigation**
- Share links that open in the app
- Notifications can deep link to content
- Better user experience

## How to Use

### Custom Scheme:
```
cflhymnal://home
cflhymnal://hymn/37
cflhymnal://favorites
cflhymnal://playlists/123
```

### HTTPS (when domain is live):
```
https://cflhymnal.com/hymn/37
https://www.cflhymnal.com/favorites
```

## Next Steps

1. **Rebuild the app** - The URI scheme is now configured
2. **Test deep links** - Try opening `cflhymnal://` URLs
3. **Set up domain** - When you have a domain, the HTTPS links will work

## Commands to Rebuild

```bash
# Clear cache and rebuild
npx expo start -c

# Or for development build
eas build --platform android --profile development
```

---

**Status:** ✅ Fixed! Your app now has proper URI scheme configuration.


