import { useState, useRef } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Music, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function AudioUploader({ hymnId, collection, selectedHymn, existingAudioFiles = [], onUploadSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [generatedFileName, setGeneratedFileName] = useState('');
  const [audioType, setAudioType] = useState('primary'); // 'primary' or 'secondary'
  const [audioLabel, setAudioLabel] = useState(''); // Optional label like "Choir Version"
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState(null); // 'success', 'error', null
  const [errorMessage, setErrorMessage] = useState('');
  const [showReplaceWarning, setShowReplaceWarning] = useState(false);
  const fileInputRef = useRef(null);

  // Check if hymn already has audio
  const hasExistingAudio = existingAudioFiles.length > 0;
  const hasPrimaryAudio = existingAudioFiles.some(f => f.audio_type === 'primary');
  const primaryAudio = existingAudioFiles.find(f => f.audio_type === 'primary');
  const existingAudioFile = primaryAudio?.audio_file || null;
  const secondaryCount = existingAudioFiles.filter(f => f.audio_type === 'secondary').length;
  
  // Calculate next audio order
  const getNextAudioOrder = () => {
    if (audioType === 'primary') return 1;
    // For secondary, find the highest order and add 1
    const maxOrder = existingAudioFiles.reduce((max, file) => Math.max(max, file.audio_order || 0), 0);
    return maxOrder + 1;
  };

  // Generate filename based on hymn data and audio type
  const generateFileName = (originalFile) => {
    if (!selectedHymn) {
      return originalFile.name;
    }

    const collectionName = selectedHymn.collection.replace(/\s+/g, '_');
    const number = selectedHymn.number.toString().padStart(3, '0');
    const title = selectedHymn.title
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .replace(/\s+/g, '_');
    
    // Get file extension from original file
    const ext = originalFile.name.split('.').pop() || 'mp3';
    
    // Base filename
    let filename = `${collectionName}_${number}_${title}`;
    
    // Add secondary suffix if not primary
    if (audioType === 'secondary') {
      const secNumber = secondaryCount + 1; // Next secondary number
      filename += `_SEC${secNumber}`;
    }
    
    return `${filename}.${ext}`;
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileSelect = (file) => {
    // Validate file type
    if (!file.type.startsWith('audio/')) {
      setErrorMessage('Please select an audio file');
      setUploadStatus('error');
      return;
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      setErrorMessage('File size must be less than 50MB');
      setUploadStatus('error');
      return;
    }

    setSelectedFile(file);
    
    // Auto-set audio type based on existing audio
    if (!hasPrimaryAudio) {
      setAudioType('primary');
    } else {
      setAudioType('secondary');
    }
    
    // Generate new filename based on hymn
    const newFileName = generateFileName(file);
    setGeneratedFileName(newFileName);
    console.log('🎵 Auto-generated filename:', newFileName);
    
    // Show warning if replacing primary audio
    if (audioType === 'primary' && hasPrimaryAudio) {
      setShowReplaceWarning(true);
      console.log('⚠️ Hymn already has primary audio. Showing replacement warning.');
    }
    
    setUploadStatus(null);
    setErrorMessage('');
  };

  const handleUpload = async (replaceExisting = false) => {
    if (!selectedFile) return;

    // Enforce: Cannot upload secondary audio without a primary
    if (audioType === 'secondary' && !hasPrimaryAudio) {
      setUploadStatus('error');
      setErrorMessage('⚠️ You must upload a Primary audio first before adding Secondary versions.');
      return;
    }

    // If trying to upload primary audio and one already exists, show warning
    if (audioType === 'primary' && hasPrimaryAudio && !replaceExisting) {
      setShowReplaceWarning(true);
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadStatus(null);
    setShowReplaceWarning(false);

    try {
      // Read file as base64
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64Data = reader.result;

          // Simulate progress (since we can't track real upload progress with fetch)
          const progressInterval = setInterval(() => {
            setUploadProgress((prev) => {
              if (prev >= 90) return 90;
              return prev + 10;
            });
          }, 200);

          // Use generated filename if available, otherwise use original
          const finalFileName = generatedFileName || selectedFile.name;
          console.log('📤 Uploading as:', finalFileName);

          // If replacing existing audio, delete the old file first
          if (replaceExisting && existingAudioFile) {
            console.log('🗑️ Deleting old audio file:', existingAudioFile);
            try {
              await fetch('/api/delete-audio', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  fileName: existingAudioFile,
                }),
              });
              console.log('✅ Old audio file deleted');
            } catch (deleteError) {
              console.warn('⚠️ Failed to delete old audio:', deleteError);
              // Continue with upload even if delete fails
            }
          }

          // Prepare upload payload - ensure all values are primitive types
          const uploadPayload = {
            fileName: String(finalFileName),
            fileData: String(base64Data),
            contentType: String(selectedFile.type || 'audio/mpeg'),
            hymnId: Number(hymnId) || null,
            collection: String(collection || ''),
            audioType: String(audioType),
            audioOrder: Number(getNextAudioOrder()),
            audioLabel: String(audioLabel || (audioType === 'primary' ? 'Original' : `Secondary ${secondaryCount + 1}`)),
            isReplacement: Boolean(replaceExisting)
          };

          console.log('📤 Uploading with payload:', {
            fileName: uploadPayload.fileName,
            contentType: uploadPayload.contentType,
            hymnId: uploadPayload.hymnId,
            audioType: uploadPayload.audioType,
            audioOrder: uploadPayload.audioOrder,
            audioLabel: uploadPayload.audioLabel
          });

          let jsonPayload;
          try {
            jsonPayload = JSON.stringify(uploadPayload);
          } catch (stringifyError) {
            console.error('❌ JSON stringify error:', stringifyError);
            throw new Error('Failed to prepare upload data: ' + stringifyError.message);
          }

          const response = await fetch('/api/upload-audio', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: jsonPayload,
          });

          clearInterval(progressInterval);
          setUploadProgress(100);

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || 'Upload failed');
          }

          setUploadStatus('success');
          setErrorMessage('');

          // Call success callback with sanitized result
          if (onUploadSuccess) {
            try {
              // Sanitize result to avoid circular reference errors
              const sanitizedResult = {
                success: true,
                url: result?.url || '',
                fileName: result?.fileName || finalFileName,
                audioType: audioType,
                audioOrder: getNextAudioOrder(),
                message: result?.message || 'Upload successful'
              };
              
              console.log('✅ Calling onUploadSuccess with:', sanitizedResult);
              onUploadSuccess(sanitizedResult);
            } catch (callbackError) {
              console.error('❌ Error in onUploadSuccess callback:', callbackError);
              // Don't let callback errors affect upload success
            }
          }

          // Reset after 3 seconds
          setTimeout(() => {
            setSelectedFile(null);
            setGeneratedFileName('');
            setUploadStatus(null);
            setUploadProgress(0);
          }, 3000);
        } catch (error) {
          console.error('Upload error:', error.message || String(error));
          setUploadStatus('error');
          setErrorMessage(error.message || 'Failed to upload file');
        } finally {
          setUploading(false);
        }
      };

      reader.onerror = (error) => {
        console.error('File read error:', error.message || String(error));
        setUploadStatus('error');
        setErrorMessage('Failed to read file');
        setUploading(false);
      };

      reader.readAsDataURL(selectedFile);
    } catch (error) {
      console.error('Upload initialization error:', error.message || String(error));
      setUploadStatus('error');
      setErrorMessage(error.message || 'Failed to upload file');
      setUploading(false);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setGeneratedFileName('');
    setUploadStatus(null);
    setErrorMessage('');
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
      {/* Existing Audio Files */}
      {hasExistingAudio && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-3 flex items-center">
            <Music className="w-5 h-5 mr-2" />
            Existing Audio Files ({existingAudioFiles.length})
          </h4>
          <div className="space-y-2">
            {existingAudioFiles.map((audio, index) => (
              <div key={audio.id || index} className="flex items-center justify-between p-2 bg-white rounded border border-blue-100">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      audio.audio_type === 'primary' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {audio.audio_type === 'primary' ? '🎵 Primary' : `🎼 Secondary ${audio.audio_order - 1}`}
                    </span>
                    {audio.audio_label && (
                      <span className="text-sm text-gray-600 italic">"{audio.audio_label}"</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-700 mt-1 font-mono">{audio.audio_file}</p>
                </div>
                <button
                  onClick={async () => {
                    if (window.confirm(`Delete this audio file?\n\n${audio.audio_file}\n\nThis action cannot be undone.`)) {
                      try {
                        // Delete from R2
                        await fetch('/api/delete-audio', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ fileName: audio.audio_file }),
                        });
                        
                        // Delete from database
                        await supabase
                          .from('hymn_audio_files')
                          .delete()
                          .eq('id', audio.id);
                        
                        // Refresh by calling parent
                        if (onUploadSuccess) {
                          onUploadSuccess({ deleted: true });
                        }
                      } catch (error) {
                        alert('Failed to delete audio: ' + error.message);
                      }
                    }
                  }}
                  className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                  title="Delete this audio"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audio Type & Label Selector */}
      {!selectedFile && selectedHymn && (
        <div className="mb-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Audio Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Audio Type
              </label>
              <select
                value={audioType}
                onChange={(e) => setAudioType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-coral-500"
              >
                <option value="primary" disabled={hasPrimaryAudio}>
                  🎵 Primary {hasPrimaryAudio ? '(Already exists)' : ''}
                </option>
                <option value="secondary" disabled={!hasPrimaryAudio}>
                  🎼 Secondary (SEC{secondaryCount + 1}) {!hasPrimaryAudio ? '(Requires Primary first)' : ''}
                </option>
              </select>
              {hasPrimaryAudio && audioType === 'primary' && (
                <p className="text-xs text-orange-600 mt-1">
                  ⚠️ This will replace the existing primary audio
                </p>
              )}
              {!hasPrimaryAudio && (
                <p className="text-xs text-blue-600 mt-1">
                  ℹ️ Upload a Primary audio first. Secondary versions can be added after.
                </p>
              )}
            </div>

            {/* Audio Label */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Audio Label (Optional)
              </label>
              <input
                type="text"
                value={audioLabel}
                onChange={(e) => setAudioLabel(e.target.value)}
                placeholder={audioType === 'primary' ? 'Original' : 'e.g., Choir Version, Spanish'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-coral-500 focus:border-coral-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Helps users identify different versions
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Drag and Drop Area */}
      {!selectedFile && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all
            ${isDragging 
              ? 'border-coral-500 bg-coral-50' 
              : 'border-gray-300 hover:border-coral-400 hover:bg-gray-50'
            }
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <Music className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-lg font-medium text-gray-700 mb-2">
            Drop audio file here or click to browse
          </p>
          <p className="text-sm text-gray-500">
            Supports MP3, WAV, OGG, etc. (Max 50MB)
          </p>
        </div>
      )}

      {/* Selected File */}
      {selectedFile && !uploading && uploadStatus !== 'success' && (
        <div className="border border-gray-300 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <Music className="w-8 h-8 text-coral-600" />
              <div className="flex-1">
                <p className="font-medium text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
                {generatedFileName && generatedFileName !== selectedFile.name && (
                  <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                    <p className="text-xs text-green-800 font-medium">
                      Will be renamed to {audioType === 'secondary' ? `(Secondary Audio ${secondaryCount + 1})` : '(Primary Audio)'}:
                    </p>
                    <p className="text-sm text-green-900 font-mono break-all">{generatedFileName}</p>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={handleRemoveFile}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Replacement Warning */}
          {showReplaceWarning && hasExistingAudio && (
            <div className="mb-4 p-4 bg-orange-50 border border-orange-300 rounded-lg">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-orange-900 mb-1">Replace Existing Audio?</h4>
                  <p className="text-sm text-orange-800 mb-2">
                    This hymn already has an audio file: <code className="bg-orange-100 px-1 py-0.5 rounded text-xs">{existingAudioFile}</code>
                  </p>
                  <p className="text-sm text-orange-800 mb-3">
                    Uploading will <strong>permanently delete</strong> the old audio and replace it with the new one.
                  </p>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => handleUpload(true)}
                      className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center text-sm font-medium"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Yes, Replace Audio
                    </button>
                    <button
                      onClick={() => {
                        setShowReplaceWarning(false);
                        handleRemoveFile();
                      }}
                      className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Normal Upload Button */}
          {!showReplaceWarning && (
            <button
              onClick={handleUpload}
              className="w-full px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors flex items-center justify-center"
            >
              <Upload className="w-5 h-5 mr-2" />
              {audioType === 'primary' && hasPrimaryAudio 
                ? 'Replace Primary Audio on Cloudflare R2' 
                : audioType === 'secondary' 
                  ? `Upload Secondary Audio (SEC${secondaryCount + 1}) to Cloudflare R2`
                  : 'Upload Primary Audio to Cloudflare R2'}
            </button>
          )}
        </div>
      )}

      {/* Uploading Progress */}
      {uploading && (
        <div className="border border-gray-300 rounded-lg p-4">
          <div className="flex items-center space-x-3 mb-4">
            <Music className="w-8 h-8 text-coral-600" />
            <div className="flex-1">
              <p className="font-medium text-gray-900">{selectedFile.name}</p>
              <p className="text-sm text-gray-500">
                Uploading {audioType === 'secondary' ? `Secondary Audio (SEC${secondaryCount + 1})` : 'Primary Audio'} to Cloudflare R2...
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
            <div
              className="bg-coral-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-sm text-gray-500 text-center">{uploadProgress}%</p>
        </div>
      )}

      {/* Success Message */}
      {uploadStatus === 'success' && (
        <div className="border border-green-300 bg-green-50 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div>
              <p className="font-medium text-green-900">Upload Successful!</p>
              <p className="text-sm text-green-700">
                File uploaded to Cloudflare R2 successfully
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {uploadStatus === 'error' && (
        <div className="border border-red-300 bg-red-50 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <AlertCircle className="w-8 h-8 text-red-600" />
            <div className="flex-1">
              <p className="font-medium text-red-900">Upload Failed</p>
              <p className="text-sm text-red-700">{errorMessage}</p>
            </div>
            <button
              onClick={handleRemoveFile}
              className="p-2 hover:bg-red-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-red-600" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

