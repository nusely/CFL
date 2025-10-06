# Testing Checklist for CFL Hymnal Enhancements

## ✅ Before Testing
- [ ] Run `npm install` to ensure all dependencies are installed
- [ ] Start development server: `npm start --reset-cache`
- [ ] Open app on device or emulator

---

## 1. Typography & Hierarchy

### Visual Tests:
- [ ] Check hymn detail screen - lyrics should be easy to read
- [ ] Verify heading sizes follow clear hierarchy (larger = more important)
- [ ] Test on different screen sizes
- [ ] Check line spacing in verses vs. headings
- [ ] Verify all text is properly aligned

### Acceptance Criteria:
- Hymn lyrics use relaxed line height (1.6)
- Headings are clearly distinguishable
- No text is cut off or overlapping
- Consistent spacing throughout app

---

## 2. Smooth Animations

### Test Cases:
- [ ] Navigate to Search screen - cards should fade in
- [ ] Open hymn detail - content should slide in
- [ ] Open audio player - should slide up smoothly
- [ ] Close audio player - should slide down smoothly
- [ ] Scroll through search results - smooth transitions
- [ ] Navigate between tabs - smooth transitions

### Acceptance Criteria:
- All animations run at 60 FPS
- No jank or stuttering
- Animations complete in appropriate time
- Native driver used (check console warnings)

---

## 3. Loading States

### Test Cases:
- [ ] Search for hymns - spinner appears while loading
- [ ] Type in search - "Loading suggestions..." appears
- [ ] Play audio - loading state shows before playback
- [ ] Download audio - progress indicator visible
- [ ] Load hymn detail - loading state if needed

### Acceptance Criteria:
- Loading indicators appear immediately
- Clear visual feedback for all async operations
- Loading states dismiss when complete
- No hanging loading states

---

## 4. App Icon

### Test Cases:
- [ ] Check home screen icon
- [ ] Verify icon in app switcher
- [ ] Check splash screen
- [ ] Verify icon in notifications (if applicable)

### Acceptance Criteria:
- icons.png is used as app icon
- Icon is clear and recognizable
- No default Expo icon visible
- Icon works on both iOS and Android

---

## 5. Audio Player UI

### Test Cases:
- [ ] Open hymn with audio
- [ ] Tap play button
- [ ] Verify player slides up from bottom
- [ ] Check hymn title and number display
- [ ] Test play/pause button
- [ ] Drag progress slider
- [ ] Verify time display updates
- [ ] Check waveform animation
- [ ] Tap close button
- [ ] Verify audio continues after closing

### Acceptance Criteria:
- Player appears smoothly
- All controls work correctly
- Time display is accurate
- Seeking works properly
- UI is responsive and beautiful
- Close button works

---

## 6. Audio Controls

### Test Cases:
- [ ] Play audio from list
- [ ] Pause using player control
- [ ] Resume from pause
- [ ] Seek to middle of hymn
- [ ] Seek to end
- [ ] Play different hymn (switches correctly)
- [ ] Test with downloaded audio
- [ ] Test with streamed audio

### Acceptance Criteria:
- Play/pause works instantly
- Seeking is accurate
- Time display matches playback
- Volume controls work (if implemented)
- No audio glitches

---

## 7. Search Suggestions & Autocomplete

### Test Cases:
- [ ] Open search screen
- [ ] Verify recent searches appear (if any)
- [ ] Type "grace" - suggestions appear
- [ ] Type "master" - suggestions appear
- [ ] Tap a suggestion - navigates/searches correctly
- [ ] Clear recent searches
- [ ] Type 2 characters - suggestions load
- [ ] Type 1 character - no suggestions
- [ ] Verify loading indicator
- [ ] Test suggestion types (title, theme, author)

### Acceptance Criteria:
- Suggestions appear after 2+ characters
- Loading indicator shows while fetching
- Recent searches work correctly
- Tapping suggestion performs correct action
- Clear button removes all recent searches
- Suggestions are relevant to query

---

## 8. Social Sharing

### Test Cases:
- [ ] Open hymn detail
- [ ] Tap share button
- [ ] Verify share sheet appears
- [ ] Check shared text format
- [ ] Verify includes: title, number, verses, chorus
- [ ] Verify includes: themes, author, CFL branding
- [ ] Verify includes: website link and hashtags
- [ ] Test sharing to WhatsApp
- [ ] Test sharing to Notes/Messages
- [ ] Test sharing to social media
- [ ] Verify error handling (cancel share)

### Acceptance Criteria:
- Share button works
- Formatted text is beautiful
- All required elements present:
  - 🎵 Hymn title
  - 📖 Collection and number
  - ✍️ Author
  - 📜 Verses (3 max)
  - 🎶 Chorus
  - 🏷️ Themes
  - 📱 CFL branding
  - 🌐 Website link
  - #Hashtags
- Works with all sharing apps
- Error handling works

