const AWS = require("aws-sdk")
const { v4: uuidv4 } = require("uuid")

// Initialize AWS services
const s3 = new AWS.S3({
  region: process.env.AWS_REGION || "ap-south-1",
})
const dynamodb = new AWS.DynamoDB.DocumentClient({
  region: process.env.AWS_REGION || "ap-south-1",
})

// TODO: Replace with your actual S3 bucket name
const BUCKET_NAME = process.env.S3_BUCKET_NAME || "your-bucket-name"
// TODO: Replace with your actual DynamoDB table name
const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || "your-table-name"

exports.handler = async (event) => {
  console.log("Upload file event:", JSON.stringify(event, null, 2))

  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "OPTIONS,POST",
      },
      body: JSON.stringify({ message: "CORS preflight" }),
    }
  }

  try {
    let requestBody
    try {
      requestBody = JSON.parse(event.body || "{}")
    } catch (parseError) {
      console.error("JSON parse error:", parseError)
      return {
        statusCode: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
          "Access-Control-Allow-Methods": "OPTIONS,POST,GET,DELETE",
        },
        body: JSON.stringify({ error: "Invalid JSON in request body" }),
      }
    }

    const { fileName, fileSize, contentType, userId } = requestBody

    // Validate required fields
    if (!fileName || !fileSize || !userId) {
      return {
        statusCode: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
          "Access-Control-Allow-Methods": "OPTIONS,POST,GET,DELETE",
        },
        body: JSON.stringify({
          error: "Missing required fields",
          required: ["fileName", "fileSize", "userId"],
        }),
      }
    }

    // Validate file size (100MB limit)
    if (fileSize > 100 * 1024 * 1024) {
      return {
        statusCode: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
          "Access-Control-Allow-Methods": "OPTIONS,POST,GET,DELETE",
        },
        body: JSON.stringify({ error: "File size must be less than 100MB" }),
      }
    }

    const fileId = uuidv4()
    const s3Key = `uploads/${userId}/${fileId}-${fileName}`

    // Generate pre-signed URL for upload
    const uploadUrl = s3.getSignedUrl("putObject", {
      Bucket: BUCKET_NAME,
      Key: s3Key,
      ContentType: contentType || "application/octet-stream",
      Expires: 300, // 5 minutes
      Metadata: {
        "user-id": userId,
        "file-id": fileId,
        "original-name": fileName,
      },
    })

    // Store metadata in DynamoDB
    const metadata = {
      fileId: fileId,
      userId: userId,
      fileName: fileName,
      fileSize: fileSize,
      contentType: contentType || "application/octet-stream",
      s3Key: s3Key,
      uploadStatus: "pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    await dynamodb
      .put({
        TableName: TABLE_NAME,
        Item: metadata,
      })
      .promise()

    console.log("File metadata stored:", metadata)

    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "OPTIONS,POST,GET,DELETE",
      },
      body: JSON.stringify({
        fileId: fileId,
        uploadUrl: uploadUrl,
        s3Key: s3Key,
        message: "Upload URL generated successfully",
      }),
    }
  } catch (error) {
    console.error("Upload file error:", error)

    return {
      statusCode: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "OPTIONS,POST,GET,DELETE",
      },
      body: JSON.stringify({
        error: "Internal server error",
        message: error.message,
      }),
    }
  }
}
