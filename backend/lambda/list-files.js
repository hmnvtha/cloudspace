const AWS = require("aws-sdk")

const dynamodb = new AWS.DynamoDB.DocumentClient({
  region: process.env.AWS_REGION || "ap-south-1",
})
const s3 = new AWS.S3({
  region: process.env.AWS_REGION || "ap-south-1",
})

// TODO: Replace with your actual S3 bucket name
const BUCKET_NAME = process.env.S3_BUCKET_NAME || "your-bucket-name"
// TODO: Replace with your actual DynamoDB table name
const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || "your-table-name"

exports.handler = async (event) => {
  console.log("List files event:", JSON.stringify(event, null, 2))

  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "OPTIONS,GET",
      },
      body: JSON.stringify({ message: "CORS preflight" }),
    }
  }

  try {
    const userId = event.queryStringParameters?.userId

    if (!userId) {
      return {
        statusCode: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
          "Access-Control-Allow-Methods": "OPTIONS,POST,GET,DELETE",
        },
        body: JSON.stringify({ error: "Missing userId parameter" }),
      }
    }

    console.log(`Querying files for user: ${userId}`)

    // Query files by userId using the composite key
    const result = await dynamodb
      .query({
        TableName: TABLE_NAME,
        KeyConditionExpression: "userId = :userId",
        ExpressionAttributeValues: {
          ":userId": userId,
        },
      })
      .promise()

    console.log(`Found ${result.Items.length} files for user ${userId}`)

    // Generate download URLs for each file and check/update status
    const filesWithUrls = await Promise.all(
      result.Items.map(async (file) => {
        try {
          // Check if file exists in S3 (especially for pending files)
          let currentStatus = file.uploadStatus
          if (file.uploadStatus === "pending") {
            try {
              await s3
                .headObject({
                  Bucket: BUCKET_NAME,
                  Key: file.s3Key,
                })
                .promise()

              // File exists in S3, update status to completed
              currentStatus = "completed"

              // Update the status in DynamoDB
              await dynamodb
                .update({
                  TableName: TABLE_NAME,
                  Key: {
                    userId: file.userId,
                    fileId: file.fileId,
                  },
                  UpdateExpression: "SET uploadStatus = :status, updatedAt = :updatedAt",
                  ExpressionAttributeValues: {
                    ":status": "completed",
                    ":updatedAt": new Date().toISOString(),
                  },
                })
                .promise()

              console.log(`Updated file status from pending to completed: ${file.fileId}`)
            } catch (headError) {
              console.log(`File still pending (not found in S3): ${file.fileId}`)
              // File doesn't exist in S3 yet, keep as pending
            }
          }

          // Generate download URL only for completed files
          let downloadUrl = null
          if (currentStatus === "completed") {
            downloadUrl = s3.getSignedUrl("getObject", {
              Bucket: BUCKET_NAME,
              Key: file.s3Key,
              Expires: 3600, // 1 hour
            })
          }

          return {
            fileId: file.fileId,
            fileName: file.fileName,
            fileSize: file.fileSize,
            contentType: file.contentType,
            createdAt: file.createdAt,
            downloadUrl: downloadUrl,
            uploadStatus: currentStatus,
          }
        } catch (error) {
          console.error("Error processing file:", file.fileId, error)
          return {
            fileId: file.fileId,
            fileName: file.fileName,
            fileSize: file.fileSize,
            contentType: file.contentType,
            createdAt: file.createdAt,
            downloadUrl: null,
            uploadStatus: file.uploadStatus,
            error: "Unable to process file",
          }
        }
      }),
    )

    console.log(`Retrieved ${filesWithUrls.length} files for user ${userId}`)

    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "OPTIONS,POST,GET,DELETE",
      },
      body: JSON.stringify({
        files: filesWithUrls,
        count: filesWithUrls.length,
      }),
    }
  } catch (error) {
    console.error("List files error:", error)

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
