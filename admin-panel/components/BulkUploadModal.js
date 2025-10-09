import { useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, X, Download, Info } from 'lucide-react';

const BulkUploadModal = ({ isOpen, onClose, onUpload }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [validationResults, setValidationResults] = useState(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const validateHymnData = (hymns) => {
    const errors = [];
    const warnings = [];
    const validHymns = [];

    hymns.forEach((hymn, index) => {
      const hymnErrors = [];
      const hymnWarnings = [];

      // Required fields validation
      if (!hymn.title || hymn.title.trim() === '') {
        hymnErrors.push('Title is required');
      }
      if (!hymn.number || hymn.number.toString().trim() === '') {
        hymnErrors.push('Number is required');
      }
      if (!hymn.collection || hymn.collection.trim() === '') {
        hymnErrors.push('Collection is required');
      }

      // Optional but recommended fields
      if (!hymn.verses || !Array.isArray(hymn.verses) || hymn.verses.length === 0) {
        hymnWarnings.push('No verses provided');
      }
      if (!hymn.themes || !Array.isArray(hymn.themes) || hymn.themes.length === 0) {
        hymnWarnings.push('No themes provided');
      }

      // Collection validation
      const validCollections = ['LIS', 'TAB', 'HYMN_B', 'OTHERS'];
      if (hymn.collection && !validCollections.includes(hymn.collection)) {
        hymnErrors.push(`Invalid collection. Must be one of: ${validCollections.join(', ')}`);
      }

      // Number validation
      if (hymn.number && isNaN(parseInt(hymn.number))) {
        hymnErrors.push('Number must be a valid integer');
      }

      if (hymnErrors.length > 0) {
        errors.push({
          index: index + 1,
          title: hymn.title || 'Untitled',
          errors: hymnErrors,
          warnings: hymnWarnings
        });
      } else {
        validHymns.push({
          ...hymn,
          index: index + 1,
          warnings: hymnWarnings
        });
      }
    });

    return {
      valid: validHymns,
      invalid: errors,
      totalValid: validHymns.length,
      totalInvalid: errors.length,
      totalWarnings: errors.reduce((sum, item) => sum + item.warnings.length, 0) + 
                    validHymns.reduce((sum, item) => sum + item.warnings.length, 0)
    };
  };

  const handleFileUpload = (file) => {
    if (!file) return;

    if (file.type !== 'application/json') {
      alert('Please upload a JSON file');
      return;
    }

    setUploadedFile(file);
    setIsValidating(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const jsonData = JSON.parse(e.target.result);
        
        // Ensure it's an array
        const hymnsArray = Array.isArray(jsonData) ? jsonData : [jsonData];
        
        const validation = validateHymnData(hymnsArray);
        setValidationResults(validation);
        setIsValidating(false);
      } catch (error) {
        alert('Error parsing JSON file: ' + error.message);
        setIsValidating(false);
      }
    };
    reader.readAsText(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!validationResults || validationResults.valid.length === 0) {
      alert('No valid hymns to upload');
      return;
    }

    setIsUploading(true);
    try {
      await onUpload(validationResults.valid);
      onClose();
      setUploadedFile(null);
      setValidationResults(null);
    } catch (error) {
      alert('Upload failed: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      {
        "_comment": "Valid collections: LIS, TAB, HYMN_B, OTHERS (must be uppercase)",
        "title": "Example Hymn Title",
        "number": "1",
        "collection": "LIS",
        "language": "English",
        "author": "Jane Smith",
        "composer": "John Doe",
        "key": "C",
        "meter": "4/4",
        "scripture": "Psalm 23:1-3",
        "year": "2023",
        "themes": ["Worship", "Praise"],
        "mood": "worship",
        "hasChorus": true,
        "verses": [
          {
            "number": "1",
            "text": "This is the first verse of the hymn..."
          },
          {
            "number": "2",
            "text": "This is the second verse (add more as needed)..."
          }
        ],
        "chorus": {
          "text": "This is the chorus of the hymn (optional)..."
        },
        "hasAudio": false,
        "audioFile": "",
        "audioUrl": ""
      }
    ];

    const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hymn-template.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Bulk Hymn Upload</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </div>

          {/* Template Download */}
          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center mb-2">
              <Info className="text-blue-600 mr-2" size={20} />
              <h3 className="font-semibold text-blue-900">Get Started</h3>
            </div>
            <p className="text-blue-800 text-sm mb-3">
              Download our JSON template to see the correct format for hymn data.
            </p>
            <div className="text-xs text-blue-700 mb-3 space-y-1">
              <p><strong>Valid Collections:</strong> LIS, TAB, HYMN_B, OTHERS (must be uppercase)</p>
              <p><strong>Required Fields:</strong> title, number, collection</p>
              <p><strong>Optional Fields:</strong> author, composer, key, meter, scripture, language, year, themes, verses, chorus, hasAudio, audioFile, audioUrl</p>
            </div>
            <button
              onClick={downloadTemplate}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download size={16} className="mr-2" />
              Download Template
            </button>
          </div>

          {/* File Upload Area */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <Upload className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-lg font-medium text-gray-900 mb-2">
              {uploadedFile ? uploadedFile.name : 'Drag & drop your JSON file here'}
            </p>
            <p className="text-gray-500 mb-4">
              or click to browse files
            </p>
            <input
              type="file"
              accept=".json"
              onChange={(e) => handleFileUpload(e.target.files[0])}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 cursor-pointer transition-colors"
            >
              <FileText size={16} className="mr-2" />
              Choose File
            </label>
          </div>

          {/* Validation Results */}
          {isValidating && (
            <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600 mr-2"></div>
                <span className="text-yellow-800">Validating hymn data...</span>
              </div>
            </div>
          )}

          {validationResults && (
            <div className="mt-6">
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <CheckCircle className="text-green-600 mr-2" size={20} />
                    <span className="font-semibold text-green-900">Valid Hymns</span>
                  </div>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {validationResults.totalValid}
                  </p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <AlertCircle className="text-red-600 mr-2" size={20} />
                    <span className="font-semibold text-red-900">Invalid Hymns</span>
                  </div>
                  <p className="text-2xl font-bold text-red-600 mt-1">
                    {validationResults.totalInvalid}
                  </p>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <AlertCircle className="text-yellow-600 mr-2" size={20} />
                    <span className="font-semibold text-yellow-900">Warnings</span>
                  </div>
                  <p className="text-2xl font-bold text-yellow-600 mt-1">
                    {validationResults.totalWarnings}
                  </p>
                </div>
              </div>

              {/* Invalid Hymns Details */}
              {validationResults.invalid.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-semibold text-red-900 mb-3">Invalid Hymns:</h4>
                  <div className="max-h-40 overflow-y-auto space-y-2">
                    {validationResults.invalid.map((item, index) => (
                      <div key={index} className="bg-red-50 p-3 rounded border-l-4 border-red-400">
                        <p className="font-medium text-red-900">
                          #{item.index}: {item.title}
                        </p>
                        <ul className="text-sm text-red-700 mt-1">
                          {item.errors.map((error, errorIndex) => (
                            <li key={errorIndex}>• {error}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={validationResults.totalValid === 0 || isUploading}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center"
                >
                  {isUploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload size={16} className="mr-2" />
                      Upload {validationResults.totalValid} Hymns
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkUploadModal;
