// API service for CloudStore
import AuthService from "./auth"

class CloudStoreAPI {
  constructor() {
    // Use environment variable or fallback to your actual API Gateway URL
    this.baseURL =
      process.env.REACT_APP_API_URL || "https://ktomc77pg3.execute-api.ap-south-1.amazonaws.com/newstagefirst"

    console.log("API BaseURL being used:", this.baseURL)
  }

  // Get current user ID from authentication service
  getUserId() {
    const userId = AuthService.getUserId()
    console.log("Current user ID:", userId)
    return userId
  }

  // Get headers for API requests
  async getAuthHeaders() {
    return {
      "Content-Type": "application/json",
      Accept: "application/json",
    }
  }

  async uploadFile(file) {
    try {
      console.log("Starting file upload process for:", file.name)
      const userId = this.getUserId()

      // Validate file
      if (!file) {
        throw new Error("No file selected")
      }

      if (file.size > 100 * 1024 * 1024) {
        // 100MB limit
        throw new Error("File size must be less than 100MB")
      }

      // Step 1: Get pre-signed URL from Lambda
      const uploadResponse = await fetch(`${this.baseURL}/files`, {
        method: "POST",
        headers: await this.getAuthHeaders(),
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
          contentType: file.type || "application/octet-stream",
          userId: userId,
        }),
      })

      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text()
        console.error("Upload preparation failed:", errorText)
        throw new Error(`Upload preparation failed: ${uploadResponse.status} ${uploadResponse.statusText}`)
      }

      const uploadData = await uploadResponse.json()
      const { fileId, uploadUrl, s3Key } = uploadData

      if (!uploadUrl) {
        throw new Error("No upload URL received from server")
      }

      console.log("Got pre-signed URL for file:", fileId)

      // Step 2: Upload file directly to S3 using pre-signed URL
      const s3Response = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type || "application/octet-stream",
        },
      })

      if (!s3Response.ok) {
        console.error("S3 upload failed:", s3Response.status, s3Response.statusText)
        throw new Error(`S3 upload failed: ${s3Response.status} ${s3Response.statusText}`)
      }

      console.log("File uploaded successfully to S3:", fileId)

      return {
        fileId,
        fileName: file.name,
        fileSize: file.size,
        s3Key,
        uploadStatus: "completed",
      }
    } catch (error) {
      console.error("Upload error:", error)
      throw new Error(`Upload failed: ${error.message}`)
    }
  }

  async listFiles() {
    try {
      const userId = this.getUserId()
      console.log("Fetching files for user:", userId)

      const response = await fetch(`${this.baseURL}/files?userId=${encodeURIComponent(userId)}`, {
        method: "GET",
        headers: await this.getAuthHeaders(),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("List files failed:", errorText)
        throw new Error(`Failed to fetch files: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      console.log("Retrieved files:", data.files?.length || 0)

      return data.files || []
    } catch (error) {
      console.error("List files error:", error)
      throw new Error(`Failed to load files: ${error.message}`)
    }
  }

  async deleteFile(fileId) {
    try {
      console.log("Deleting file:", fileId)
      const userId = this.getUserId()

      if (!fileId) {
        throw new Error("File ID is required")
      }

      const response = await fetch(
        `${this.baseURL}/files/${encodeURIComponent(fileId)}?userId=${encodeURIComponent(userId)}`,
        {
          method: "DELETE",
          headers: await this.getAuthHeaders(),
        },
      )

      if (!response.ok) {
        const errorText = await response.text()
        console.error("Delete failed:", errorText)
        throw new Error(`Failed to delete file: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      console.log("File deleted successfully:", fileId)

      return data
    } catch (error) {
      console.error("Delete file error:", error)
      throw new Error(`Delete failed: ${error.message}`)
    }
  }

  async downloadFile(downloadUrl, fileName) {
    try {
      console.log("Downloading file:", fileName)

      if (!downloadUrl) {
        throw new Error("Download URL not available")
      }

      const response = await fetch(downloadUrl)

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status} ${response.statusText}`)
      }

      const blob = await response.blob()

      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      console.log("File downloaded successfully:", fileName)
    } catch (error) {
      console.error("Download error:", error)
      throw new Error(`Download failed: ${error.message}`)
    }
  }

  // Utility method to format file size
  formatFileSize(bytes) {
    if (!bytes || bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  // Utility method to format date
  formatDate(dateString) {
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) {
        return "Unknown date"
      }
      return date.toLocaleDateString() + " " + date.toLocaleTimeString()
    } catch (error) {
      return "Unknown date"
    }
  }
}

export default new CloudStoreAPI()
