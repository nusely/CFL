import { useState, useRef } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Music } from 'lucide-react';

export default function AudioUploader({ hymnId, collection, onUploadSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState(null); // 'success', 'error', null
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef(null);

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
    setUploadStatus(null);
    setErrorMessage('');
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadStatus(null);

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

          const response = await fetch('/api/upload-audio', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              fileName: selectedFile.name,
              fileData: base64Data,
              contentType: selectedFile.type,
              hymnId,
              collection,
            }),
          });

          clearInterval(progressInterval);
          setUploadProgress(100);

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || 'Upload failed');
          }

          setUploadStatus('success');
          setErrorMessage('');

          // Call success callback
          if (onUploadSuccess) {
            onUploadSuccess(result);
          }

          // Reset after 3 seconds
          setTimeout(() => {
            setSelectedFile(null);
            setUploadStatus(null);
            setUploadProgress(0);
          }, 3000);
        } catch (error) {
          console.error('Upload error:', error);
          setUploadStatus('error');
          setErrorMessage(error.message || 'Failed to upload file');
        } finally {
          setUploading(false);
        }
      };

      reader.onerror = () => {
        setUploadStatus('error');
        setErrorMessage('Failed to read file');
        setUploading(false);
      };

      reader.readAsDataURL(selectedFile);
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus('error');
      setErrorMessage(error.message || 'Failed to upload file');
      setUploading(false);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setUploadStatus(null);
    setErrorMessage('');
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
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
              <div>
                <p className="font-medium text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              onClick={handleRemoveFile}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          <button
            onClick={handleUpload}
            className="w-full px-4 py-2 bg-coral-600 text-white rounded-lg hover:bg-coral-700 transition-colors flex items-center justify-center"
          >
            <Upload className="w-5 h-5 mr-2" />
            Upload to Cloudflare R2
          </button>
        </div>
      )}

      {/* Uploading Progress */}
      {uploading && (
        <div className="border border-gray-300 rounded-lg p-4">
          <div className="flex items-center space-x-3 mb-4">
            <Music className="w-8 h-8 text-coral-600" />
            <div className="flex-1">
              <p className="font-medium text-gray-900">{selectedFile.name}</p>
              <p className="text-sm text-gray-500">Uploading to Cloudflare R2...</p>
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

