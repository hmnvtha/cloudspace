const AWS = require("aws-sdk")

const dynamodb = new AWS.DynamoDB.DocumentClient()
const s3 = new AWS.S3()

exports.handler = async (event) => {
  console.log("S3 trigger event:", JSON.stringify(event, null, 2))

  try {
    for (const record of event.Records) {
      const bucketName = record.s3.bucket.name
      const objectKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "))
      const eventName = record.eventName

      console.log(`Processing ${eventName} for ${objectKey} in ${bucketName}`)

      if (eventName.startsWith("ObjectCreated:")) {
        await handleObjectCreated(bucketName, objectKey)
      } else if (eventName.startsWith("ObjectRemoved:")) {
        await handleObjectRemoved(bucketName, objectKey)
      }
    }

    return { statusCode: 200, body: "Processing completed" }
  } catch (error) {
    console.error("S3 trigger processing error:", error)
    throw error
  }
}

async function handleObjectCreated(bucketName, objectKey) {
  try {
    // Get object metadata
    const headResult = await s3
      .headObject({
        Bucket: bucketName,
        Key: objectKey,
      })
      .promise()

    const fileId = headResult.Metadata["file-id"]
    const userId = headResult.Metadata["user-id"]

    if (fileId) {
      // Update file status in DynamoDB
      await dynamodb
        .update({
          TableName: process.env.DYNAMODB_TABLE_NAME,
          Key: { fileId: fileId },
          UpdateExpression: "SET uploadStatus = :status, updatedAt = :updatedAt, actualSize = :size",
          ExpressionAttributeValues: {
            ":status": "completed",
            ":updatedAt": new Date().toISOString(),
            ":size": headResult.ContentLength,
          },
        })
        .promise()

      console.log(`Updated file status to completed for fileId: ${fileId}`)

      // Log metrics to CloudWatch
      const cloudwatch = new AWS.CloudWatch()
      await cloudwatch
        .putMetricData({
          Namespace: "CloudStore/Files",
          MetricData: [
            {
              MetricName: "FileUploaded",
              Value: 1,
              Unit: "Count",
              Dimensions: [
                {
                  Name: "UserId",
                  Value: userId || "unknown",
                },
              ],
            },
            {
              MetricName: "FileSize",
              Value: headResult.ContentLength,
              Unit: "Bytes",
              Dimensions: [
                {
                  Name: "UserId",
                  Value: userId || "unknown",
                },
              ],
            },
          ],
        })
        .promise()
    }
  } catch (error) {
    console.error("Error handling object created:", error)
    throw error
  }
}

async function handleObjectRemoved(bucketName, objectKey) {
  try {
    console.log(`File removed from S3: ${objectKey}`)

    // Log metrics to CloudWatch
    const cloudwatch = new AWS.CloudWatch()
    await cloudwatch
      .putMetricData({
        Namespace: "CloudStore/Files",
        MetricData: [
          {
            MetricName: "FileDeleted",
            Value: 1,
            Unit: "Count",
          },
        ],
      })
      .promise()
  } catch (error) {
    console.error("Error handling object removed:", error)
    throw error
  }
}
