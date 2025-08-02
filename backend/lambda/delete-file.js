const AWS = require("aws-sdk")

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
  console.log("Delete file event:", JSON.stringify(event, null, 2))

  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "OPTIONS,DELETE",
      },
      body: JSON.stringify({ message: "CORS preflight" }),
    }
  }

  try {
    // Get fileId from path parameters and userId from query parameters
    const fileId = event.pathParameters?.fileId
    const userId = event.queryStringParameters?.userId

    console.log(`Delete request - fileId: ${fileId}, userId: ${userId}`)

    if (!fileId || !userId) {
      return {
        statusCode: 400,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
          "Access-Control-Allow-Methods": "OPTIONS,DELETE",
        },
        body: JSON.stringify({ error: "Missing fileId or userId" }),
      }
    }

    // Get file metadata from DynamoDB using composite key
    const getResult = await dynamodb
      .get({
        TableName: TABLE_NAME,
        Key: {
          userId: userId,
          fileId: fileId,
        },
      })
      .promise()

    if (!getResult.Item) {
      return {
        statusCode: 404,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
          "Access-Control-Allow-Methods": "OPTIONS,DELETE",
        },
        body: JSON.stringify({ error: "File not found" }),
      }
    }

    const fileMetadata = getResult.Item
    console.log("Found file metadata:", fileMetadata)

    // Verify user owns the file
    if (fileMetadata.userId !== userId) {
      return {
        statusCode: 403,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type,Authorization",
          "Access-Control-Allow-Methods": "OPTIONS,DELETE",
        },
        body: JSON.stringify({ error: "Unauthorized" }),
      }
    }

    // Delete file from S3 (if it exists)
    if (fileMetadata.s3Key) {
      try {
        await s3
          .deleteObject({
            Bucket: BUCKET_NAME,
            Key: fileMetadata.s3Key,
          })
          .promise()
        console.log("Deleted from S3:", fileMetadata.s3Key)
      } catch (s3Error) {
        console.log("S3 delete error (file may not exist):", s3Error.message)
        // Continue with DynamoDB deletion even if S3 fails
      }
    }

    // Delete metadata from DynamoDB using composite key
    await dynamodb
      .delete({
        TableName: TABLE_NAME,
        Key: {
          userId: userId,
          fileId: fileId,
        },
      })
      .promise()

    console.log("File deleted successfully:", fileId)

    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "OPTIONS,DELETE",
      },
      body: JSON.stringify({
        message: "File deleted successfully",
        fileId: fileId,
      }),
    }
  } catch (error) {
    console.error("Delete file error:", error)

    return {
      statusCode: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "OPTIONS,DELETE",
      },
      body: JSON.stringify({ error: "Internal server error" }),
    }
  }
}