---

## 9. Better Caching

### Test Cases:
- [ ] Search for "grace" - note speed
- [ ] Search for "grace" again - should be faster
- [ ] Search for different terms
- [ ] Clear app cache (if feature available)
- [ ] Verify cache size stays under limit
- [ ] Test offline search (after caching)
- [ ] Check recent searches persist

### Acceptance Criteria:
- Repeated searches are faster
- Cache persists between app restarts
- Cache size doesn't exceed 50MB
- Old cache entries expire correctly
- Search results are accurate (not stale)

### Performance Benchmarks:
- First search: ~100-500ms
- Cached search: ~10-50ms
- Suggestion load: ~50-200ms
- Cached suggestion: ~5-20ms

---

## 10. Integration Tests

### Complete User Flows:
- [ ] **Flow 1**: Open app → Search → Select hymn → Play audio → Share
  - All animations smooth
  - All features work together
  - No crashes or errors

- [ ] **Flow 2**: Open app → View favorites → Play hymn → Add to offline
  - Favorite system works
  - Download works
  - Audio plays offline

- [ ] **Flow 3**: Search with suggestions → Tap suggestion → Read hymn → Share
  - Suggestions work
  - Navigation correct
  - Sharing works

- [ ] **Flow 4**: Recent searches → Tap recent → View hymn → Play audio
  - Recent searches work
  - Playback works
  - UI responsive

### Acceptance Criteria:
- All features work together seamlessly
- No memory leaks
- No crashes
- Smooth user experience throughout

---

## 11. Cross-Platform Tests

### iOS:
- [ ] All animations work
- [ ] Audio player works
- [ ] Sharing works with iOS apps
- [ ] Icon displays correctly
- [ ] Typography renders properly

### Android:
- [ ] All animations work
- [ ] Audio player works
- [ ] Sharing works with Android apps
- [ ] Icon displays correctly
- [ ] Typography renders properly
- [ ] System navigation doesn't interfere

### Acceptance Criteria:
- Feature parity on both platforms
- No platform-specific bugs
- Consistent UI on both platforms

---

## 12. Performance Tests

### Metrics to Check:
- [ ] App startup time
- [ ] Search response time
- [ ] Animation frame rate
- [ ] Memory usage
- [ ] Cache efficiency
- [ ] Audio loading time

### Benchmarks:
- Startup: < 3 seconds
- Search (first): < 500ms
- Search (cached): < 50ms
- Animations: 60 FPS
- Memory: < 150MB
- Cache hit rate: > 70% for repeated searches

---

## 13. Error Handling Tests

### Test Error Cases:
- [ ] No internet connection
- [ ] Invalid audio URL
- [ ] Failed audio download
- [ ] Sharing cancelled
- [ ] Cache full
- [ ] Invalid search query

### Acceptance Criteria:
- User-friendly error messages
- App doesn't crash
- Graceful degradation
- Clear next steps for user

---

## 14. Accessibility Tests

### Check:
- [ ] All buttons have accessible labels
- [ ] Text contrast is sufficient
- [ ] Font sizes are readable
- [ ] Touch targets are large enough (44x44 min)
- [ ] Screen reader compatible (if applicable)

---

## 15. Edge Cases

### Test:
- [ ] Very long hymn titles
- [ ] Hymns with no audio
- [ ] Hymns with no chorus
- [ ] Hymns with many verses (> 10)
- [ ] Empty search results
- [ ] Slow internet connection
- [ ] No recent searches
- [ ] Full cache
- [ ] Low storage space

---

## Bug Report Template

If you find any issues, document them as follows:

### Bug Report Format:
```
**Title**: Brief description of the issue

**Steps to Reproduce**:
1. Step one
2. Step two
3. ...

**Expected Behavior**:
What should happen

**Actual Behavior**:
What actually happens

**Device/OS**:
- Device: iPhone 12 / Samsung Galaxy S21
- OS: iOS 16 / Android 12
- App Version: 1.0.0

**Screenshots/Videos**:
(if applicable)

**Console Errors**:
(if any)

**Severity**:
- Critical (app crashes)
- Major (feature doesn't work)
- Minor (UI issue)
- Trivial (cosmetic)
```

---

## ✅ Final Checklist

Before marking complete:
- [ ] All features tested
- [ ] All bugs documented
- [ ] Performance acceptable
- [ ] UI/UX polished
- [ ] Cross-platform verified
- [ ] Error handling works
- [ ] Documentation updated
- [ ] Ready for production

---

## Sign-Off

### Tested By: _______________
### Date: _______________
### Platform: iOS / Android / Both
### Result: Pass / Fail / Needs Work
### Notes:

---

## Next Steps After Testing

1. **If Pass**: Proceed with production build
2. **If Needs Work**: Fix issues and retest
3. **If Fail**: Review critical bugs and fix

---

Happy Testing! 🎉
