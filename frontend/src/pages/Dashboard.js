import { useState, useEffect, useRef } from 'react';
import api from '../utils/api';
import { useAuth } from '../utils/AuthContext';

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function FileIcon({ mimeType }) {
  if (mimeType?.startsWith('image/')) return '🖼️';
  if (mimeType?.startsWith('video/')) return '🎬';
  if (mimeType === 'application/pdf') return '📄';
  if (mimeType === 'application/zip' || mimeType?.includes('zip')) return '🗜️';
  if (mimeType === 'application/x-tar' || mimeType === 'application/gzip' || mimeType?.includes('tar') || mimeType?.includes('gz')) return '📦';
  if (mimeType?.includes('word')) return '📝';
  return '📁';
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [copied, setCopied] = useState('');
  const fileInputRef = useRef();

  const deleteFile = async (fileId) => {
    const confirmed = window.confirm('Delete this file permanently?');
    if (!confirmed) return;

    try {
      await api.delete(`/files/${fileId}`);
      setFiles((prevFiles) => prevFiles.filter((file) => file.uniqueId !== fileId));
    } catch (err) {
      console.error('Failed to delete file', err);
    }
  };

  const fetchFiles = async () => {
    try {
      const { data } = await api.get('/files');
      setFiles(data.files);
    } catch (err) {
      console.error('Failed to fetch files');
    }
  };

  useEffect(() => { fetchFiles(); }, []);

  const uploadFile = async (file) => {
    if (!file) return;
    setUploadError('');
    setUploadSuccess('');
    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    const uploadStartTime = Date.now();
    const MIN_UPLOAD_DURATION = 1500; // 1.5 seconds minimum for animation

    try {
      const { data } = await api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        },
      });

      // Ensure animation completes
      const elapsedTime = Date.now() - uploadStartTime;
      const remainingTime = Math.max(0, MIN_UPLOAD_DURATION - elapsedTime);
      if (remainingTime > 0) {
        await new Promise(resolve => setTimeout(resolve, remainingTime));
      }

      setUploadSuccess(data.file.downloadUrl);
      fetchFiles();
    } catch (err) {
      setUploadError(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e) => uploadFile(e.target.files[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    uploadFile(e.dataTransfer.files[0]);
  };

  const copyLink = (url) => {
    navigator.clipboard.writeText(url);
    setCopied(url);
    setTimeout(() => setCopied(''), 2000);
  };

  const getDownloadUrl = (fileId) =>
    `${window.location.protocol}//${window.location.host}/api/files/${fileId}`;

  return (
    <div className="dashboard">
      <header className="dash-header">
        <div className="logo-row">
          <span className="logo">⬡</span>
          <span className="brand">FileShare</span>
        </div>
        <div className="user-row">
          <span className="user-email">{user.email}</span>
          <button className="btn-logout" onClick={logout}>Sign Out</button>
        </div>
      </header>

      <main className="dash-main">
        <section className="upload-section">
          <div
            className={`drop-zone ${dragOver ? 'drag-over' : ''} ${uploading ? 'uploading' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            {uploading ? (
              <>
                <div className="spinner" />
                <p>Uploading…</p>
                <div className="progress-bar-container">
                  <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }}></div>
                </div>
                <span className="progress-text">{uploadProgress}%</span>
              </>
            ) : (
              <>
                <div className="upload-icon">↑</div>
                <p><strong>Drop a file here</strong> or click to browse</p>
                <span className="upload-hint">Max 10 MB · If larger, compress as ZIP/TAR · Images, PDFs, Videos, Docs, ZIPs, TAR, GZ</span>
              </>
            )}
          </div>

          {uploadError && <div className="alert error">{uploadError}</div>}

          {uploadSuccess && (
            <div className="alert success">
              <span>✅ File uploaded! Share this link:</span>
              <div className="link-row">
                <code>{uploadSuccess}</code>
                <button className="btn-copy" onClick={() => copyLink(uploadSuccess)}>
                  {copied === uploadSuccess ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="files-section">
          <h2>Your Files <span className="count">{files.length}</span></h2>

          {files.length === 0 ? (
            <div className="empty-state">
              <p>No files uploaded yet. Upload your first file above!</p>
            </div>
          ) : (
            <div className="file-list">
              {files.map((file) => {
                const url = getDownloadUrl(file.uniqueId);
                return (
                  <div className="file-card" key={file._id}>
                    <div className="file-icon">
                      <FileIcon mimeType={file.mimeType} />
                    </div>
                    <div className="file-info">
                      <span className="file-name">{file.originalName}</span>
                      <span className="file-meta">
                        {formatBytes(file.size)} · {file.downloadCount} downloads · {new Date(file.uploadedAt || file.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="file-actions">
                      <a href={url} target="_blank" rel="noreferrer" className="btn-download">
                        Download
                      </a>
                      <button className="btn-copy small" onClick={() => copyLink(url)}>
                        {copied === url ? '✓' : 'Copy Link'}
                      </button>
                      <button className="btn-delete small" onClick={() => deleteFile(file.uniqueId)}>
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
