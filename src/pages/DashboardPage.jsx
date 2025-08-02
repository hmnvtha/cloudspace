

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Cloud, User, File, Download, Trash2, AlertCircle, LogOut, Upload, RefreshCw } from "lucide-react"
import CloudStoreAPI from "../services/api"
import AuthService from "../services/auth"
import "../styles/Dashboard.css"

const Dashboard = () => {
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [downloading, setDownloading] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [success, setSuccess] = useState("")
  const [uploadProgress, setUploadProgress] = useState({})
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    // Check authentication
    if (!AuthService.isUserAuthenticated()) {
      navigate("/")
      return
    }

    console.log("Dashboard: Loading files...")
    loadFiles()
  }, [navigate])

  const getUserName = () => {
    return AuthService.getUserName() || "Anonymous User"
  }

  const loadFiles = async () => {
    try {
      setLoading(true)
      setError("")
      const userFiles = await CloudStoreAPI.listFiles()

      // Transform the data to match our component's expected format
      const transformedFiles = userFiles.map((file) => ({
        id: file.fileId,
        name: file.fileName,
        size: CloudStoreAPI.formatFileSize(file.fileSize),
        dateUploaded: CloudStoreAPI.formatDate(file.createdAt),
        downloadUrl: file.downloadUrl,
        fileId: file.fileId,
        uploadStatus: file.uploadStatus || "completed",
      }))

      setFiles(transformedFiles)
      console.log("Loaded files:", transformedFiles.length)
    } catch (err) {
      console.error("Error loading files:", err)
      setError("Failed to load files. Please try refreshing the page.")
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await AuthService.logout()
      navigate("/")
    } catch (err) {
      console.error("Logout error:", err)
      navigate("/")
    }
  }

  const handleFiles = async (selectedFiles) => {
    if (!selectedFiles || selectedFiles.length === 0) return

    setUploading(true)
    setError("")
    setSuccess("")
    setUploadProgress({})

    try {
      // Initialize progress tracking for each file
      const initialProgress = {}
      Array.from(selectedFiles).forEach(file => {
        initialProgress[file.name] = { status: 'preparing', progress: 0 }
      })
      setUploadProgress(initialProgress)

      const uploadPromises = Array.from(selectedFiles).map(async (file) => {
        try {
          console.log("Uploading file:", file.name)
          
          // Update status to uploading
          setUploadProgress(prev => ({
            ...prev,
            [file.name]: { status: 'uploading', progress: 0 }
          }))

          const result = await CloudStoreAPI.uploadFile(file, (progress) => {
            // Update progress callback
            setUploadProgress(prev => ({
              ...prev,
              [file.name]: { status: 'uploading', progress }
            }))
          })

          // Update status to completed
          setUploadProgress(prev => ({
            ...prev,
            [file.name]: { status: 'completed', progress: 100 }
          }))

          return {
            id: result.fileId,
            name: result.fileName,
            size: CloudStoreAPI.formatFileSize(result.fileSize),
            dateUploaded: new Date().toLocaleDateString(),
            fileId: result.fileId,
            uploadStatus: 'completed',
          }
        } catch (err) {
          console.error(`Failed to upload ${file.name}:`, err)
          
          // Update status to failed
          setUploadProgress(prev => ({
            ...prev,
            [file.name]: { status: 'failed', progress: 0 }
          }))
          
          throw new Error(`Failed to upload ${file.name}: ${err.message}`)
        }
      })

      const uploadedFiles = await Promise.all(uploadPromises)

      if (uploadedFiles.length > 0) {
        setSuccess(`Successfully uploaded ${uploadedFiles.length} file(s)`)
        // Reload files to get the latest data with download URLs
        await loadFiles()
        
        // Clear progress after a delay
        setTimeout(() => {
          setUploadProgress({})
        }, 3000)
      }
    } catch (err) {
      console.error("Upload error:", err)
      setError("Upload failed: " + (err.message || err))
    } finally {
      setUploading(false)
    }
  }

  const handleDownload = async (fileId) => {
    const file = files.find((f) => f.id === fileId)
    if (!file || !file.downloadUrl) {
      setError("Download URL not available for this file")
      return
    }

    setDownloading(fileId)
    setError("")

    try {
      await CloudStoreAPI.downloadFile(file.downloadUrl, file.name)
      setSuccess(`Downloaded ${file.name}`)
    } catch (err) {
      console.error("Download error:", err)
      setError("Download failed: " + (err.message || err))
    } finally {
      setTimeout(() => setDownloading(null), 1000)
    }
  }

  const handleDelete = async (fileId) => {
    const file = files.find((f) => f.id === fileId)
    if (!file) return

    setDeleteConfirm(file)
  }

  const confirmDelete = async () => {
    if (!deleteConfirm) return

    const fileId = deleteConfirm.id
    const fileName = deleteConfirm.name

    setDeleting(fileId)
    setError("")

    try {
      // Only remove from UI, keep in backend storage
      setFiles((prev) => prev.filter((file) => file.id !== fileId))
      setSuccess(`Removed ${fileName} from view (file preserved in storage)`)
      console.log("File removed from UI:", fileId, "- Backend file preserved")
    } catch (err) {
      console.error("Remove error:", err)
      setError("Remove failed: " + (err.message || err))
    } finally {
      setDeleting(null)
      setDeleteConfirm(null)
    }
  }

  const cancelDelete = () => {
    setDeleteConfirm(null)
  }

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(e.type === "dragenter" || e.type === "dragover")
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const clearMessages = () => {
    setError("")
    setSuccess("")
  }

  return (
    <div className="dashboard-page">
      {/* Top Navbar */}
      <nav className="navbar">
        <div className="navbar-content">
          <div className="brand">
            <div className="brand-icon">
              <Cloud size={24} color="white" />
            </div>
            <h1>CloudStore</h1>
          </div>
          <div className="navbar-right">
            <div className="welcome">
              <User size={16} /> Welcome, {getUserName()}!
            </div>
            <button className="refresh-btn" onClick={loadFiles} disabled={loading}>
              <RefreshCw size={16} className={loading ? "spinning" : ""} />
            </button>
            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content">
        {/* Success Message */}
        {success && (
          <div className="success-banner">
            <AlertCircle size={20} />
            <span>{success}</span>
            <button onClick={clearMessages} className="message-close">
              ×
            </button>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="error-banner">
            <AlertCircle size={20} />
            <span>{error}</span>
            <button onClick={clearMessages} className="message-close">
              ×
            </button>
          </div>
        )}

        {/* Upload Section */}
        <section className="upload-section">
          <div>
            <h2>Upload Files</h2>
            <p>Drag and drop files or click to browse</p>
            <div
              className={`drop-area ${dragActive ? "active" : ""} ${uploading ? "uploading" : ""}`}
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
            >
              <Upload size={32} />
              <p>{uploading ? "Uploading..." : "Drop files here"}</p>
              <p>or click to browse from your device</p>
              <input
                id="file-upload"
                type="file"
                multiple
                onChange={(e) => handleFiles(e.target.files)}
                style={{ display: "none" }}
                disabled={uploading}
              />
              <label htmlFor="file-upload" className={`choose-btn ${uploading ? "disabled" : ""}`}>
                {uploading ? "Uploading..." : "Choose Files"}
              </label>
            </div>
          </div>

          <div className="storage-note">
            <Cloud size={48} />
            <h3>Secure Cloud Storage</h3>
            <p>Your files are encrypted and stored securely in AWS S3 with metadata in DynamoDB</p>
          </div>
        </section>

        {/* Upload Progress Section */}
        {Object.keys(uploadProgress).length > 0 && (
          <section className="upload-progress">
            <h3>Upload Progress</h3>
            {Object.entries(uploadProgress).map(([fileName, progress]) => (
              <div key={fileName} className="progress-item">
                <div className="progress-header">
                  <span className="file-name">{fileName}</span>
                  <span className={`status ${progress.status}`}>
                    {progress.status === 'preparing' && 'Preparing...'}
                    {progress.status === 'uploading' && `${progress.progress}%`}
                    {progress.status === 'completed' && 'Complete'}
                    {progress.status === 'failed' && 'Failed'}
                  </span>
                </div>
                <div className="progress-bar">
                  <div 
                    className={`progress-fill ${progress.status}`}
                    style={{ width: `${progress.progress}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* File List Section */}
        <section className="file-list">
          <h2>Your Files ({files.length})</h2>
          {loading ? (
            <div className="loading">
              <RefreshCw size={24} className="spinning" />
              <p>Loading files...</p>
            </div>
          ) : files.length === 0 ? (
            <div className="no-files">
              <File size={32} />
              <p>No files uploaded yet</p>
              <p>Upload your first file to get started!</p>
            </div>
          ) : (
            files.map((file) => (
              <div key={file.id} className="file-card">
                <div className="file-info">
                  <div className="file-icon">
                    <File size={20} />
                  </div>
                  <div>
                    <strong>{file.name}</strong>
                    <p>
                      {file.size} • Uploaded {file.dateUploaded}
                    </p>
                    {file.uploadStatus && file.uploadStatus !== "completed" && (
                      <p className="upload-status">Status: {file.uploadStatus}</p>
                    )}
                  </div>
                </div>
                <div className="file-actions">
                  <button
                    className="download-btn"
                    onClick={() => handleDownload(file.id)}
                    disabled={downloading === file.id || !file.downloadUrl}
                    title="Download file"
                  >
                    {downloading === file.id ? (
                      "Downloading..."
                    ) : (
                      <>
                        <Download size={16} /> Download
                      </>
                    )}
                  </button>
                  <button 
                    className="delete-btn" 
                    onClick={() => handleDelete(file.id)} 
                    disabled={deleting === file.id}
                    title="Remove file from view (preserves backend storage)"
                  >
                    {deleting === file.id ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        Removing...
                      </>
                    ) : (
                      <>
                        <Trash2 size={16} />
                        Delete
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={cancelDelete}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <AlertCircle size={24} className="text-orange-500" />
              <h3>Remove File from View</h3>
            </div>
            <div className="modal-body">
              <p>Remove this file from your view? The file will remain safely stored in the backend.</p>
              <div className="file-info-modal">
                <File size={16} />
                <span>{deleteConfirm.name}</span>
              </div>
              <p className="info-text">This file will be hidden from your dashboard but preserved in storage.</p>
            </div>
            <div className="modal-actions">
              <button 
                className="cancel-btn" 
                onClick={cancelDelete}
                disabled={deleting}
              >
                Cancel
              </button>
              <button 
                className="confirm-delete-btn" 
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Remove from View
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
